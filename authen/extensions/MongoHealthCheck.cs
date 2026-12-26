using authen.common.Helpers;
using authen.Database.Mongodb.Collection;
using Microsoft.Extensions.Diagnostics.HealthChecks;
using Microsoft.Extensions.Options;
using MongoDB.Bson;
using MongoDB.Driver;

namespace authen.extensions
{
    public sealed class MongoHealthCheck : IHealthCheck
    {
        private readonly IMongoClient _client;
        private readonly string _database;

        public MongoHealthCheck(IConfiguration configuration, IOptions<AppSettings> settings)
        {
            // MongoDBContext creates indexes when it is built; a health check must only read.
            _client = new MongoClient(configuration.GetConnectionString("MongoDB"));
            _database = settings.Value.default_database;
        }

        public async Task<HealthCheckResult> CheckHealthAsync(HealthCheckContext context, CancellationToken token = default)
        {
            using var timeout = CancellationTokenSource.CreateLinkedTokenSource(token);
            timeout.CancelAfter(TimeSpan.FromSeconds(3));
            try
            {
                await _client.GetDatabase(_database)
                    .RunCommandAsync<BsonDocument>(new BsonDocument("ping", 1), cancellationToken: timeout.Token);
                return HealthCheckResult.Healthy();
            }
            catch (Exception ex)
            {
                return HealthCheckResult.Unhealthy("MongoDB does not answer.", ex);
            }
        }
    }
}
