using Npgsql;
using System.Data;

namespace authen.Database.Postgres
{
    public sealed class ShopDatabaseNotConfiguredException : Exception
    {
        public ShopDatabaseNotConfiguredException() : base("ConnectionStrings:Postgres is empty.") { }
    }

    // Connections and transactions of the shop. One instance per application: the data source owns the pool.
    public sealed class ShopDatabase : IAsyncDisposable
    {
        public const int MaxAttempts = 3;
        private readonly NpgsqlDataSource? _source;

        public ShopDatabase(string? connectionString)
        {
            if (!string.IsNullOrWhiteSpace(connectionString)) _source = NpgsqlDataSource.Create(connectionString);
        }

        // The rest of the application works without PostgreSQL; only the shop needs it.
        public bool IsConfigured => _source != null;

        public async Task<NpgsqlConnection> OpenAsync(CancellationToken token) =>
            await (_source ?? throw new ShopDatabaseNotConfiguredException()).OpenConnectionAsync(token);

        // Runs the work in one transaction. When PostgreSQL ends it because of a deadlock or a
        // serialization failure, everything was rolled back, so the whole work is safe to run again.
        // The work must therefore do nothing outside the database (no e-mail, no payment).
        public async Task<T> InTransactionAsync<T>(
            Func<NpgsqlConnection, NpgsqlTransaction, Task<T>> work, CancellationToken token)
        {
            for (var attempt = 1; ; attempt++)
            {
                try
                {
                    await using var connection = await OpenAsync(token);
                    await using var transaction =
                        await connection.BeginTransactionAsync(IsolationLevel.ReadCommitted, token);
                    // Waiting forever for a lock would use up the connection pool.
                    await using (var command = new NpgsqlCommand("SET LOCAL lock_timeout = '3s'", connection, transaction))
                        await command.ExecuteNonQueryAsync(token);

                    var result = await work(connection, transaction);
                    await transaction.CommitAsync(token);
                    return result;
                }
                catch (PostgresException ex) when (attempt < MaxAttempts && IsRetryable(ex))
                {
                    // A random pause, so the two sides of a deadlock do not meet again.
                    await Task.Delay(Random.Shared.Next(20, 60) * attempt, token);
                }
            }
        }

        private static bool IsRetryable(PostgresException ex) =>
            ex.SqlState is PostgresErrorCodes.DeadlockDetected or PostgresErrorCodes.SerializationFailure;

        public ValueTask DisposeAsync() => _source?.DisposeAsync() ?? ValueTask.CompletedTask;
    }
}
