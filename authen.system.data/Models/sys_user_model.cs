using authen.Database.System;
using MongoDB.Bson;
using MongoDB.Bson.Serialization.Attributes;

namespace authen.system.data.Models
{
    public class sys_user_model
    {
        public sys_user_model() { db = new User(); }

        public User db { get; set; }

        [BsonId]
        public string id { get; set; }
        public string username { get; set; }
        public string password { get; set; }
        public string? currentPassword { get; set; }
        public string? newPassword { get; set; }
        public string? fullName { get; set; }
        public string? email { get; set; }
        public string? phone_number { get; set; }
        public int gender { get; set; }
        public DateTime? date_of_birth { get; set; }
        public string? role { get; set; }
    }

    // ── Pagination ─────────────────────────────────────────────────────────────
    public class PagedResult<T>
    {
        public List<T> data { get; set; } = new();
        public int total { get; set; }
        public int page { get; set; }
        public int pageSize { get; set; }
        public int totalPages => (int)Math.Ceiling((double)total / pageSize);
    }

    // ── Response DTOs ──────────────────────────────────────────────────────────
    public class UserDto
    {
        public string id { get; set; }
        public string username { get; set; }
        public string? fullName { get; set; }
        public string? email { get; set; }
        public string? phone_number { get; set; }
        public int gender { get; set; }
        public DateTime? date_of_birth { get; set; }
        public string role { get; set; }
        public bool isActive { get; set; }
        public DateTime createdAt { get; set; }
        public DateTime? lastLoginAt { get; set; }
    }

    public class DashboardDto
    {
        public int totalUsers { get; set; }
        public int activeUsers { get; set; }
        public int adminCount { get; set; }
        public int newUsersToday { get; set; }
        public int maleCount { get; set; }
        public int femaleCount { get; set; }
    }

    public class TokenResponseDto
    {
        public string accessToken { get; set; }
        public string refreshToken { get; set; }
        public UserDto user { get; set; }
    }
}
