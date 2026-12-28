using authen.common.BaseClass;
using authen.common.Security;
using authen.Database.Mongodb.Collection;
using authen.procedure.data.DataAccess;
using authen.procedure.data.Models;
using authen.procedure.web.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;

namespace authen.procedure.web.Controller
{
    // Answers questions from the content of the caller's own documents.
    // Routes: p_documentqa.ctr/<action>. Nothing is written to the database.
    [ApiController]
    [Authorize]
    [HasPermission(Permissions.AiUse)]
    [EnableRateLimiting("ai-user")]
    public partial class p_documentqaController : BaseAuthenticationController
    {
        private const int MaxQuestionLength = 1000;
        private const int MaxDocuments = 30;

        private readonly p_documentqa_repo _repo;
        private readonly DocumentQaService _service;

        public p_documentqaController(MongoDBContext context, DocumentQaService service)
        {
            _repo = new p_documentqa_repo(context);
            _service = service;
        }

        // ── Documents that can be asked about (newest first) ───────────────────

        [HttpGet]
        public async Task<IActionResult> get_list_document(CancellationToken token)
        {
            var ownerId = User.Identity?.Name;
            if (string.IsNullOrEmpty(ownerId)) return Unauthorized();

            var documents = await _repo.GetHeaders(ownerId, null, MaxDocuments, token);
            return Ok(documents.Select(d => new DocumentListItemDto
            {
                strDocId = d.id,
                strDocName = d.name,
                strFileExtension = d.extension,
                strStatus = d.status,
                bolReadable = DocumentReaders.All.ContainsKey(d.extension)
            }));
        }

        // ── Question ───────────────────────────────────────────────────────────

        [HttpPost]
        public async Task<IActionResult> ask_document([FromBody] DocumentQuestionRequest request, CancellationToken token)
        {
            var ownerId = User.Identity?.Name;
            if (string.IsNullOrEmpty(ownerId)) return Unauthorized();
            var (question, documents, error) = await ReadRequest(request, ownerId, token);
            if (error != null) return error;

            var answer = await _service.AskAsync(question, request.strLanguage ?? "en", documents,
                (id, t) => _repo.GetContent(id, ownerId, t), token);
            return answer.strAnswer.Length > 0
                ? Ok(answer)
                : UnprocessableEntity(new { message = "No text could be read from the documents.", answer.arrWarnings });
        }

        // ── Only the related passages, without the language model ──────────────

        [HttpPost]
        public async Task<IActionResult> search_document([FromBody] DocumentQuestionRequest request, CancellationToken token)
        {
            var ownerId = User.Identity?.Name;
            if (string.IsNullOrEmpty(ownerId)) return Unauthorized();
            var (question, documents, error) = await ReadRequest(request, ownerId, token);
            if (error != null) return error;

            return Ok(await _service.SearchAsync(question, documents,
                (id, t) => _repo.GetContent(id, ownerId, t), token));
        }

        // ── Helper ─────────────────────────────────────────────────────────────

        // The checked question and the documents to look in, or the error to return.
        private async Task<(string question, List<DocumentHeader> documents, IActionResult? error)> ReadRequest(
            DocumentQuestionRequest request, string ownerId, CancellationToken token)
        {
            var none = new List<DocumentHeader>();
            var question = (request.strQuestion ?? "").Trim();
            if (question.Length == 0)
                return ("", none, BadRequest(new { message = "Please enter a question." }));
            if (question.Length > MaxQuestionLength)
                return ("", none, BadRequest(new { message = $"The question may have at most {MaxQuestionLength} characters." }));
            var docId = string.IsNullOrWhiteSpace(request.strDocId) ? null : request.strDocId.Trim();
            if (docId != null && !ProcedureRules.IsValidDocId(docId))
                return ("", none, BadRequest(new { message = "Document id is invalid." }));

            var documents = await _repo.GetHeaders(ownerId, docId, MaxDocuments, token);
            return documents.Count == 0
                ? ("", none, NotFound(new { message = "Document not found." }))
                : (question, documents, null);
        }
    }
}
