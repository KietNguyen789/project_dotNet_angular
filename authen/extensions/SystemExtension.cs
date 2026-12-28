using authen.procedure.web.Controller;
using authen.shop.web.Controller;
using authen.system.web.Controller;

namespace authen.extensions
{
    public static class SystemExtension
    {
        public static IServiceCollection addSystemServices(this IServiceCollection services, IConfiguration configuration)
        {
            services.AddSingleton<IHttpContextAccessor, HttpContextAccessor>();
            services.AddAuthorization();
            services.AddControllers()
                .AddApplicationPart(typeof(sys_userController).Assembly)
                .AddApplicationPart(typeof(p_procedureController).Assembly)
                .AddApplicationPart(typeof(shop_productController).Assembly)
                .AddNewtonsoftJson();
            return services;
        }
    }
}
