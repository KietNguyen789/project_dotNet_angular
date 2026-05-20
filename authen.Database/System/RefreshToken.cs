using MongoDB.Bson;
using MongoDB.Bson.Serialization.Attributes;

namespace authen.Database.System
{
    public class RefreshToken
    {
        [BsonId]
        [BsonRepresentation(BsonType.ObjectId)]
        public string id { get; set; }

        public string userId { get; set; }
        public string token { get; set; }
        public bool isRevoked { get; set; } = false;

        [BsonDateTimeOptions(Kind = DateTimeKind.Utc)]
        public DateTime createdAt { get; set; } = DateTime.UtcNow;

        [BsonDateTimeOptions(Kind = DateTimeKind.Utc)]
        public DateTime expiresAt { get; set; }
    }
}
