using authen.common.BaseClass;
using authen.common.Security;
using authen.Database.Mongodb.Collection;
using authen.system.data.DataAccess;
using Microsoft.AspNetCore.Mvc;

namespace authen.system.web.Controller
{
    [ApiController]
    [HasPermission(Permissions.AuditView)]
    public partial class sys_auditController : BaseAuthenticationController
    {
        private readonly sys_audit_repo _repo;
        public sys_auditController(MongoDBContext context) => _repo = new sys_audit_repo(context);

        [HttpGet]
        public async Task<IActionResult> get_list([FromQuery] int page = 1, [FromQuery] int pageSize = 20,
            [FromQuery] string? search = null) => Ok(await _repo.GetPaged(page, pageSize, search));
    }
}
