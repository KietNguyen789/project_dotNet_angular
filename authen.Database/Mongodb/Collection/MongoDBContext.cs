using MongoDB.Driver;
using authen.Database.System;

namespace authen.Database.Mongodb.Collection
{
    public partial class MongoDBContext
    {
        public IMongoDatabase _database { get; }

        public MongoDBContext(IMongoDatabase database)
        {
            _database = database;
            sys_user_col = database.GetCollection<User>("Users");
            refreshToken_col = database.GetCollection<RefreshToken>("RefreshTokens");
            procedureDoc_col = database.GetCollection<ProcedureDoc>("ProcedureDocs");

            // Index: the Procedure list is always read per owner, newest first
            var procedureIndex = Builders<ProcedureDoc>.IndexKeys
                .Ascending(x => x.ownerId).Descending(x => x.createdAt);
            procedureDoc_col.Indexes.CreateOne(new CreateIndexModel<ProcedureDoc>(procedureIndex));

            // Index: RefreshToken tìm theo token string
            var tokenIndex = Builders<RefreshToken>.IndexKeys.Ascending(x => x.token);
            refreshToken_col.Indexes.CreateOne(new CreateIndexModel<RefreshToken>(tokenIndex));

            // Index: tìm user theo email nhanh hơn
            var emailIndex = Builders<User>.IndexKeys.Ascending(x => x.email);
            sys_user_col.Indexes.CreateOne(new CreateIndexModel<User>(emailIndex,
                new CreateIndexOptions { Unique = true, Sparse = true }));
        }

        public readonly IMongoCollection<User> sys_user_col;
        public readonly IMongoCollection<RefreshToken> refreshToken_col;
        public readonly IMongoCollection<ProcedureDoc> procedureDoc_col;
    }
}
