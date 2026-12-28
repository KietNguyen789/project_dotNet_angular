using authen.common.BaseClass;
using authen.common.Security;
using authen.Database.Mongodb.Collection;
using authen.system.data.DataAccess;
using authen.system.data.Models;
using authen.system.web.Filters;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using System.Security.Claims;
using System.Text.RegularExpressions;

namespace authen.system.web.Controller
{
    [ApiController]
    [Authorize]
    public partial class sys_permissionController : BaseAuthenticationController
    {
        private static readonly Regex RoleName = new(@"^\p{L}[\p{L}\p{M}0-9 _-]{1,29}$", RegexOptions.Compiled);

        private readonly sys_permission_repo _repo;
        public sys_permissionController(MongoDBContext context) => _repo = new sys_permission_repo(context);

        // Lets the front-end hide what the user cannot do. The server still checks every call.
        [HttpGet]
        public async Task<IActionResult> get_my_permissions()
        {
            var role = User.FindFirstValue(ClaimTypes.Role) ?? "";
            return Ok(await _repo.GetPermissionsAsync(role));
        }

        [HttpGet]
        [HasPermission(Permissions.PermissionManage)]
        public async Task<IActionResult> get_matrix()
        {
            var roles = new List<object>();
            foreach (var role in await _repo.GetRolesAsync())
                roles.Add(new
                {
                    strRole = role,
                    bolLocked = role == Roles.Admin,
                    arrPermissions = await _repo.GetPermissionsAsync(role)
                });
            return Ok(new { arrPermissions = Permissions.All, arrRoles = roles });
        }

        // A new role starts with the permissions chosen in the form; accounts get it on the Users page.
        [HttpPost]
        [HasPermission(Permissions.PermissionManage)]
        [Audit("role.create")]
        public async Task<IActionResult> create_role([FromBody] RolePermissionSaveRequest request)
        {
            var role = (request.strRole ?? "").Trim();
            if (!RoleName.IsMatch(role))
                return BadRequest(new { message = "A role name has 2 to 30 letters, digits, spaces, - or _, and starts with a letter." });
            var permissions = request.arrPermissions ?? new List<string>();
            if (permissions.Except(Permissions.All).Any())
                return BadRequest(new { message = "Unknown permission." });
            if (!await _repo.CreateRoleAsync(role, permissions, User.Identity?.Name ?? ""))
                return Conflict(new { message = "This role already exists." });
            return Ok(new { message = "Role created." });
        }

        [HttpPut]
        [HasPermission(Permissions.PermissionManage)]
        [Audit("permission.update")]
        public async Task<IActionResult> update_role_permissions([FromBody] RolePermissionSaveRequest request)
        {
            var role = request.strRole ?? "";
            if (role == Roles.Admin || !(await _repo.GetRolesAsync()).Contains(role))
                return BadRequest(new { message = "This role cannot be changed." });

            var permissions = request.arrPermissions ?? new List<string>();
            if (permissions.Except(Permissions.All).Any())
                return BadRequest(new { message = "Unknown permission." });

            await _repo.SaveAsync(role, permissions, User.Identity?.Name ?? "");
            return Ok(new { message = "Permissions updated." });
        }
    }
}
