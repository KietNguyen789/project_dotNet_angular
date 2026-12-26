using authen.common.BaseClass;
using authen.common.Security;
using authen.Database.Mongodb.Collection;
using authen.system.data.DataAccess;
using authen.system.data.Models;
using authen.system.web.Filters;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using System.Security.Claims;

namespace authen.system.web.Controller
{
    [ApiController]
    [Authorize]
    public partial class sys_permissionController : BaseAuthenticationController
    {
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
            foreach (var role in Roles.All)
                roles.Add(new
                {
                    strRole = role,
                    bolLocked = role == Roles.Admin,
                    arrPermissions = await _repo.GetPermissionsAsync(role)
                });
            return Ok(new { arrPermissions = Permissions.All, arrRoles = roles });
        }

        [HttpPut]
        [HasPermission(Permissions.PermissionManage)]
        [Audit("permission.update")]
        public async Task<IActionResult> update_role_permissions([FromBody] RolePermissionSaveRequest request)
        {
            var role = request.strRole ?? "";
            if (role == Roles.Admin || !Roles.All.Contains(role))
                return BadRequest(new { message = "This role cannot be changed." });

            var permissions = request.arrPermissions ?? new List<string>();
            if (permissions.Except(Permissions.All).Any())
                return BadRequest(new { message = "Unknown permission." });

            await _repo.SaveAsync(role, permissions, User.Identity?.Name ?? "");
            return Ok(new { message = "Permissions updated." });
        }
    }
}
