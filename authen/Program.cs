using authen.common.BaseClass;
using authen.extensions;
using authen.procedure.web.MenuAndRole;
using authen.shop.web.MenuAndRole;
using authen.system.web.MenuAndRole;
using Microsoft.AspNetCore.RateLimiting;
using System.Threading.RateLimiting;
using Microsoft.SemanticKernel;
using Microsoft.SemanticKernel.ChatCompletion;
using Microsoft.SemanticKernel.Connectors.OpenAI;
using Microsoft.AspNetCore.Diagnostics.HealthChecks;
using Serilog;
using Serilog.Context;

var builder = WebApplication.CreateBuilder(args);
builder.Host.UseSerilog((context, logging) => logging
    .MinimumLevel.Information()
    .MinimumLevel.Override("Microsoft.AspNetCore", Serilog.Events.LogEventLevel.Warning)
    .ReadFrom.Configuration(context.Configuration)
    .Enrich.FromLogContext()
    .WriteTo.Console(outputTemplate:
        "[{Timestamp:HH:mm:ss} {Level:u3}] {Message:lj} {TraceId} {UserId}{NewLine}{Exception}"));
var kernelBuilder = Kernel.CreateBuilder();
var ai = builder.Configuration.GetSection("AI");
kernelBuilder.AddOpenAIChatCompletion(
        modelId: ai["ModelId"]!,
        apiKey: ai["ApiKey"]!,
        endpoint: new Uri(ai["Endpoint"]!
));
Kernel kernel = kernelBuilder.Build();


// ── Controller registry ──────────────────────────────────────────────────────
var arrListControllers = SystemListController.list_controller
    .Concat(ProcedureListController.list_controller)
    .Concat(ShopListController.list_controller).ToList();
ListController.list = [.. arrListControllers];
foreach (var controller in arrListControllers)
{
    ListController.list_public.AddRange(controller.list_controller_action_public);
    ListController.list_not_public.AddRange(controller.list_controller_action_publicNonLogin);
}
builder.Services
.AddSingleton(ListController.list_public)
.AddSingleton(kernel)
;

// ── Services ─────────────────────────────────────────────────────────────────
builder.Services.InstallerServiceInAssembly(builder.Configuration);
builder.Services
    .addSystemServices(builder.Configuration)
    .addJWTService(builder.Configuration)
    .addCorsService()
    .addMongoDBService(builder.Configuration)
    .addCacheService(builder.Configuration)
    .addSwaggerServices()
    .addFeatureServices()
    .addShopServices(builder.Configuration)
    ;
// method 2
// builder.Services.AddKernel()
//     .AddOpenAIChatCompletion(
//         modelId: ai["ModelId"]!,
//         apiKey: ai["ApiKey"]!,
//         endpoint: new Uri(ai["Endpoint"]!));


// ── Rate limiting (brute-force protection on auth endpoints) ─────────────────
builder.Services.AddRateLimiter(options =>
{
    options.AddSlidingWindowLimiter("auth", opt =>
    {
        opt.PermitLimit = 10;
        opt.Window = TimeSpan.FromMinutes(1);
        opt.SegmentsPerWindow = 6;
        opt.QueueProcessingOrder = QueueProcessingOrder.OldestFirst;
        opt.QueueLimit = 0;
    });
    options.addFeatureLimits();
    options.RejectionStatusCode = 429;
});

// ── Pipeline ─────────────────────────────────────────────────────────────────
var app = builder.Build();

app.UseExceptionHandler();
app.UseSerilogRequestLogging();

// this will enable Swagger UI
app.UseSwagger();
app.UseSwaggerUI(c =>
{
    c.SwaggerEndpoint("/swagger/v1/swagger.json", "Authentication API v1");
    c.RoutePrefix = "swagger";
    c.DocumentTitle = "Auth API Docs";
});

app.UseCors("AllowReact");
app.UseDefaultFiles();
app.UseStaticFiles();
app.UseAuthentication();
// After authentication: the "ai-user" limit needs to know who is calling.
app.UseRateLimiter();
app.UseAuthorization();
// Every log line written while handling a request carries the trace id and the user id.
app.Use(async (context, next) =>
{
    using (LogContext.PushProperty("TraceId", context.TraceIdentifier))
    using (LogContext.PushProperty("UserId", context.User.Identity?.Name))
        await next();
});

app.MapControllers();
app.MapControllerRoute(
    name: "default",
    pattern: "{controller}.ctr/{action=Index}/{id?}");
app.MapMcp("/mcp").RequireAuthorization(FeatureExtension.AiPolicy);
app.MapHealthChecks("/health/live", new HealthCheckOptions { Predicate = _ => false }).AllowAnonymous();
app.MapHealthChecks("/health/ready", new HealthCheckOptions { Predicate = c => c.Tags.Contains("ready") }).AllowAnonymous();
app.MapFallbackToFile("index.html");

app.Run();
