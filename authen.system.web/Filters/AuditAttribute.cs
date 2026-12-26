using authen.Database.Mongodb.Collection;
using authen.Database.System;
using authen.system.data.DataAccess;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.Filters;
using Microsoft.AspNetCore.Mvc.Infrastructure;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Logging;

namespace authen.system.web.Filters
{
    // [Audit("user.delete")] records who called the action and how it ended (Decorator over the action).
    // A failure to write the log is reported to the application log and never breaks the request.
    [AttributeUsage(AttributeTargets.Method)]
    public sealed class AuditAttribute : Attribute, IAsyncActionFilter
    {
        private readonly string _action;
        public AuditAttribute(string action) => _action = action;

        public async Task OnActionExecutionAsync(ActionExecutingContext context, ActionExecutionDelegate next)
        {
            var http = context.HttpContext;
            var executed = await next();
            var status = executed.Exception != null && !executed.ExceptionHandled
                ? 500
                : (executed.Result as IStatusCodeActionResult)?.StatusCode ?? 200;
            try
            {
                await new sys_audit_repo(http.RequestServices.GetRequiredService<MongoDBContext>()).AddAsync(new AuditLog
                {
                    userId = http.User.Identity?.Name ?? "",
                    userEmail = http.User.FindFirst("email")?.Value ?? "",
                    action = _action,
                    targetId = context.ActionArguments.TryGetValue("id", out var id) ? id?.ToString() ?? "" : "",
                    statusCode = status,
                    ip = http.Connection.RemoteIpAddress?.ToString() ?? "",
                    traceId = http.TraceIdentifier
                });
            }
            catch (Exception ex)
            {
                http.RequestServices.GetRequiredService<ILogger<AuditAttribute>>()
                    .LogError(ex, "Could not write the audit log for {AuditAction}", _action);
            }
        }
    }
}
