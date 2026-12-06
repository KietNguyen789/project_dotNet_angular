using authen.common.BaseClass;
using authen.extensions;
using authen.procedure.web.MenuAndRole;
using authen.system.web.MenuAndRole;
using Microsoft.AspNetCore.RateLimiting;
using System.Threading.RateLimiting;
using Microsoft.SemanticKernel;
using Microsoft.SemanticKernel.ChatCompletion;
using Microsoft.SemanticKernel.Connectors.OpenAI;

var builder = WebApplication.CreateBuilder(args);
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
    .Concat(ProcedureListController.list_controller).ToList();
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
    options.RejectionStatusCode = 429;
});

// ── Pipeline ─────────────────────────────────────────────────────────────────
var app = builder.Build();

// this will enable Swagger UI
app.UseSwagger();
app.UseSwaggerUI(c =>
{
    c.SwaggerEndpoint("/swagger/v1/swagger.json", "Authentication API v1");
    c.RoutePrefix = "swagger";
    c.DocumentTitle = "Auth API Docs";
});

app.UseCors("AllowReact");
app.UseRateLimiter();
app.UseDefaultFiles();
app.UseStaticFiles();
app.UseAuthentication();
app.UseAuthorization();

app.MapControllers();
app.MapControllerRoute(
    name: "default",
    pattern: "{controller}.ctr/{action=Index}/{id?}");
app.MapFallbackToFile("index.html");

app.Run();
