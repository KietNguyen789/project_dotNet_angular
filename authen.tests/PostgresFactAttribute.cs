using Npgsql;
using Xunit;

namespace authen.tests
{
    // Runs only when SHOP_TEST_DB is set. The tests delete all shop data, so they refuse any
    // database that is not called shop_test.
    public sealed class PostgresFactAttribute : FactAttribute
    {
        public static readonly string? ConnectionString = Environment.GetEnvironmentVariable("SHOP_TEST_DB");

        public PostgresFactAttribute()
        {
            if (string.IsNullOrWhiteSpace(ConnectionString))
                Skip = "Set SHOP_TEST_DB to a PostgreSQL database named shop_test.";
            else if (new NpgsqlConnectionStringBuilder(ConnectionString).Database != "shop_test")
                Skip = "SHOP_TEST_DB must point to a database named shop_test.";
        }
    }
}
