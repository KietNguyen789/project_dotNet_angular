using authen.common.BaseClass;
using authen.common.Helpers;
using authen.common.Security;
using authen.Database.Mongodb.Collection;
using authen.system.data.DataAccess;
using authen.system.data.Models;
using authen.system.web.Filters;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;
using Microsoft.Extensions.Options;
using Microsoft.IdentityModel.Tokens;
using Newtonsoft.Json;
using Newtonsoft.Json.Linq;
using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text;

namespace authen.system.web.Controller
{

    [ApiController]
    public partial class sys_userController : BaseAuthenticationController
    {
        private readonly MongoDBContext _context;
        private readonly sys_user_repo _repo;
        private readonly AppSettings _appsetting;

        public sys_userController(MongoDBContext context, IOptions<AppSettings> appsetting)
        {
            _context = context;
            _appsetting = appsetting.Value;
            _repo = new sys_user_repo(context);
        }

        // ── Auth ───────────────────────────────────────────────────────────────

        [AllowAnonymous]
        [HttpPost]
        [EnableRateLimiting("auth-ip")]
        // this is test
        public async Task<IActionResult> sign_up([FromBody] JObject json)
        {
            try
            {

                var model = JsonConvert.DeserializeObject<sys_user_model>(json.ToString());

                if (_repo.GetByEmail(model.email) != null)
                    return BadRequest(new { message = "Email already exists." });

                CreatePasswordHash(model.password, out var hash, out var salt);

                model.db.Username = model.username ?? model.email;
                model.db.email = model.email;
                model.db.fullName = model.fullName;
                model.db.gender = model.gender;
                model.db.date_of_birth = model.date_of_birth;
                model.db.PasswordHash = hash;
                model.db.PasswordSalt = salt;
                model.db.role = Roles.Customer;
                model.db.isActive = true;
                model.db.createdAt = DateTime.UtcNow;

                await _context.sys_user_col.InsertOneAsync(model.db);
                return Ok(new { message = "Registration successful." });
            }
            catch (Exception ex)
            {
                return BadRequest(new { message = ex.Message });
            }
        }

        [AllowAnonymous]
        [HttpPost]
        [EnableRateLimiting("auth-ip")]
        public async Task<IActionResult> Authenticate([FromBody] JObject json)
        {
            try
            {
                var model = JsonConvert.DeserializeObject<sys_user_model>(json.ToString());
                var user = _repo.GetByEmail(model.email);

                if (user == null)
                    return BadRequest(new { message = "Email does not exist." });
                if (!user.isActive)
                    return BadRequest(new { message = "Account is banned." });
                if (!VerifyPasswordHash(model.password, user.PasswordHash, user.PasswordSalt))
                    return BadRequest(new { message = "Incorrect password." });

                // Accounts created with the older hash move to the current one at their next login.
                if (PasswordHasher.NeedsRehash(user.PasswordHash))
                {
                    CreatePasswordHash(model.password, out var newHash, out var newSalt);
                    await _repo.UpdatePassword(user.id, newHash, newSalt);
                }

                await _repo.UpdateLastLogin(user.id);

                var accessToken = GenerateAccessToken(user);
                var refreshToken = await _repo.CreateRefreshToken(user.id);

                return Ok(new TokenResponseDto
                {
                    accessToken = accessToken,
                    refreshToken = refreshToken.token,
                    user = sys_user_repo.ToDto(user)
                });
            }
            catch (Exception ex)
            {
                return BadRequest(new { message = ex.Message });
            }
        }

        [AllowAnonymous]
        [HttpPost]
        public IActionResult is_token_expired([FromBody] JObject json)
        {
            try
            {
                var strToken = json["accessToken"]?.ToString() ?? json["token"]?.ToString();
                if (string.IsNullOrWhiteSpace(strToken))
                    return BadRequest(new { message = "Token required." });

                var objHandler = new JwtSecurityTokenHandler();
                var arrKey = Encoding.UTF8.GetBytes(_appsetting.SecretKey);
                objHandler.ValidateToken(strToken, new TokenValidationParameters
                {
                    ValidateIssuer = false,
                    ValidateAudience = false,
                    ValidateLifetime = true,
                    ValidateIssuerSigningKey = true,
                    IssuerSigningKey = new SymmetricSecurityKey(arrKey),
                    ClockSkew = TimeSpan.Zero
                }, out _);

                return Ok(new { isExpired = false });
            }
            catch (SecurityTokenExpiredException)
            {
                return Ok(new { isExpired = true });
            }
            catch (Exception ex)
            {
                return BadRequest(new { message = ex.Message, isExpired = (bool?)null });
            }
        }

        [AllowAnonymous]
        [HttpPost]
        public async Task<IActionResult> refresh_token([FromBody] JObject json)
        {
            var tokenStr = json["refreshToken"]?.ToString();
            if (string.IsNullOrEmpty(tokenStr))
                return BadRequest(new { message = "Refresh token required." });

            var stored = _repo.GetRefreshToken(tokenStr);
            if (stored == null)
                return Unauthorized(new { message = "Invalid or expired refresh token." });

            var user = _repo.GetById(stored.userId);
            if (user == null || !user.isActive)
                return Unauthorized(new { message = "User not found or banned." });

            await _repo.RevokeRefreshToken(tokenStr);
            var newRefresh = await _repo.CreateRefreshToken(user.id);
            var newAccess = GenerateAccessToken(user);

            return Ok(new TokenResponseDto
            {
                accessToken = newAccess,
                refreshToken = newRefresh.token,
                user = sys_user_repo.ToDto(user)
            });
        }

        [Authorize]
        [HttpPost]
        public async Task<IActionResult> logout([FromBody] JObject json)
        {
            var tokenStr = json["refreshToken"]?.ToString();
            if (!string.IsNullOrEmpty(tokenStr))
                await _repo.RevokeRefreshToken(tokenStr);
            return Ok(new { message = "Logged out successfully." });
        }

        // ── Profile (current user) ─────────────────────────────────────────────

        [Authorize]
        [HttpGet]
        public IActionResult Profile()
        {
            var userId = User.Identity?.Name;
            var user = _repo.GetById(userId);
            if (user == null) return NotFound();
            return Ok(sys_user_repo.ToDto(user));
        }

        [Authorize]
        [HttpPut]
        public async Task<IActionResult> update_profile([FromBody] JObject json)
        {
            try
            {
                var model = JsonConvert.DeserializeObject<sys_user_model>(json.ToString());
                var db = model?.db;
                // Target user: the id in the body, or the current user when omitted.
                var currentUserId = User.Identity?.Name;
                var isAdmin = User.IsInRole("Admin");
                var targetId = string.IsNullOrEmpty(model.id) ? currentUserId : model.id;

                // Only an Admin may edit someone else's profile.
                if (targetId != currentUserId && !isAdmin)
                    return StatusCode(403, new { message = "You can only edit your own profile." });

                var user = _repo.GetById(targetId);
                if (user == null)
                    return NotFound(new { message = "User not found." });

                if (string.IsNullOrWhiteSpace(db.email))
                    return BadRequest(new { message = "Email is required." });

                // Email must stay unique (ignore the user's own current email).
                var emailOwner = _repo.GetByEmail(db.email);
                if (emailOwner != null && emailOwner.id != user.id)
                    return BadRequest(new { message = "Email already exists." });

                // The role decides the permissions, so only an Admin may change it. The one exception
                // is the first Admin of a new installation, when nobody else could grant the role.
                var role = user.role;
                if (!string.IsNullOrEmpty(db.role) && db.role != user.role)
                {
                    if (!await RoleExists(db.role))
                        return BadRequest(new { message = "Unknown role." });
                    if (!isAdmin && _repo.HasAdmin())
                        return StatusCode(403, new { message = "Only an Admin can change the role." });
                    role = model.db.role;
                }

                // A date-only value ("yyyy-MM-dd") arrives as Kind=Unspecified; pin it to UTC
                // midnight so MongoDB does not shift it by the server's timezone offset.
                DateTime? dateOfBirth = model.date_of_birth.HasValue
                    ? DateTime.SpecifyKind(model.date_of_birth.Value.Date, DateTimeKind.Utc)
                    : null;

                await _repo.UpdateUser(user.id, db.email.Trim(), db.phone_number?.Trim(),
                    db.fullName?.Trim(), db.gender, dateOfBirth, role, db.Info);

                // Password is optional: only re-hash when a new one is supplied.
                if (!string.IsNullOrEmpty(model.password))
                {
                    CreatePasswordHash(model.password, out var hash, out var salt);
                    await _repo.UpdatePassword(user.id, hash, salt);
                }

                return Ok(sys_user_repo.ToDto(_repo.GetById(user.id)));
            }
            catch (Exception ex)
            {
                return BadRequest(new { message = ex.Message });
            }
        }

        [Authorize]
        [HttpPut]
        public async Task<IActionResult> change_password([FromBody] JObject json)
        {
            try
            {
                var model = JsonConvert.DeserializeObject<sys_user_model>(json.ToString());
                var userId = User.Identity?.Name;
                var user = _repo.GetById(userId);

                if (!VerifyPasswordHash(model.currentPassword, user.PasswordHash, user.PasswordSalt))
                    return BadRequest(new { message = "Current password is incorrect." });

                CreatePasswordHash(model.newPassword, out var hash, out var salt);
                await _repo.UpdatePassword(userId, hash, salt);
                return Ok(new { message = "Password changed successfully." });
            }
            catch (Exception ex)
            {
                return BadRequest(new { message = ex.Message });
            }
        }

        // ── User list + Dashboard ──────────────────────────────────────────────

        [HasPermission(Permissions.UserView)]
        [HttpGet]
        public IActionResult getListUse([FromQuery] int page = 1, [FromQuery] int pageSize = 10,
            [FromQuery] string? search = null)
        {
            var result = _repo.GetPaged(page, pageSize, search);
            return Ok(result);
        }

        [HasPermission(Permissions.UserView)]
        [HttpGet]
        public IActionResult getElementById([FromQuery] string email = "")
        {
            var result = _repo.getElementById(email);
            return Ok(result);
        }


        [Authorize]
        [HttpGet]
        public IActionResult dashboard()
        {
            var stats = _repo.GetDashboard();
            return Ok(stats);
        }

        // ── Admin: user management ─────────────────────────────────────────────

        [Authorize(Roles = "Admin")]
        [HttpGet]
        public IActionResult get_user(string id)
        {
            var user = _repo.GetById(id);
            if (user == null) return NotFound();
            return Ok(sys_user_repo.ToDto(user));
        }

        [Authorize(Roles = "Admin")]
        [HttpPut]
        [Audit("user.role")]
        public async Task<IActionResult> update_role(string id, [FromBody] JObject json)
        {
            var role = json["role"]?.ToString();
            if (role == null || !await RoleExists(role))
                return BadRequest(new { message = "Unknown role." });
            await _repo.UpdateRole(id, role);
            return Ok(new { message = "Role updated." });
        }

        [Authorize(Roles = "Admin")]
        [HttpPut]
        [Audit("user.ban")]
        public async Task<IActionResult> toggle_ban(string id)
        {
            var user = _repo.GetById(id);
            if (user == null) return NotFound();
            await _repo.SetActive(id, !user.isActive);
            return Ok(new { isActive = !user.isActive, message = !user.isActive ? "User unbanned." : "User banned." });
        }

        [Authorize(Roles = "Admin")]
        [HttpDelete]
        [Audit("user.delete")]
        public async Task<IActionResult> delete_user(string id)
        {
            var user = _repo.GetById(id);
            if (user == null) return NotFound();
            await _repo.SoftDelete(id);
            return Ok(new { message = "User deleted." });
        }

        // ── Helpers ────────────────────────────────────────────────────────────

        private async Task<bool> RoleExists(string role) =>
            (await new sys_permission_repo(_context).GetRolesAsync()).Contains(role);

        private string GenerateAccessToken(authen.Database.System.User user)
        {
            var key = Encoding.UTF8.GetBytes(_appsetting.SecretKey);
            var descriptor = new SecurityTokenDescriptor
            {
                Subject = new ClaimsIdentity(new[]
                {
                    new Claim(ClaimTypes.Name, user.id),
                    new Claim(ClaimTypes.Role, user.role ?? "User"),
                    new Claim("email", user.email ?? ""),
                    new Claim("fullName", user.fullName ?? ""),
                    new Claim("gender", user.gender.ToString()),
                }),
                Issuer = _appsetting.Issuer,
                Audience = _appsetting.Audience,
                Expires = DateTime.UtcNow.AddMinutes(_appsetting.ExpireMinutes),
                SigningCredentials = new SigningCredentials(
                    new SymmetricSecurityKey(key), SecurityAlgorithms.HmacSha256Signature)
            };
            var handler = new JwtSecurityTokenHandler();
            return handler.WriteToken(handler.CreateToken(descriptor));
        }

        private static void CreatePasswordHash(string password, out byte[] hash, out byte[] salt)
        {
            PasswordHasher.Hash(password, out hash, out salt);
        }

        private static bool VerifyPasswordHash(string password, byte[] storedHash, byte[] storedSalt)
        {
            return PasswordHasher.Verify(password, storedHash, storedSalt);
        }
    }
}
