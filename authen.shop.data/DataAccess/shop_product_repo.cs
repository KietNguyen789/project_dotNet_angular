using authen.Database.Postgres;
using authen.shop.data.Models;
using authen.system.data.Models;
using Dapper;
using Npgsql;

namespace authen.shop.data.DataAccess
{
    public class shop_product_repo
    {
        public const int PageSize = 12;

        private const string Columns = """
            id AS intId, name AS strName, description AS strDescription, price AS dblPrice,
            image_url AS strImageUrl, poster AS strPoster, stock AS intStock,
            is_active AS bolIsActive, version AS intVersion
            """;

        private readonly ShopDatabase _database;
        public shop_product_repo(ShopDatabase database) => _database = database;

        // Keyset pagination: "older than the last row I have seen". OFFSET would read and throw away
        // every earlier page, so it gets slower with depth; this does not.
        public async Task<ProductPage> GetPageAsync(string? search, long? beforeId, CancellationToken token)
        {
            // Conditions are added only when used, so PostgreSQL plans for the query it really runs.
            var where = "is_active";
            if (beforeId != null) where += " AND id < @beforeId";
            if (!string.IsNullOrWhiteSpace(search)) where += " AND name ILIKE @pattern";

            await using var connection = await _database.OpenAsync(token);
            // One row more than needed tells whether there is a next page, without counting the table.
            var rows = (await connection.QueryAsync<ProductDto>(new CommandDefinition(
                $"SELECT {Columns} FROM shop_product WHERE {where} ORDER BY id DESC LIMIT {PageSize + 1}",
                new { beforeId, pattern = ToPattern(search) }, cancellationToken: token))).AsList();

            var hasMore = rows.Count > PageSize;
            if (hasMore) rows.RemoveAt(PageSize);
            return new ProductPage { arrRows = rows, intNextId = hasMore ? rows[^1].intId : null };
        }

        public async Task<ProductDto?> GetActiveAsync(long id, CancellationToken token)
        {
            await using var connection = await _database.OpenAsync(token);
            return await connection.QuerySingleOrDefaultAsync<ProductDto>(new CommandDefinition(
                $"SELECT {Columns} FROM shop_product WHERE id = @id AND is_active", new { id }, cancellationToken: token));
        }

        // sellerId null = every seller (administrator).
        public async Task<PagedResult<ProductDto>> GetForSellerAsync(
            string? sellerId, string? search, int page, int pageSize, CancellationToken token)
        {
            var where = "true";
            if (sellerId != null) where += " AND seller_id = @sellerId";
            if (!string.IsNullOrWhiteSpace(search)) where += " AND name ILIKE @pattern";
            var args = new { sellerId, pattern = ToPattern(search), skip = (page - 1L) * pageSize, pageSize };

            await using var connection = await _database.OpenAsync(token);
            var total = await connection.ExecuteScalarAsync<int>(new CommandDefinition(
                $"SELECT count(*) FROM shop_product WHERE {where}", args, cancellationToken: token));
            var rows = await connection.QueryAsync<ProductDto>(new CommandDefinition(
                $"SELECT {Columns} FROM shop_product WHERE {where} ORDER BY id DESC LIMIT @pageSize OFFSET @skip",
                args, cancellationToken: token));
            return new PagedResult<ProductDto> { data = rows.AsList(), total = total, page = page, pageSize = pageSize };
        }

        public async Task<HashSet<string>> GetExistingNamesAsync(
            string sellerId, IEnumerable<string> names, CancellationToken token)
        {
            await using var connection = await _database.OpenAsync(token);
            var found = await connection.QueryAsync<string>(new CommandDefinition(
                "SELECT name FROM shop_product WHERE seller_id = @sellerId AND lower(name) IN (SELECT lower(n) FROM unnest(@names) n)",
                new { sellerId, names = names.ToArray() }, cancellationToken: token));
            return found.ToHashSet(StringComparer.OrdinalIgnoreCase);
        }

        // All rows in one statement: one round trip, and either every new row is saved or none.
        // A name that another request saved in the meantime is skipped by the unique index.
        public async Task<int> InsertManyAsync(
            string sellerId, IReadOnlyList<ProductImportRow> rows, CancellationToken token)
        {
            await using var connection = await _database.OpenAsync(token);
            return await connection.ExecuteAsync(new CommandDefinition("""
                INSERT INTO shop_product (name, description, price, image_url, poster, stock, seller_id)
                SELECT name, description, price, image_url, poster, stock, @sellerId
                FROM unnest(@names, @descriptions, @prices, @images, @posters, @stocks) WITH ORDINALITY
                    AS r(name, description, price, image_url, poster, stock, position)
                ORDER BY position DESC
                ON CONFLICT (seller_id, lower(name)) DO NOTHING
                """,
                new
                {
                    sellerId,
                    names = rows.Select(r => r.strName).ToArray(),
                    descriptions = rows.Select(r => r.strDescription).ToArray(),
                    prices = rows.Select(r => r.dblPrice).ToArray(),
                    images = rows.Select(r => r.strImageUrl).ToArray(),
                    posters = rows.Select(r => r.strPoster).ToArray(),
                    stocks = rows.Select(r => r.intStock).ToArray()
                }, cancellationToken: token));
        }

        // Optimistic concurrency: no lock while the form is open. Every sale raises the version too,
        // so saving an old stock number cannot undo a sale that happened in the meantime.
        public async Task UpdateAsync(string? sellerId, ProductSaveRequest request, CancellationToken token)
        {
            await using var connection = await _database.OpenAsync(token);
            int changed;
            try
            {
                changed = await connection.ExecuteAsync(new CommandDefinition("""
                    UPDATE shop_product
                    SET name = @strName, description = @strDescription, price = @dblPrice, image_url = @strImageUrl,
                        poster = @strPoster, stock = @intStock, is_active = @bolIsActive, version = version + 1
                    WHERE id = @intId AND version = @intVersion AND (@sellerId::text IS NULL OR seller_id = @sellerId)
                    """,
                    new
                    {
                        request.intId, request.strName, request.strDescription, request.dblPrice, request.strImageUrl,
                        request.strPoster, request.intStock, request.bolIsActive, request.intVersion, sellerId
                    }, cancellationToken: token));
            }
            catch (PostgresException ex) when (ex.SqlState == PostgresErrorCodes.UniqueViolation)
            {
                throw new ShopRuleException(409, ShopErrors.NameTaken);
            }
            if (changed == 1) return;

            var exists = await connection.ExecuteScalarAsync<bool>(new CommandDefinition(
                "SELECT EXISTS (SELECT 1 FROM shop_product WHERE id = @intId AND (@sellerId::text IS NULL OR seller_id = @sellerId))",
                new { request.intId, sellerId }, cancellationToken: token));
            throw exists
                ? new ShopRuleException(409, ShopErrors.Changed)
                : new ShopRuleException(404, ShopErrors.NotFound);
        }

        // "50%" must search for the text 50%, not for "50 followed by anything".
        private static string? ToPattern(string? search) => string.IsNullOrWhiteSpace(search)
            ? null
            : "%" + search.Trim().Replace(@"\", @"\\").Replace("%", @"\%").Replace("_", @"\_") + "%";
    }
}
