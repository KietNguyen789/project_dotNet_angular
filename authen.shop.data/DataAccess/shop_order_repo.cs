using authen.Database.Postgres;
using authen.shop.data.Models;
using Dapper;
using Npgsql;

namespace authen.shop.data.DataAccess
{
    // Lock order used everywhere: first the order row, then its products by ascending id.
    // A new transaction must keep this sequence, otherwise deadlocks become possible.
    public class shop_order_repo
    {
        private const string Columns = """
            id AS intId, status AS strStatus, total AS dblTotal, payment_method AS strPaymentMethod,
            created_at AS strCreatedAt, expires_at AS strExpiresAt
            """;

        private readonly ShopDatabase _database;
        public shop_order_repo(ShopDatabase database) => _database = database;

        // ── Create: reserve the stock and write the order in one transaction ───

        public async Task<long> CreateAsync(
            string customerId, Guid requestKey, IReadOnlyList<OrderLineRequest> lines, CancellationToken token)
        {
            var known = await FindByKeyAsync(customerId, requestKey, token);
            if (known != null) return known.Value;
            try
            {
                return await _database.InTransactionAsync(
                    (connection, transaction) => ReserveAsync(connection, transaction, customerId, requestKey, lines), token);
            }
            catch (PostgresException ex) when (ex.SqlState == PostgresErrorCodes.UniqueViolation)
            {
                // The same click arrived twice and the other request was faster: answer with its order.
                return await FindByKeyAsync(customerId, requestKey, token) ?? throw new ShopRuleException(409, ShopErrors.Busy);
            }
        }

        private static async Task<long> ReserveAsync(NpgsqlConnection connection, NpgsqlTransaction transaction,
            string customerId, Guid requestKey, IReadOnlyList<OrderLineRequest> lines)
        {
            var ids = lines.Select(l => l.intProductId).ToArray();
            // FOR UPDATE: from here to the commit nobody else can sell these products. Without the lock
            // two customers could both read "1 left" and both buy it.
            var products = (await connection.QueryAsync<ProductDto>("""
                SELECT id AS intId, name AS strName, price AS dblPrice, stock AS intStock
                FROM shop_product WHERE id = ANY(@ids) AND is_active
                ORDER BY id FOR UPDATE
                """, new { ids }, transaction)).ToDictionary(p => p.intId);

            if (products.Count != lines.Count) throw new ShopRuleException(404, ShopErrors.NotFound);
            if (lines.Any(l => products[l.intProductId].intStock < l.intQuantity))
                throw new ShopRuleException(409, ShopErrors.Stock);

            var quantities = lines.Select(l => l.intQuantity).ToArray();
            await connection.ExecuteAsync("""
                UPDATE shop_product p SET stock = p.stock - l.quantity, version = p.version + 1
                FROM unnest(@ids, @quantities) AS l(product_id, quantity) WHERE p.id = l.product_id
                """, new { ids, quantities }, transaction);

            var orderId = await connection.ExecuteScalarAsync<long>("""
                INSERT INTO shop_order (customer_id, request_key, total, expires_at)
                VALUES (@customerId, @requestKey, @total, now() + @reserveFor) RETURNING id
                """,
                new
                {
                    customerId,
                    requestKey,
                    total = lines.Sum(l => products[l.intProductId].dblPrice * l.intQuantity),
                    reserveFor = OrderRules.ReserveFor
                }, transaction);

            await connection.ExecuteAsync("""
                INSERT INTO shop_order_line (order_id, product_id, product_name, price, quantity)
                SELECT @orderId, * FROM unnest(@ids, @names, @prices, @quantities)
                """,
                new
                {
                    orderId, ids, quantities,
                    names = lines.Select(l => products[l.intProductId].strName).ToArray(),
                    prices = lines.Select(l => products[l.intProductId].dblPrice).ToArray()
                }, transaction);
            return orderId;
        }

        private async Task<long?> FindByKeyAsync(string customerId, Guid requestKey, CancellationToken token)
        {
            await using var connection = await _database.OpenAsync(token);
            return await connection.ExecuteScalarAsync<long?>(new CommandDefinition(
                "SELECT id FROM shop_order WHERE customer_id = @customerId AND request_key = @requestKey",
                new { customerId, requestKey }, cancellationToken: token));
        }

        // ── Read ───────────────────────────────────────────────────────────────

        public async Task<OrderDto> GetAsync(string customerId, long id, CancellationToken token)
        {
            var orders = await ReadAsync("customer_id = @customerId AND id = @id", new { customerId, id }, token);
            return orders.SingleOrDefault() ?? throw new ShopRuleException(404, ShopErrors.NotFound);
        }

        public Task<List<OrderDto>> GetLatestAsync(string customerId, CancellationToken token) =>
            ReadAsync("customer_id = @customerId", new { customerId }, token);

        // Two queries for any number of orders, never one query per order.
        private async Task<List<OrderDto>> ReadAsync(string where, object args, CancellationToken token)
        {
            await using var connection = await _database.OpenAsync(token);
            var orders = (await connection.QueryAsync<OrderDto>(new CommandDefinition(
                $"SELECT {Columns} FROM shop_order WHERE {where} ORDER BY id DESC LIMIT 50", args, cancellationToken: token))).AsList();
            var lines = (await connection.QueryAsync<OrderLineDto>(new CommandDefinition("""
                SELECT l.order_id AS intOrderId, l.product_id AS intProductId, l.product_name AS strName,
                       p.image_url AS strImageUrl, l.price AS dblPrice, l.quantity AS intQuantity
                FROM shop_order_line l JOIN shop_product p ON p.id = l.product_id
                WHERE l.order_id = ANY(@ids) ORDER BY l.product_id
                """, new { ids = orders.Select(o => o.intId).ToArray() }, cancellationToken: token)))
                .ToLookup(l => l.intOrderId);
            foreach (var order in orders) order.arrLines = lines[order.intId].ToList();
            return orders;
        }

        // ── Pay: claim the order, call the provider, record the result ─────────
        // The provider is called between two short transactions, so no lock is held while waiting for it.

        // Null = the order is already paid, so there is nothing to charge.
        public Task<PaymentClaim?> ClaimPaymentAsync(string customerId, long orderId, string method, CancellationToken token) =>
            _database.InTransactionAsync(async (connection, transaction) =>
            {
                var order = await connection.QuerySingleOrDefaultAsync<OrderState>("""
                    SELECT status, total, expires_at <= now() AS late FROM shop_order
                    WHERE id = @orderId AND customer_id = @customerId FOR UPDATE
                    """, new { orderId, customerId }, transaction) ?? throw new ShopRuleException(404, ShopErrors.NotFound);

                if (order.status is OrderStatus.Paid or OrderStatus.Confirmed) return null;
                if (order.status == OrderStatus.Paying) throw new ShopRuleException(409, ShopErrors.Paying);
                if (order.status == OrderStatus.Expired || order.late) throw new ShopRuleException(409, ShopErrors.Expired);

                await connection.ExecuteAsync(
                    "UPDATE shop_order SET status = 'paying', payment_method = @method, payment_started_at = now() WHERE id = @orderId",
                    new { orderId, method }, transaction);
                var paymentId = await connection.ExecuteScalarAsync<long>(
                    "INSERT INTO shop_payment (order_id, method, amount) VALUES (@orderId, @method, @total) RETURNING id",
                    new { orderId, method, order.total }, transaction);
                return new PaymentClaim(paymentId, orderId, order.total);
            }, token);

        // finalStatus: the status of a successful order (paid, or confirmed for cash on delivery).
        public Task<bool> RecordPaymentAsync(
            PaymentClaim claim, bool succeeded, string reference, string finalStatus, CancellationToken token) =>
            _database.InTransactionAsync(async (connection, transaction) =>
            {
                await connection.ExecuteAsync("SELECT 1 FROM shop_order WHERE id = @OrderId FOR UPDATE", claim, transaction);
                var updated = await connection.ExecuteAsync("""
                    UPDATE shop_payment SET status = @status, reference = @reference, finished_at = now()
                    WHERE id = @PaymentId AND status = 'processing'
                    """,
                    new { claim.PaymentId, reference, status = succeeded ? "succeeded" : "failed" }, transaction);
                if (updated == 0) return false;

                await connection.ExecuteAsync("UPDATE shop_order SET status = @status WHERE id = @OrderId",
                    new { claim.OrderId, status = succeeded ? finalStatus : OrderStatus.Pending }, transaction);
                return true;
            }, token);

        // ── Background work ────────────────────────────────────────────────────

        // Returns the stock of orders nobody paid. SKIP LOCKED: an order that is being paid right now, or
        // that another instance is already handling, is left alone instead of waited for.
        public Task<int> ExpireAsync(CancellationToken token) =>
            _database.InTransactionAsync(async (connection, transaction) =>
            {
                var ids = (await connection.QueryAsync<long>("""
                    SELECT id FROM shop_order WHERE status = 'pending' AND expires_at <= now()
                    ORDER BY expires_at LIMIT 100 FOR UPDATE SKIP LOCKED
                    """, transaction: transaction)).ToArray();
                if (ids.Length == 0) return 0;

                // Lock the products by id first; the UPDATE alone would lock them in any sequence.
                await connection.ExecuteAsync("""
                    SELECT id FROM shop_product
                    WHERE id IN (SELECT product_id FROM shop_order_line WHERE order_id = ANY(@ids))
                    ORDER BY id FOR UPDATE
                    """, new { ids }, transaction);
                await connection.ExecuteAsync("""
                    UPDATE shop_product p SET stock = p.stock + l.quantity, version = p.version + 1
                    FROM (SELECT product_id, sum(quantity)::int AS quantity FROM shop_order_line
                          WHERE order_id = ANY(@ids) GROUP BY product_id) l
                    WHERE p.id = l.product_id
                    """, new { ids }, transaction);
                await connection.ExecuteAsync(
                    "UPDATE shop_order SET status = 'expired' WHERE id = ANY(@ids)", new { ids }, transaction);
                return ids.Length;
            }, token);

        // The process stopped between claim and result. The simulated providers keep no money, so the
        // payment counts as failed. With a real provider, ask it for the result here first.
        public Task<int> ReleaseStuckPaymentsAsync(TimeSpan olderThan, CancellationToken token) =>
            _database.InTransactionAsync(async (connection, transaction) =>
            {
                var ids = (await connection.QueryAsync<long>("""
                    SELECT id FROM shop_order WHERE status = 'paying' AND payment_started_at <= now() - @olderThan
                    LIMIT 100 FOR UPDATE SKIP LOCKED
                    """, new { olderThan }, transaction)).ToArray();
                if (ids.Length == 0) return 0;
                await connection.ExecuteAsync("""
                    UPDATE shop_payment SET status = 'failed', finished_at = now()
                    WHERE order_id = ANY(@ids) AND status = 'processing'
                    """, new { ids }, transaction);
                return await connection.ExecuteAsync(
                    "UPDATE shop_order SET status = 'pending' WHERE id = ANY(@ids)", new { ids }, transaction);
            }, token);

        private sealed class OrderState
        {
            public string status { get; set; } = "";
            public decimal total { get; set; }
            public bool late { get; set; }
        }
    }

    public sealed record PaymentClaim(long PaymentId, long OrderId, decimal Amount);
}
