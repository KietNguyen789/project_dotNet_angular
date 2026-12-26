using authen.common.BaseClass;
using authen.Database.Mongodb.Collection;
using authen.Database.System;
using authen.procedure.data.DataAccess;
using authen.procedure.data.Models;
using authen.procedure.web.Services;
using authen.system.data.DataAccess;
using authen.system.web.Filters;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace authen.procedure.web.Controller
{
    // Routes: p_procedure.ctr/<action>. Every action needs a logged-in user and only
    // touches that user's own documents. The flow is: update_procedure (save) ->
    // update_sign_procedure -> update_public_procedure.
    [ApiController]
    [Authorize]
    public partial class p_procedureController : BaseAuthenticationController
    {
        // Body limit: the largest allowed file as base64, plus room for the other JSON fields.
        private const long BodyLimit = ProcedureRules.MaxBase64Length + 64 * 1024;

        private readonly p_procedure_repo _repo;
        private readonly sys_user_repo _userRepo;

        public p_procedureController(MongoDBContext context)
        {
            _repo = new p_procedure_repo(context);
            _userRepo = new sys_user_repo(context);
        }

        // ── List ───────────────────────────────────────────────────────────────

        [HttpGet]
        // strStatuses (optional, comma separated, e.g. "saved,signed") lets each page load
        // only its own documents; the list carries the file content, so it can be large.
        public IActionResult get_list_use([FromQuery] string? strStatuses = null)
        {
            var ownerId = User.Identity?.Name;
            if (string.IsNullOrEmpty(ownerId)) return Unauthorized();

            if (!ProcedureRules.TryParseStatuses(strStatuses, out var statuses, out var error))
                return BadRequest(new { message = error });

            var docs = _repo.GetByOwner(ownerId, statuses).Select(p_procedure_repo.ToDto).ToList();
            return Ok(docs);
        }

        // ── Save (create or update while still "saved") ────────────────────────

        [HttpPost]
        [RequestSizeLimit(BodyLimit)]
        public async Task<IActionResult> update_procedure([FromBody] ProcedureDocSaveRequest request)
        {
            try
            {
                var ownerId = User.Identity?.Name;
                if (string.IsNullOrEmpty(ownerId)) return Unauthorized();

                var doc = ProcedureRules.BuildForSave(request, ownerId, out var error);
                if (doc == null) return BadRequest(new { message = error });

                var (saved, result) = await _repo.Save(doc);
                return ToActionResult(saved, result, "A signed or published document cannot be changed.");
            }
            catch (Exception ex)
            {
                return BadRequest(new { message = ex.Message });
            }
        }

        // ── Sign (saved -> signed) ─────────────────────────────────────────────

        [HttpPost]
        [Audit("document.sign")]
        public async Task<IActionResult> update_sign_procedure([FromBody] ProcedureDocActionRequest request)
        {
            try
            {
                var ownerId = User.Identity?.Name;
                if (string.IsNullOrEmpty(ownerId)) return Unauthorized();
                if (!ProcedureRules.IsValidDocId(request?.strDocId))
                    return BadRequest(new { message = "Document id is invalid." });

                // The signer is the logged-in user, never a name sent by the client.
                var user = _userRepo.GetById(ownerId);
                if (user == null || !user.isActive)
                    return Unauthorized(new { message = "User not found or banned." });

                if (!string.IsNullOrEmpty(request!.strSignatureBase64))
                    return await SignWithDrawing(request, ownerId, GetSignerName(user));

                var (signed, result) = await _repo.Sign(request!.strDocId!, ownerId, GetSignerName(user));
                return ToActionResult(signed, result, "Only a saved document can be signed.");
            }
            catch (Exception ex)
            {
                return BadRequest(new { message = ex.Message });
            }
        }

        // ── Public (signed -> published) ───────────────────────────────────────

        [HttpPost]
        [Audit("document.publish")]
        public async Task<IActionResult> update_public_procedure([FromBody] ProcedureDocActionRequest request)
        {
            try
            {
                var ownerId = User.Identity?.Name;
                if (string.IsNullOrEmpty(ownerId)) return Unauthorized();
                if (!ProcedureRules.IsValidDocId(request?.strDocId))
                    return BadRequest(new { message = "Document id is invalid." });

                var (published, result) = await _repo.Publish(request!.strDocId!, ownerId);
                return ToActionResult(published, result, "Only a signed document can be published.");
            }
            catch (Exception ex)
            {
                return BadRequest(new { message = ex.Message });
            }
        }

        // ── Helpers ────────────────────────────────────────────────────────────

        private async Task<IActionResult> SignWithDrawing(
            ProcedureDocActionRequest request, string ownerId, string signerName)
        {
            var doc = _repo.GetOwned(request.strDocId!, ownerId);
            if (doc == null) return NotFound(new { message = "Document not found." });
            if (doc.docType != "pdf")
                return BadRequest(new { message = "A drawn signature can only be added to a PDF document." });
            if (!PdfSignatureStamper.TryStamp(doc.content, request.strSignatureBase64!, out var stamped, out var error))
                return BadRequest(new { message = error });

            var (signed, result) = await _repo.SignStamped(doc.id, ownerId, signerName, stamped, doc.updatedAt);
            return ToActionResult(signed, result, "Only a saved document can be signed.");
        }

        private IActionResult ToActionResult(ProcedureDoc? doc, ProcedureOpResult result, string conflictMessage)
        {
            return result switch
            {
                ProcedureOpResult.Ok => Ok(p_procedure_repo.ToDto(doc!)),
                ProcedureOpResult.Conflict => Conflict(new { message = conflictMessage }),
                _ => NotFound(new { message = "Document not found." })
            };
        }

        // Same order the front-end shows: full name, then user name, then email.
        private static string GetSignerName(User user)
        {
            if (!string.IsNullOrWhiteSpace(user.fullName)) return user.fullName;
            if (!string.IsNullOrWhiteSpace(user.Username)) return user.Username;
            return user.email ?? "";
        }
    }
}
