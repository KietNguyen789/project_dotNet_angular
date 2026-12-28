using authen.Database.Postgres;
using authen.shop.data.DataAccess;
using authen.shop.web.Services;

namespace authen.extensions
{
    // Composition root of the shop. Everything is stateless or thread-safe, hence singletons.
    public static class ShopExtension
    {
        public static IServiceCollection addShopServices(this IServiceCollection services, IConfiguration configuration)
        {
            services.AddSingleton(_ => new ShopDatabase(configuration.GetConnectionString("Postgres")));
            services.AddSingleton<shop_product_repo>();
            services.AddSingleton<shop_order_repo>();
            services.AddSingleton<IPaymentMethod, CashOnDelivery>();
            services.AddSingleton<IPaymentMethod>(new SimulatedProvider("bank"));
            services.AddSingleton<IPaymentMethod>(new SimulatedProvider("card"));
            services.AddSingleton<PaymentService>();
            services.AddHostedService<OrderWorker>();
            return services;
        }
    }
}
