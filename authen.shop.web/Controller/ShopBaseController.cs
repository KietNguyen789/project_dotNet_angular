using authen.common.BaseClass;
using authen.common.Security;
using authen.Database.Postgres;
using authen.shop.data.Models;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Logging;
using Npgsql;

namespace authen.shop.web.Controller
{
    public abstract class ShopBaseController : BaseAuthenticationController
    {
        protected string CurrentUserId => User.Identity?.Name ?? "";
        protected bool IsAdmin => User.IsInRole(Roles.Admin);

        // Turns the errors of the shop into { message } answers. Done here and not in an exception
        // filter, so the audit log records the status the caller really gets.
        protected async Task<IActionResult> RunAsync(Func<Task<object?>> work)
        {
            try
            {
                return Ok(await work());
            }
            catch (ShopRuleException ex)
            {
                return StatusCode(ex.StatusCode, new { message = ex.Message });
            }
            catch (PostgresException ex) when (ex.SqlState is PostgresErrorCodes.LockNotAvailable
                or PostgresErrorCodes.DeadlockDetected or PostgresErrorCodes.SerializationFailure)
            {
                Log(ex);
                return StatusCode(503, new { message = ShopErrors.Busy });
            }
            catch (Exception ex) when (ex is ShopDatabaseNotConfiguredException or NpgsqlException and not PostgresException)
            {
                Log(ex);
                return StatusCode(503, new { message = ShopErrors.Database });
            }
        }

        private void Log(Exception ex) => HttpContext.RequestServices
            .GetRequiredService<ILoggerFactory>().CreateLogger(GetType()).LogError(ex, "Shop database error");
    }
}
