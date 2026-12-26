using authen.common.BaseClass;
using authen.common.Security;
using authen.Database.Mongodb.Collection;
using authen.procedure.data.DataAccess;
using authen.procedure.data.Models;
using authen.procedure.web.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;
using Newtonsoft.Json;
using System.Text;

namespace authen.procedure.web.Controller
{
    // Assistant that answers questions about the caller's own documents.
    [ApiController]
    [Authorize]
    [HasPermission(Permissions.AiUse)]
    [EnableRateLimiting("ai-user")]
    public partial class p_llmserverController : BaseAuthenticationController
    {
        private const int MaxQuestionLength = 1000;
        private const int MaxHistoryTurns = 8;
        private const int MaxDocuments = 50;

        private readonly p_llmserver_repo _repo;
        private readonly ChatService _chat;

        public p_llmserverController(MongoDBContext context, ChatService chat)
        {
            _repo = new p_llmserver_repo(context);
            _chat = chat;
        }

        // ── Whole answer in one response ───────────────────────────────────────

        [HttpPost]
        public async Task<IActionResult> get_chat_result([FromBody] ChatRequest request, CancellationToken token)
        {
            var question = ReadQuestion(request, out var error);
            if (question == null) return BadRequest(new { message = error });

            var text = new StringBuilder();
            var source = "";
            await foreach (var chunk in _chat.AskAsync(await BuildContext(request, question, token), token))
            {
                text.Append(chunk.Text);
                source = chunk.Source;
            }
            return Ok(new { mess = text.ToString(), strSource = source });
        }

        // ── Answer as it is written (server-sent events) ───────────────────────

        [HttpPost]
        public async Task stream_chat([FromBody] ChatRequest request, CancellationToken token)
        {
            var question = ReadQuestion(request, out var error);
            if (question == null)
            {
                Response.StatusCode = StatusCodes.Status400BadRequest;
                await Response.WriteAsJsonAsync(new { message = error }, token);
                return;
            }

            var context = await BuildContext(request, question, token);
            Response.ContentType = "text/event-stream";
            Response.Headers.CacheControl = "no-cache";
            Response.Headers["X-Accel-Buffering"] = "no"; // a proxy must not hold the parts back
            await foreach (var chunk in _chat.AskAsync(context, token))
            {
                var data = JsonConvert.SerializeObject(new { strSource = chunk.Source, strText = chunk.Text });
                await Response.WriteAsync($"data: {data}\n\n", token);
                await Response.Body.FlushAsync(token);
            }
            await Response.WriteAsync("data: [DONE]\n\n", token);
        }

        // ── Helpers ────────────────────────────────────────────────────────────

        private static string? ReadQuestion(ChatRequest request, out string error)
        {
            var question = (request.strUserInput ?? "").Trim();
            error = question.Length == 0
                ? "Please enter a question."
                : question.Length > MaxQuestionLength
                    ? $"The question may have at most {MaxQuestionLength} characters."
                    : "";
            return error.Length == 0 ? question : null;
        }

        private async Task<ChatContext> BuildContext(ChatRequest request, string question, CancellationToken token)
        {
            var history = (request.arrHistory ?? new List<ChatTurn>())
                .Where(t => t.strRole is "user" or "assistant" && !string.IsNullOrWhiteSpace(t.strContent))
                .TakeLast(MaxHistoryTurns)
                .Select(t => new ChatTurn
                {
                    strRole = t.strRole,
                    strContent = t.strContent!.Length > 2000 ? t.strContent[..2000] : t.strContent
                })
                .ToList();
            var documents = await _repo.GetSummaries(User.Identity?.Name ?? "", MaxDocuments, token);
            return new ChatContext(question, request.strLanguage ?? "en", history, documents);
        }
    }
}
