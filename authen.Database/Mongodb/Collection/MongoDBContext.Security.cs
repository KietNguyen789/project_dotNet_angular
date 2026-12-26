using authen.Database.System;
using MongoDB.Driver;

namespace authen.Database.Mongodb.Collection
{
    // Collections of the permission and audit features.
    public partial class MongoDBContext
    {
        public IMongoCollection<RolePermission> rolePermission_col =>
            _database.GetCollection<RolePermission>("RolePermissions");

        public IMongoCollection<AuditLog> auditLog_col =>
            _database.GetCollection<AuditLog>("AuditLogs");
    }
}
