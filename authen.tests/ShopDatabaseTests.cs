using authen.Database.Postgres;
using authen.shop.data.DataAccess;
using authen.shop.data.Models;
using authen.shop.web.Services;
using Dapper;
using Microsoft.Extensions.Logging.Abstractions;
using Xunit;

namespace authen.tests
{
    // Real PostgreSQL: locks, deadlocks and unique indexes cannot be shown with a fake.
    public class ShopDatabaseTests : IAsyncLifetime
    {
        private static readonly CancellationToken None = CancellationToken.None;
        private ShopDatabase _database = null!;
        private shop_product_repo _products = null!;
        private shop_order_repo _orders = null!;

        public async Task InitializeAsync()
        {
            _database = new ShopDatabase(PostgresFactAttribute.ConnectionString + ";Maximum Pool Size=50");
            _products = new shop_product_repo(_database);
            _orders = new shop_order_repo(_database);
            await Sql(await File.ReadAllTextAsync("shop_schema.sql"));
            await Sql("TRUNCATE shop_product, shop_order, shop_order_line, shop_payment RESTART IDENTITY");
        }

        public async Task DisposeAsync() => await _database.DisposeAsync();

        private async Task Sql(string sql)
        {
            await using var connection = await _database.OpenAsync(None);
            await connection.ExecuteAsync(sql);
        }

        private async Task<T> Value<T>(string sql)
        {
            await using var connection = await _database.OpenAsync(None);
            return (await connection.ExecuteScalarAsync<T>(sql))!;
        }

        private async Task AddProducts(int count, int stock, string seller = "seller") =>
            await _products.InsertManyAsync(seller, Enumerable.Range(1, count).Select(i => new ProductImportRow
            {
                strName = $"Product {i}", dblPrice = 1000 * i, strPoster = "Shop", intStock = stock
            }).ToList(), None);

        private Task<long> Buy(string customer, Guid key, params (long id, int quantity)[] lines) =>
            _orders.CreateAsync(customer, key, OrderRules.Normalize(
                lines.Select(l => new OrderLineRequest { intProductId = l.id, intQuantity = l.quantity })), None);

        private PaymentService Payments(params IPaymentMethod[] methods) =>
            new(_orders, methods, NullLogger<PaymentService>.Instance);

        private static OrderPayRequest Pay(string method, bool fail = false) =>
            new() { strMethod = method, bolSimulateFailure = fail };

        [PostgresFact]
        public async Task Fifty_customers_cannot_buy_more_than_the_ten_in_stock()
        {
            await AddProducts(1, stock: 10);
            var results = await Task.WhenAll(Enumerable.Range(0, 50).Select(async i =>
            {
                try { await Buy($"c{i}", Guid.NewGuid(), (1, 1)); return "sold"; }
                catch (ShopRuleException ex) { return ex.Message; }
            }));
            Assert.Equal(10, results.Count(r => r == "sold"));
            Assert.Equal(40, results.Count(r => r == ShopErrors.Stock));
            Assert.Equal(0, await Value<int>("SELECT stock FROM shop_product"));
        }

        [PostgresFact]
        public async Task The_same_click_sent_ten_times_gives_one_order()
        {
            await AddProducts(1, stock: 10);
            var key = Guid.NewGuid();
            var ids = await Task.WhenAll(Enumerable.Range(0, 10).Select(_ => Buy("c", key, (1, 2))));
            Assert.Single(ids.Distinct());
            Assert.Equal(8, await Value<int>("SELECT stock FROM shop_product"));
        }

        [PostgresFact]
        public async Task Orders_with_the_same_products_in_opposite_order_never_deadlock()
        {
            await AddProducts(2, stock: 1000);
            // Attempts are counted by the database, so a hidden retry would be noticed too.
            await Sql("SELECT pg_stat_force_next_flush()");
            var before = await Value<long>("SELECT deadlocks FROM pg_stat_database WHERE datname = 'shop_test'");
            await Task.WhenAll(Enumerable.Range(0, 100).Select(i => i % 2 == 0
                ? Buy($"c{i}", Guid.NewGuid(), (1, 1), (2, 1))
                : Buy($"c{i}", Guid.NewGuid(), (2, 1), (1, 1))));
            Assert.Equal(1800, await Value<int>("SELECT sum(stock)::int FROM shop_product"));
            Assert.Equal(before, await Value<long>("SELECT deadlocks FROM pg_stat_database WHERE datname = 'shop_test'"));
        }

        [PostgresFact]
        public async Task A_deadlock_is_detected_and_the_loser_runs_again()
        {
            await AddProducts(2, stock: 100);
            var attempts = 0;
            using var bothHoldOneLock = new Barrier(2);
            // Wrong on purpose: the two transactions lock the rows in opposite order.
            Task<int> LockBoth(int first, int second)
            {
                var isFirstTry = true;
                return _database.InTransactionAsync(async (connection, transaction) =>
                {
                    Interlocked.Increment(ref attempts);
                    await connection.ExecuteAsync($"UPDATE shop_product SET stock = stock - 1 WHERE id = {first}", transaction: transaction);
                    if (isFirstTry)
                    {
                        isFirstTry = false;
                        await Task.Run(() => bothHoldOneLock.SignalAndWait(TimeSpan.FromSeconds(5)));
                    }
                    return await connection.ExecuteAsync($"UPDATE shop_product SET stock = stock - 1 WHERE id = {second}", transaction: transaction);
                }, None);
            }
            await Task.WhenAll(LockBoth(1, 2), LockBoth(2, 1));
            Assert.Equal(3, attempts);
            // Both changes are there exactly once, although one of them ran twice.
            Assert.Equal(196, await Value<int>("SELECT sum(stock)::int FROM shop_product"));
        }

        [PostgresFact]
        public async Task An_order_with_one_missing_product_changes_nothing()
        {
            await AddProducts(2, stock: 5);
            await Sql("UPDATE shop_product SET stock = 0 WHERE id = 2");
            await Assert.ThrowsAsync<ShopRuleException>(() => Buy("c", Guid.NewGuid(), (1, 1), (2, 1)));
            await Assert.ThrowsAsync<ShopRuleException>(() => Buy("c", Guid.NewGuid(), (1, 1), (99, 1)));
            Assert.Equal(5, await Value<int>("SELECT stock FROM shop_product WHERE id = 1"));
            Assert.Equal(0, await Value<int>("SELECT count(*)::int FROM shop_order"));
        }

        private sealed class CountingMethod : IPaymentMethod
        {
            public int Calls;
            public string Code => "count";
            public string FinalStatus => OrderStatus.Paid;
            public async Task<PaymentResult> ChargeAsync(long orderId, decimal amount, bool simulateFailure, CancellationToken token)
            {
                Interlocked.Increment(ref Calls);
                await Task.Delay(200, token);
                return new PaymentResult(true, "ref");
            }
        }

        [PostgresFact]
        public async Task Paying_ten_times_at_once_charges_once()
        {
            await AddProducts(1, stock: 5);
            var orderId = await Buy("c", Guid.NewGuid(), (1, 1));
            var method = new CountingMethod();
            var payments = Payments(method);
            await Task.WhenAll(Enumerable.Range(0, 10).Select(async _ =>
            {
                try { await payments.PayAsync("c", orderId, Pay("count"), None); }
                catch (ShopRuleException ex) { Assert.Equal(ShopErrors.Paying, ex.Message); }
            }));
            await payments.PayAsync("c", orderId, Pay("count"), None); // paid already: accepted, not charged
            Assert.Equal(1, method.Calls);
            Assert.Equal(OrderStatus.Paid, (await _orders.GetAsync("c", orderId, None)).strStatus);
        }

        [PostgresFact]
        public async Task A_declined_payment_can_be_tried_again_and_cash_is_confirmed()
        {
            await AddProducts(1, stock: 5);
            var orderId = await Buy("c", Guid.NewGuid(), (1, 1));
            var payments = Payments(new SimulatedProvider("card"), new CashOnDelivery());
            var declined = await Assert.ThrowsAsync<ShopRuleException>(() => payments.PayAsync("c", orderId, Pay("card", fail: true), None));
            Assert.Equal(402, declined.StatusCode);
            Assert.Equal(OrderStatus.Pending, (await _orders.GetAsync("c", orderId, None)).strStatus);
            await payments.PayAsync("c", orderId, Pay("cod"), None);
            Assert.Equal(OrderStatus.Confirmed, (await _orders.GetAsync("c", orderId, None)).strStatus);
            Assert.Equal(1, await Value<int>("SELECT count(*)::int FROM shop_payment WHERE status = 'succeeded'"));
        }

        [PostgresFact]
        public async Task An_order_belongs_to_its_customer()
        {
            await AddProducts(1, stock: 5);
            var orderId = await Buy("c", Guid.NewGuid(), (1, 1));
            Assert.Equal(404, (await Assert.ThrowsAsync<ShopRuleException>(() => _orders.GetAsync("other", orderId, None))).StatusCode);
            Assert.Equal(404, (await Assert.ThrowsAsync<ShopRuleException>(
                () => Payments(new CashOnDelivery()).PayAsync("other", orderId, Pay("cod"), None))).StatusCode);
        }

        [PostgresFact]
        public async Task Unpaid_orders_return_their_stock_exactly_once()
        {
            await AddProducts(3, stock: 20);
            for (var i = 0; i < 20; i++) await Buy($"c{i}", Guid.NewGuid(), (1 + i % 3, 1), (1 + (i + 1) % 3, 1));
            var paying = await Buy("p", Guid.NewGuid(), (1, 1));
            await _orders.ClaimPaymentAsync("p", paying, "card", None);
            await Sql("UPDATE shop_order SET expires_at = now() - interval '1 minute'");

            // Four instances of the worker at the same moment.
            var expired = await Task.WhenAll(Enumerable.Range(0, 4).Select(_ => _orders.ExpireAsync(None)));
            Assert.Equal(20, expired.Sum());
            // Everything is back except the piece whose payment is still running.
            Assert.Equal(59, await Value<int>("SELECT sum(stock)::int FROM shop_product"));

            Assert.Equal(0, await _orders.ReleaseStuckPaymentsAsync(TimeSpan.FromMinutes(2), None));
            Assert.Equal(1, await _orders.ReleaseStuckPaymentsAsync(TimeSpan.Zero, None));
            Assert.Equal(1, await _orders.ExpireAsync(None));
            Assert.Equal(60, await Value<int>("SELECT sum(stock)::int FROM shop_product"));
        }

        [PostgresFact]
        public async Task An_old_form_cannot_overwrite_a_sale()
        {
            await AddProducts(1, stock: 10);
            var form = (await _products.GetActiveAsync(1, None))!;
            await Buy("c", Guid.NewGuid(), (1, 3));
            ProductSaveRequest Save(int version) => new()
            {
                intId = 1, strName = "New", strDescription = "", dblPrice = 5, strImageUrl = "", strPoster = "S",
                intStock = 10, intVersion = version
            };
            Assert.Equal(ShopErrors.Changed, (await Assert.ThrowsAsync<ShopRuleException>(
                () => _products.UpdateAsync("seller", Save(form.intVersion), None))).Message);
            Assert.Equal(7, await Value<int>("SELECT stock FROM shop_product"));
            Assert.Equal(404, (await Assert.ThrowsAsync<ShopRuleException>(
                () => _products.UpdateAsync("other-seller", Save(form.intVersion + 1), None))).StatusCode);
            await _products.UpdateAsync("seller", Save(form.intVersion + 1), None);
            Assert.Equal("New", (await _products.GetActiveAsync(1, None))!.strName);
        }

        [PostgresFact]
        public async Task Pages_show_every_product_once_and_search_treats_percent_as_text()
        {
            await AddProducts(30, stock: 1);
            var seen = new List<long>();
            long? next = null;
            do
            {
                var page = await _products.GetPageAsync(null, next, None);
                seen.AddRange(page.arrRows.Select(p => p.intId));
                next = page.intNextId;
            } while (next != null);
            Assert.Equal(30, seen.Count);
            Assert.Equal(seen.Distinct().OrderByDescending(i => i), seen);
            Assert.Empty((await _products.GetPageAsync("%", null, None)).arrRows);
            Assert.Equal("Product 30", Assert.Single((await _products.GetPageAsync("DUCT 30", null, None)).arrRows).strName);
        }

        [PostgresFact]
        public async Task Importing_the_same_file_twice_at_once_creates_no_duplicates()
        {
            await Task.WhenAll(Enumerable.Range(0, 5).Select(_ => AddProducts(100, stock: 1)));
            Assert.Equal(100, await Value<int>("SELECT count(*)::int FROM shop_product"));
            await AddProducts(1, stock: 1, seller: "another");
            Assert.Equal(1, (await _products.GetForSellerAsync("another", null, 1, 10, None)).total);
            Assert.Equal(101, (await _products.GetForSellerAsync(null, null, 1, 10, None)).total);
        }
    }
}
