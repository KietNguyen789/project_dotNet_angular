using authen.Database.Mongodb.Collection;
using authen.Database.System;
using authen.procedure.data.Models;
using MongoDB.Driver;

namespace authen.procedure.data.DataAccess
{
    // Data access of the Procedure flow. Every query is scoped by ownerId, so a
    // user can never read or change another user's document.
    public class p_procedure_repo
    {
        private readonly MongoDBContext _context;

        public p_procedure_repo(MongoDBContext context)
        {
            _context = context;
        }

        // ── Queries ────────────────────────────────────────────────────────────

        // statuses = null/empty means every status.
        public List<ProcedureDoc> GetByOwner(string ownerId, IReadOnlyCollection<string>? statuses = null)
        {
            var filter = Builders<ProcedureDoc>.Filter.Eq(d => d.ownerId, ownerId);
            if (statuses != null && statuses.Count > 0)
                filter &= Builders<ProcedureDoc>.Filter.In(d => d.status, statuses);

            return _context.procedureDoc_col
                .Find(filter)
                .SortByDescending(d => d.createdAt)
                .ToList();
        }

        private ProcedureDoc? GetById(string id) =>
            _context.procedureDoc_col.Find(d => d.id == id).FirstOrDefault();

        // ── Mutations ──────────────────────────────────────────────────────────

        // Creates the document, or updates it while it is still "saved".
        // Conflict = it exists but is already signed/published (or was created at the same moment).
        public async Task<(ProcedureDoc? doc, ProcedureOpResult result)> Save(ProcedureDoc incoming)
        {
            var update = Builders<ProcedureDoc>.Update
                .Set(d => d.docName, incoming.docName)
                .Set(d => d.docType, incoming.docType)
                .Set(d => d.mimeType, incoming.mimeType)
                .Set(d => d.fileExtension, incoming.fileExtension)
                .Set(d => d.content, incoming.content)
                .Set(d => d.updatedAt, DateTime.UtcNow);

            var updated = await Transition(incoming.id, incoming.ownerId, ProcedureStatus.Saved, update);
            if (updated.result != ProcedureOpResult.NotFound) return updated;

            // Not found for this owner. If the id belongs to someone else, hide that it exists.
            if (GetById(incoming.id) != null) return (null, ProcedureOpResult.NotFound);

            try
            {
                await _context.procedureDoc_col.InsertOneAsync(incoming);
                return (incoming, ProcedureOpResult.Ok);
            }
            catch (MongoWriteException ex) when (ex.WriteError.Category == ServerErrorCategory.DuplicateKey)
            {
                return (null, ProcedureOpResult.Conflict);
            }
        }

        // saved -> signed
        public Task<(ProcedureDoc? doc, ProcedureOpResult result)> Sign(string id, string ownerId, string signedBy)
        {
            var now = DateTime.UtcNow;
            var update = Builders<ProcedureDoc>.Update
                .Set(d => d.status, ProcedureStatus.Signed)
                .Set(d => d.signedBy, signedBy)
                .Set(d => d.signedAt, now)
                .Set(d => d.updatedAt, now);
            return Transition(id, ownerId, ProcedureStatus.Saved, update);
        }

        public ProcedureDoc? GetOwned(string id, string ownerId) =>
            _context.procedureDoc_col.Find(d => d.id == id && d.ownerId == ownerId).FirstOrDefault();

        // saved -> signed, together with the stamped file. `readAt` is the updatedAt of the version
        // that was stamped: if the document was edited meanwhile, the signature is refused.
        public async Task<(ProcedureDoc? doc, ProcedureOpResult result)> SignStamped(
            string id, string ownerId, string signedBy, byte[] stampedContent, DateTime readAt)
        {
            var now = DateTime.UtcNow;
            var update = Builders<ProcedureDoc>.Update
                .Set(d => d.content, stampedContent)
                .Set(d => d.status, ProcedureStatus.Signed)
                .Set(d => d.signedBy, signedBy)
                .Set(d => d.signedAt, now)
                .Set(d => d.updatedAt, now);
            var doc = await _context.procedureDoc_col.FindOneAndUpdateAsync(
                d => d.id == id && d.ownerId == ownerId && d.status == ProcedureStatus.Saved && d.updatedAt == readAt,
                update,
                new FindOneAndUpdateOptions<ProcedureDoc> { ReturnDocument = ReturnDocument.After });
            return (doc, doc != null ? ProcedureOpResult.Ok : ProcedureOpResult.Conflict);
        }

        // signed -> published
        public Task<(ProcedureDoc? doc, ProcedureOpResult result)> Publish(string id, string ownerId)
        {
            var now = DateTime.UtcNow;
            var update = Builders<ProcedureDoc>.Update
                .Set(d => d.status, ProcedureStatus.Published)
                .Set(d => d.publishedAt, now)
                .Set(d => d.updatedAt, now);
            return Transition(id, ownerId, ProcedureStatus.Signed, update);
        }

        // One atomic "update if it is still in status `from`", so two requests can
        // never both move the same document (e.g. sign it twice, or edit it while it is being signed).
        // Ok = changed; Conflict = the document is mine but not in status `from`; NotFound = not mine / missing.
        private async Task<(ProcedureDoc? doc, ProcedureOpResult result)> Transition(
            string id, string ownerId, string from, UpdateDefinition<ProcedureDoc> update)
        {
            var doc = await _context.procedureDoc_col.FindOneAndUpdateAsync(
                d => d.id == id && d.ownerId == ownerId && d.status == from,
                update,
                new FindOneAndUpdateOptions<ProcedureDoc> { ReturnDocument = ReturnDocument.After });
            if (doc != null) return (doc, ProcedureOpResult.Ok);

            var exists = _context.procedureDoc_col
                .CountDocuments(d => d.id == id && d.ownerId == ownerId) > 0;
            return (null, exists ? ProcedureOpResult.Conflict : ProcedureOpResult.NotFound);
        }

        // ── Helper ─────────────────────────────────────────────────────────────

        public static ProcedureDocDto ToDto(ProcedureDoc d) => new()
        {
            strDocId = d.id,
            strOwnerId = d.ownerId,
            strDocName = d.docName,
            strDocType = d.docType,
            strMimeType = d.mimeType,
            strFileExtension = d.fileExtension,
            strContentBase64 = Convert.ToBase64String(d.content),
            strStatus = d.status,
            bolDirty = false,
            strCreatedAt = FormatDate(d.createdAt),
            strUpdatedAt = FormatDate(d.updatedAt),
            strSignedBy = d.signedBy,
            strSignedAt = FormatDate(d.signedAt),
            strPublishedAt = FormatDate(d.publishedAt)
        };

        // ISO 8601 UTC, or "" when the step has not happened yet (the front-end uses "" for that).
        private static string FormatDate(DateTime? value) =>
            value.HasValue ? DateTime.SpecifyKind(value.Value, DateTimeKind.Utc).ToString("o") : "";
    }
}
