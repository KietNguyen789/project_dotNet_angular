using authen.common.Security;
using authen.Database.Mongodb.Collection;
using authen.Database.System;
using MongoDB.Driver;
using System.Collections.Concurrent;

namespace authen.system.data.DataAccess
{
    // Permissions per role. Read on every protected request, so the answer is cached briefly.
    public class sys_permission_repo : IRolePermissionStore
    {
        private static readonly TimeSpan CacheTime = TimeSpan.FromSeconds(60);
        private static readonly ConcurrentDictionary<string, (IReadOnlySet<string> set, DateTime until)> Cache = new();

        private readonly MongoDBContext _context;
        public sys_permission_repo(MongoDBContext context) => _context = context;

        private string CacheKey(string role) =>
            $"{_context._database.DatabaseNamespace.DatabaseName}|{role}";

        public async Task<IReadOnlySet<string>> GetPermissionsAsync(string role)
        {
            // Admin always holds everything: nobody can lock every administrator out.
            if (role == Roles.Admin) return Roles.DefaultPermissions(role);

            if (Cache.TryGetValue(CacheKey(role), out var hit) && hit.until > DateTime.UtcNow) return hit.set;

            var saved = await _context.rolePermission_col.Find(r => r.role == role).FirstOrDefaultAsync();
            var set = saved == null
                ? Roles.DefaultPermissions(role)
                : saved.permissions.Intersect(Permissions.All).ToHashSet();
            Cache[CacheKey(role)] = (set, DateTime.UtcNow.Add(CacheTime));
            return set;
        }

        // The built-in roles, then the ones an administrator created.
        public async Task<List<string>> GetRolesAsync()
        {
            var saved = await _context.rolePermission_col.Find(_ => true)
                .Project(r => r.role).ToListAsync();
            return Roles.All.Concat(saved.Except(Roles.All).OrderBy(r => r, StringComparer.OrdinalIgnoreCase)).ToList();
        }

        // False when the name is taken. The role is the document id, so of two administrators who
        // create the same role at once only one succeeds.
        public async Task<bool> CreateRoleAsync(string role, IEnumerable<string> permissions, string createdBy)
        {
            if ((await GetRolesAsync()).Contains(role, StringComparer.OrdinalIgnoreCase)) return false;
            try
            {
                await _context.rolePermission_col.InsertOneAsync(new RolePermission
                {
                    role = role,
                    permissions = permissions.Distinct().ToList(),
                    updatedBy = createdBy
                });
            }
            catch (MongoWriteException ex) when (ex.WriteError.Category == ServerErrorCategory.DuplicateKey)
            {
                return false;
            }
            Cache.TryRemove(CacheKey(role), out _);
            return true;
        }

        public async Task SaveAsync(string role, IEnumerable<string> permissions, string updatedBy)
        {
            var doc = new RolePermission
            {
                role = role,
                permissions = permissions.Distinct().ToList(),
                updatedBy = updatedBy,
                updatedAt = DateTime.UtcNow
            };
            await _context.rolePermission_col.ReplaceOneAsync(
                r => r.role == role, doc, new ReplaceOptions { IsUpsert = true });
            Cache.TryRemove(CacheKey(role), out _);
        }
    }
}
