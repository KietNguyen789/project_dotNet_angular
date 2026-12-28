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
        public const string UserView = "user.view";
        public const string ProductView = "product.view";
        public const string ProductManage = "product.manage";
        public const string OrderCreate = "order.create";

        public static readonly IReadOnlyList<string> All = new[]
        {
            ReportView, UserView, UserExport, UserImport, AuditView, PermissionManage, AiUse,
            ProductView, ProductManage, OrderCreate
        };
    }

    public static class Roles
    {
        public const string Admin = "Admin";
        public const string User = "User";
        public const string Shopkeeper = "Shopkeeper";
        public const string Customer = "Customer";
        // Built in. An administrator can add more; those are stored with their permissions.
        public static readonly IReadOnlyList<string> All = new[] { Admin, Shopkeeper, Customer, User };

        // Used until an administrator saves another choice for the role.
        public static IReadOnlySet<string> DefaultPermissions(string role) => role switch
        {
            Admin => Permissions.All.ToHashSet(),
            User => new HashSet<string> { Permissions.ReportView, Permissions.AiUse, Permissions.UserView },
            Shopkeeper => new HashSet<string> { Permissions.ProductView, Permissions.ProductManage },
            Customer => new HashSet<string> { Permissions.ProductView, Permissions.OrderCreate },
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
