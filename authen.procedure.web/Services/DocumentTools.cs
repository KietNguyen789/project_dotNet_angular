using authen.Database.Mongodb.Collection;
using authen.procedure.data.DataAccess;
using authen.procedure.data.Models;
using Microsoft.AspNetCore.Http;
using ModelContextProtocol.Server;
using System.ComponentModel;

namespace authen.procedure.web.Services
{
    // MCP tools: let an external AI client read the signed-in user's own documents. Read only.
    [McpServerToolType]
    public sealed class DocumentTools
    {
        private const int MaxDocuments = 100;
        private readonly p_llmserver_repo _repo;
        private readonly IHttpContextAccessor _http;

        public DocumentTools(MongoDBContext context, IHttpContextAccessor http)
        {
            _repo = new p_llmserver_repo(context);
            _http = http;
        }

        [McpServerTool(Name = "list_my_documents", ReadOnly = true)]
        [Description("Lists the newest documents of the signed-in user: name, type, status and dates.")]
        public async Task<List<DocumentSummary>> ListMyDocuments(
            [Description("Optional status: saved, signed or published. Empty returns every status.")] string? status = null,
            CancellationToken token = default)
        {
            // The owner comes from the verified token, never from an argument the model could choose.
            var ownerId = _http.HttpContext?.User.Identity?.Name;
            if (string.IsNullOrEmpty(ownerId)) return new List<DocumentSummary>();

            var documents = await _repo.GetSummaries(ownerId, MaxDocuments, token);
            return string.IsNullOrWhiteSpace(status)
                ? documents
                : documents.Where(d => d.status.Equals(status.Trim(), StringComparison.OrdinalIgnoreCase)).ToList();
        }
    }
}
