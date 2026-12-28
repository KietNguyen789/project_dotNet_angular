using authen.Database.Postgres;
using authen.shop.data.DataAccess;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging;

namespace authen.shop.web.Services
{
    // Every 30 seconds: gives back the stock of unpaid orders and reopens interrupted payments.
    // Several instances may run at once, because the queries skip rows another one has locked.
    public sealed class OrderWorker : BackgroundService
    {
        public static readonly TimeSpan StuckAfter = TimeSpan.FromMinutes(2);
        private static readonly TimeSpan Interval = TimeSpan.FromSeconds(30);

        private readonly ShopDatabase _database;
        private readonly shop_order_repo _orders;
        private readonly ILogger<OrderWorker> _logger;

        public OrderWorker(ShopDatabase database, shop_order_repo orders, ILogger<OrderWorker> logger)
        {
            _database = database;
            _orders = orders;
            _logger = logger;
        }

        protected override async Task ExecuteAsync(CancellationToken stoppingToken)
        {
            if (!_database.IsConfigured)
            {
                _logger.LogWarning("ConnectionStrings:Postgres is empty, so the shop is switched off");
                return;
            }

            using var timer = new PeriodicTimer(Interval);
            do
            {
                try
                {
                    var released = await _orders.ReleaseStuckPaymentsAsync(StuckAfter, stoppingToken);
                    var expired = await _orders.ExpireAsync(stoppingToken);
                    if (released + expired > 0)
                        _logger.LogInformation("Orders expired: {Expired}, payments reopened: {Released}", expired, released);
                }
                catch (Exception ex) when (ex is not OperationCanceledException)
                {
                    // One failed round must not stop the worker; the next round tries again.
                    _logger.LogError(ex, "The order worker failed");
                }
            } while (await timer.WaitForNextTickAsync(stoppingToken));
        }
    }
}
