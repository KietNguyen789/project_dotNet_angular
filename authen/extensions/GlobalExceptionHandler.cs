using Microsoft.AspNetCore.Diagnostics;

namespace authen.extensions
{
    // Last stop for an unhandled exception: the details go to the log, the client gets a trace id
    // it can quote. Uses the same { message } shape as every other error of this API.
    public sealed class GlobalExceptionHandler : IExceptionHandler
    {
        private readonly ILogger<GlobalExceptionHandler> _logger;
        public GlobalExceptionHandler(ILogger<GlobalExceptionHandler> logger) => _logger = logger;

        public async ValueTask<bool> TryHandleAsync(HttpContext http, Exception ex, CancellationToken token)
        {
            // The browser closed the connection: nobody is left to answer.
            if (ex is OperationCanceledException && http.RequestAborted.IsCancellationRequested) return true;

            _logger.LogError(ex, "Unhandled exception on {Method} {Path}", http.Request.Method, http.Request.Path);
            http.Response.StatusCode = StatusCodes.Status500InternalServerError;
            await http.Response.WriteAsJsonAsync(new
            {
                message = "Something went wrong on the server.",
                traceId = http.TraceIdentifier
            }, token);
            return true;
        }
    }
}
