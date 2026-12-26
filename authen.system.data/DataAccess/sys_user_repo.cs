using authen.Database.Mongodb.Collection;
using authen.Database.System;
using authen.system.data.Models;
using MongoDB.Driver;
using System.Security.Cryptography;
using System.Text;

namespace authen.system.data.DataAccess
{
    public class sys_user_repo
    {
        public readonly MongoDBContext _context;

        public sys_user_repo(MongoDBContext context)
        {
            _context = context;
        }

        // ── User queries ───────────────────────────────────────────────────────

        public User? GetByEmail(string email) =>
            _context.sys_user_col.Find(u => u.email == email).FirstOrDefault();

        public User? GetById(string id) =>
            _context.sys_user_col.Find(u => u.id == id).FirstOrDefault();

        public bool HasAdmin() =>
            _context.sys_user_col.Find(u => u.role == "Admin" && u.isActive).Any();

        public PagedResult<UserDto> GetPaged(int page, int pageSize, string? search)
        {
            var filter = Builders<User>.Filter.Empty;

            if (!string.IsNullOrWhiteSpace(search))
            {
                var searchLower = search.ToLower();
                filter = Builders<User>.Filter.Or(
                    Builders<User>.Filter.Where(u => u.fullName != null && u.fullName.ToLower().Contains(searchLower)),
                    Builders<User>.Filter.Where(u => u.email != null && u.email.ToLower().Contains(searchLower)),
                    Builders<User>.Filter.Where(u => u.Username != null && u.Username.ToLower().Contains(searchLower))
                );
            }

            var total = (int)_context.sys_user_col.CountDocuments(filter);
            var query = _context.sys_user_col
                .Find(filter)
                .SortByDescending(u => u.createdAt);
            var users = (pageSize == -1
                    ? query
                    : query.Skip((page - 1) * pageSize).Limit(pageSize))
                .ToList()
                .Select(ToDto)
                .ToList();

            return new PagedResult<UserDto>
            {
                data = users,
                total = total,
                page = page,
                pageSize = pageSize
            };
        }

        public DashboardDto GetDashboard()
        {
            var all = _context.sys_user_col.Find(_ => true).ToList();
            var today = DateTime.UtcNow.Date;
            return new DashboardDto
            {
                totalUsers = all.Count,
                activeUsers = all.Count(u => u.isActive),
                adminCount = all.Count(u => u.role == "Admin"),
                newUsersToday = all.Count(u => u.createdAt.Date == today),
                maleCount = all.Count(u => u.gender == 1),
                femaleCount = all.Count(u => u.gender != 1)
            };
        }

        // ── Mutations ──────────────────────────────────────────────────────────

        public async Task UpdateLastLogin(string id)
        {
            var update = Builders<User>.Update.Set(u => u.lastLoginAt, DateTime.UtcNow);
            await _context.sys_user_col.UpdateOneAsync(u => u.id == id, update);
        }

        public async Task UpdateProfile(string id, string? fullName, int gender, DateTime? date_of_birth)
        {
            var update = Builders<User>.Update
                .Set(u => u.fullName, fullName)
                .Set(u => u.gender, gender)
                .Set(u => u.date_of_birth, date_of_birth);
            await _context.sys_user_col.UpdateOneAsync(u => u.id == id, update);
        }

        public async Task UpdateUser(string id, string? email, string? phone_number, string? fullName,
            int gender, DateTime? date_of_birth, string role, string Info)
        {
            var update = Builders<User>.Update
                .Set(u => u.email, email)
                .Set(u => u.phone_number, phone_number)
                .Set(u => u.fullName, fullName)
                .Set(u => u.gender, gender)
                .Set(u => u.date_of_birth, date_of_birth)
                .Set(u => u.role, role)
                .Set(u => u.Info, Info);
            await _context.sys_user_col.UpdateOneAsync(u => u.id == id, update);
        }

        public async Task UpdatePassword(string id, byte[] hash, byte[] salt)
        {
            var update = Builders<User>.Update
                .Set(u => u.PasswordHash, hash)
                .Set(u => u.PasswordSalt, salt);
            await _context.sys_user_col.UpdateOneAsync(u => u.id == id, update);
        }

        public async Task UpdateRole(string id, string role)
        {
            var update = Builders<User>.Update.Set(u => u.role, role);
            await _context.sys_user_col.UpdateOneAsync(u => u.id == id, update);
        }

        public async Task SetActive(string id, bool isActive)
        {
            var update = Builders<User>.Update.Set(u => u.isActive, isActive);
            await _context.sys_user_col.UpdateOneAsync(u => u.id == id, update);
        }

        public async Task SoftDelete(string id) => await SetActive(id, false);

        // ── Refresh tokens ─────────────────────────────────────────────────────

        public async Task<RefreshToken> CreateRefreshToken(string userId)
        {
            // Revoke all existing tokens for this user first
            var revokeUpdate = Builders<RefreshToken>.Update.Set(t => t.isRevoked, true);
            await _context.refreshToken_col.UpdateManyAsync(
                t => t.userId == userId && !t.isRevoked, revokeUpdate);

            // Only the hash is stored: a leaked database does not leak usable sessions.
            var rawToken = Convert.ToBase64String(RandomNumberGenerator.GetBytes(64));
            var token = new RefreshToken
            {
                userId = userId,
                token = HashToken(rawToken),
                expiresAt = DateTime.UtcNow.AddDays(7),
                createdAt = DateTime.UtcNow
            };
            await _context.refreshToken_col.InsertOneAsync(token);
            token.token = rawToken;
            return token;
        }

        private static string HashToken(string token) =>
            Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(token)));

        public RefreshToken? GetRefreshToken(string token)
        {
            var hash = HashToken(token);
            return _context.refreshToken_col
                .Find(t => t.token == hash && !t.isRevoked && t.expiresAt > DateTime.UtcNow)
                .FirstOrDefault();
        }

        public async Task RevokeRefreshToken(string token)
        {
            var update = Builders<RefreshToken>.Update.Set(t => t.isRevoked, true);
            var hash = HashToken(token);
            await _context.refreshToken_col.UpdateOneAsync(t => t.token == hash, update);
        }

        // ── Helper ─────────────────────────────────────────────────────────────

        public static UserDto ToDto(User u) => new()
        {
            id = u.id,
            username = u.Username,
            fullName = u.fullName,
            email = u.email,
            phone_number = u.phone_number,
            gender = u.gender,
            date_of_birth = u.date_of_birth,
            role = u.role,
            isActive = u.isActive,
            createdAt = u.createdAt,
            lastLoginAt = u.lastLoginAt
        };

        // ── Legacy ─────────────────────────────────────────────────────────────
        public User getElementById(string email) => GetByEmail(email);
    }
}
