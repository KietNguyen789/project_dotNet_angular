using authen.common.BaseClass;
using authen.Database.Mongodb.Collection;
using authen.Database.System;
using authen.procedure.data.DataAccess;
using authen.procedure.data.Models;
using authen.system.data.DataAccess;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using Newtonsoft.Json.Linq;

namespace authen.procedure.web.Controller
{

    [ApiController]
    [Authorize]
    public partial class p_llmserverController : BaseAuthenticationController
    {
        // Body limit: the largest allowed file as base64, plus room for the other JSON fields.
        private readonly p_llmserver_repo _repo;
        private readonly sys_user_repo _userRepo;

        public p_llmserverController(MongoDBContext context)
        {
            _repo = new p_llmserver_repo(context);
            _userRepo = new sys_user_repo(context);
        }

        // ── List ───────────────────────────────────────────────────────────────

        public IActionResult get_chat_result([FromBody] JObject json)
        {


            return Ok(new { mess = "" });
        }

    }
}
