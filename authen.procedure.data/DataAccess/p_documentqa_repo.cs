using authen.Database.Mongodb.Collection;
using authen.Database.System;
using authen.procedure.data.Models;
using MongoDB.Driver;

namespace authen.procedure.data.DataAccess
{
    // Reads documents for the question and answer feature. Read only, and every query is scoped
    // by ownerId, so a user can never get an answer from another user's document.
    public class p_documentqa_repo
    {
        private readonly MongoDBContext _context;

        public p_documentqa_repo(MongoDBContext context)
        {
            _context = context;
        }

        // Newest documents first, without the file content. docId = null means every document.
        public Task<List<DocumentHeader>> GetHeaders(
            string ownerId, string? docId, int limit, CancellationToken token = default)
        {
            var filter = Builders<ProcedureDoc>.Filter.Eq(d => d.ownerId, ownerId);
            if (docId != null) filter &= Builders<ProcedureDoc>.Filter.Eq(d => d.id, docId);

            return _context.procedureDoc_col
                .Find(filter)
                .SortByDescending(d => d.createdAt)
                .Limit(limit)
                .Project(d => new DocumentHeader
                {
                    id = d.id,
                    name = d.docName,
                    extension = d.fileExtension,
                    status = d.status,
                    updatedAt = d.updatedAt
                })
                .ToListAsync(token);
        }

        // Null = deleted meanwhile, or not a document of this owner.
        public async Task<byte[]?> GetContent(string id, string ownerId, CancellationToken token = default) =>
            await _context.procedureDoc_col
                .Find(d => d.id == id && d.ownerId == ownerId)
                .Project(d => d.content)
                .FirstOrDefaultAsync(token);
    }
}
