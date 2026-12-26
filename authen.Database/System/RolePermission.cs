using MongoDB.Bson.Serialization.Attributes;

namespace authen.Database.System
{
    // Permissions an administrator saved for a role. Collection: RolePermissions.
    public class RolePermission
    {
        [BsonId]
        public string role { get; set; } = "";
        public List<string> permissions { get; set; } = new();
        public string updatedBy { get; set; } = "";

        [BsonDateTimeOptions(Kind = DateTimeKind.Utc)]
        public DateTime updatedAt { get; set; } = DateTime.UtcNow;
    }
}
