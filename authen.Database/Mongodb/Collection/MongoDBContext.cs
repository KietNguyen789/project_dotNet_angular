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
    }
}
