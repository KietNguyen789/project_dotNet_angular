using MongoDB.Bson;
using MongoDB.Bson.Serialization.Attributes;

namespace authen.Database.System
{
    // Who did which sensitive action, and how it ended. Request bodies are never stored.
    public class AuditLog
    {
        [BsonId]
        [BsonRepresentation(BsonType.ObjectId)]
        public string? id { get; set; }

        public string userId { get; set; } = "";
        public string userEmail { get; set; } = "";
        public string action { get; set; } = "";
        public string targetId { get; set; } = "";
        public int statusCode { get; set; }
        public string ip { get; set; } = "";
        public string traceId { get; set; } = "";

        [BsonDateTimeOptions(Kind = DateTimeKind.Utc)]
        public DateTime createdAt { get; set; } = DateTime.UtcNow;
    }
}
