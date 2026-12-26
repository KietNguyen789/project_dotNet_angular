using Microsoft.AspNetCore.Authorization;

namespace authen.common.Security
{
    // Every permission is a constant, so a typo is a compile error instead of a silent "denied".
    public static class Permissions
    {
        public const string ReportView = "report.view";
        public const string UserExport = "user.export";
        public const string UserImport = "user.import";
        public const string AuditView = "audit.view";
        public const string PermissionManage = "permission.manage";
        public const string AiUse = "ai.use";

        public static readonly IReadOnlyList<string> All = new[]
        {
            ReportView, UserExport, UserImport, AuditView, PermissionManage, AiUse
        };
    }

    public static class Roles
    {
        public const string Admin = "Admin";
        public const string User = "User";
        public static readonly IReadOnlyList<string> All = new[] { Admin, User };

        // Used until an administrator saves another choice for the role.
        public static IReadOnlySet<string> DefaultPermissions(string role) => role switch
        {
            Admin => Permissions.All.ToHashSet(),
            User => new HashSet<string> { Permissions.ReportView, Permissions.AiUse },
            _ => new HashSet<string>()
        };
    }

    // [HasPermission(Permissions.UserExport)] on an action. The policy itself is built on demand
    // by PermissionPolicyProvider in the host project.
    public sealed class HasPermissionAttribute : AuthorizeAttribute
    {
        public const string PolicyPrefix = "perm:";
        public HasPermissionAttribute(string permission) : base(PolicyPrefix + permission) { }
    }

    // Where the permissions of a role come from (database + cache in production, a fake in tests).
    public interface IRolePermissionStore
    {
        Task<IReadOnlySet<string>> GetPermissionsAsync(string role);
    }
}
