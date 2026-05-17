using authen.common.Services;
using authen.common.Helpers;
using StackExchange.Redis;

namespace authen.extensions
{
    public static class CacheExtension
    {
        public static IServiceCollection addCacheService(this IServiceCollection services, IConfiguration configuration)
        {
            var redisConfig = configuration.GetSection("RedisConfiguration").Get<RedisConfiguration>()
                ?? new RedisConfiguration();
            services.AddSingleton(redisConfig);

            if (redisConfig.Enable)
            {
                // Dùng factory (lambda) để tránh crash khi Redis chưa sẵn sàng lúc startup
                services.AddSingleton<IConnectionMultiplexer>(_ =>
                {
                    var opts = ConfigurationOptions.Parse(redisConfig.ConnectionString);
                    opts.AbortOnConnectFail = false;
                    return ConnectionMultiplexer.Connect(opts);
                });

                services.AddStackExchangeRedisCache(options =>
                {
                    options.Configuration = redisConfig.ConnectionString;
                    options.InstanceName = "MyCache";
                });
            }
            else
            {
                services.AddDistributedMemoryCache();
                services.AddSingleton<IConnectionMultiplexer>(_ =>
                    ConnectionMultiplexer.Connect("localhost:6379,abortConnect=false"));
            }

            services.AddScoped<ICacheResponseService, CacheResponseService>();
            return services;
        }
    }
}
