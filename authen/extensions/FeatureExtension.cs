using authen.common.Jobs;
using authen.common.Security;
using authen.procedure.web.Services;
using authen.system.data.DataAccess;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.RateLimiting;
using Microsoft.SemanticKernel;
using System.Threading.RateLimiting;

namespace authen.extensions
{
    // Composition root of the permission, job and assistant features.
    public static class FeatureExtension
    {
        public const string AiPolicy = HasPermissionAttribute.PolicyPrefix + Permissions.AiUse;

        public static IServiceCollection addFeatureServices(this IServiceCollection services)
        {
            // Permissions
            services.AddScoped<IRolePermissionStore, sys_permission_repo>();
            services.AddScoped<IAuthorizationHandler, PermissionHandler>();
            services.AddSingleton<IAuthorizationPolicyProvider, PermissionPolicyProvider>();

            // Background jobs
            services.AddSingleton<InMemoryJobQueue>();
            services.AddSingleton<IJobQueue>(s => s.GetRequiredService<InMemoryJobQueue>());
            services.AddHostedService<JobWorker>();

            // Assistant + MCP server
            services.AddSingleton(s => new ChatService(
                new LlmResponder(s.GetRequiredService<Kernel>()),
                new RuleResponder(),
                s.GetRequiredService<ILogger<ChatService>>()));
            // Its own ChatService: another prompt, and more time because the prompt is much longer.
            services.AddSingleton(s => new DocumentQaService(
                new ChatService(
                    new LlmResponder(s.GetRequiredService<Kernel>(), DocumentPrompt.BuildHistory, maxTokens: 800),
                    new PassageResponder(),
                    s.GetRequiredService<ILogger<ChatService>>(),
                    firstAnswerTimeout: TimeSpan.FromSeconds(60)),
                s.GetRequiredService<ILogger<DocumentQaService>>()));
            // Stateless: every call carries its own token, so no session has to be kept on this server.
            services.AddMcpServer().WithHttpTransport(o => o.Stateless = true).WithTools<DocumentTools>();

            // Errors and health
            services.AddExceptionHandler<GlobalExceptionHandler>();
            services.AddProblemDetails();
            services.AddHealthChecks()
                .AddCheck<MongoHealthCheck>("mongodb", tags: new[] { "ready" });
            return services;
        }

        // Each caller has its own window, so one caller cannot use up the limit of the others.
        public static void addFeatureLimits(this RateLimiterOptions options)
        {
            options.AddPolicy("auth-ip", http => Window(
                "ip:" + (http.Connection.RemoteIpAddress?.ToString() ?? "unknown"), 20));
            options.AddPolicy("ai-user", http => Window(
                "user:" + (http.User.Identity?.Name ?? "anonymous"), 15));
        }

        private static RateLimitPartition<string> Window(string key, int permits) =>
            RateLimitPartition.GetSlidingWindowLimiter(key, _ => new SlidingWindowRateLimiterOptions
            {
                PermitLimit = permits,
                Window = TimeSpan.FromMinutes(1),
                SegmentsPerWindow = 6,
                QueueLimit = 0
            });
    }
}
