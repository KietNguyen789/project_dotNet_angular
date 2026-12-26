using Microsoft.AspNetCore.Authorization;
using Microsoft.Extensions.Options;
using System.Security.Claims;

namespace authen.common.Security
{
    public sealed record PermissionRequirement(string Permission) : IAuthorizationRequirement;

    // Turns the policy name "perm:<permission>" into a requirement, so no policy has to be
    // registered by hand for each permission.
    public sealed class PermissionPolicyProvider : DefaultAuthorizationPolicyProvider
    {
        public PermissionPolicyProvider(IOptions<AuthorizationOptions> options) : base(options) { }

        public override async Task<AuthorizationPolicy?> GetPolicyAsync(string policyName)
        {
            if (!policyName.StartsWith(HasPermissionAttribute.PolicyPrefix, StringComparison.Ordinal))
                return await base.GetPolicyAsync(policyName);

            return new AuthorizationPolicyBuilder()
                .RequireAuthenticatedUser()
                .AddRequirements(new PermissionRequirement(policyName[HasPermissionAttribute.PolicyPrefix.Length..]))
                .Build();
        }
    }

    // Succeeds only when one of the caller's roles holds the permission. Doing nothing = denied.
    public sealed class PermissionHandler : AuthorizationHandler<PermissionRequirement>
    {
        private readonly IRolePermissionStore _store;
        public PermissionHandler(IRolePermissionStore store) => _store = store;

        protected override async Task HandleRequirementAsync(
            AuthorizationHandlerContext context, PermissionRequirement requirement)
        {
            foreach (var role in context.User.FindAll(ClaimTypes.Role).Select(c => c.Value).Distinct())
            {
                if ((await _store.GetPermissionsAsync(role)).Contains(requirement.Permission))
                {
                    context.Succeed(requirement);
                    return;
                }
            }
        }
    }
}
