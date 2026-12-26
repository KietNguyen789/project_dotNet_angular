using authen.Database.Mongodb.Collection;
using authen.Database.System;
using authen.system.data.Models;
using MongoDB.Bson;
using MongoDB.Driver;

namespace authen.system.data.DataAccess
{
    public class sys_audit_repo
    {
        public const int MaxPageSize = 100;
        private readonly MongoDBContext _context;
        public sys_audit_repo(MongoDBContext context) => _context = context;

        public Task AddAsync(AuditLog log) => _context.auditLog_col.InsertOneAsync(log);

        public async Task<PagedResult<AuditLog>> GetPaged(int page, int pageSize, string? search)
        {
            page = Math.Max(1, page);
            pageSize = Math.Clamp(pageSize, 1, MaxPageSize);

            var filter = Builders<AuditLog>.Filter.Empty;
            if (!string.IsNullOrWhiteSpace(search))
            {
                // Escaped: the search box takes plain text, not a regular expression.
                var pattern = new BsonRegularExpression(
                    global::System.Text.RegularExpressions.Regex.Escape(search.Trim()), "i");
                filter = Builders<AuditLog>.Filter.Or(
                    Builders<AuditLog>.Filter.Regex(a => a.action, pattern),
                    Builders<AuditLog>.Filter.Regex(a => a.userEmail, pattern));
            }

            var total = await _context.auditLog_col.CountDocumentsAsync(filter);
            // _id is an ObjectId, so it sorts by time and is already indexed.
            var rows = await _context.auditLog_col.Find(filter)
                .SortByDescending(a => a.id)
                .Skip((page - 1) * pageSize).Limit(pageSize)
                .ToListAsync();
            return new PagedResult<AuditLog> { data = rows, total = (int)total, page = page, pageSize = pageSize };
        }
    }
}
