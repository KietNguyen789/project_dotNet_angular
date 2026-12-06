using MongoDB.Bson;
using MongoDB.Bson.Serialization.Attributes;

namespace authen.Database.System
{
    public class User
    {
        [BsonId]
        [BsonRepresentation(BsonType.ObjectId)]
        public string id { get; set; }

        public string Username { get; set; }
        public string? fullName { get; set; }
        public string? email { get; set; }
        public string? phone_number { get; set; }
        public int gender { get; set; }

        [BsonDateTimeOptions(Kind = DateTimeKind.Utc)]
        public DateTime? date_of_birth { get; set; }

        public string role { get; set; } = "User";
        public string Info { get; set; } = "";
        public bool isActive { get; set; } = true;

        [BsonDateTimeOptions(Kind = DateTimeKind.Utc)]
        public DateTime createdAt { get; set; } = DateTime.UtcNow;

        [BsonDateTimeOptions(Kind = DateTimeKind.Utc)]
        public DateTime? lastLoginAt { get; set; }

        public byte[] PasswordHash { get; set; }
        public byte[] PasswordSalt { get; set; }
    }
}
