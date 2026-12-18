using DameDast.Application.Interfaces.Sessions;
using DameDast.Contracts;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.Filters;

namespace DameDast.Web.Filters;

[AttributeUsage(AttributeTargets.Class | AttributeTargets.Method)]
internal sealed class ProductAccessAttribute(string product) : Attribute, IAsyncAuthorizationFilter
{
    public async Task OnAuthorizationAsync(AuthorizationFilterContext context)
    {
        var services = context.HttpContext.RequestServices;
        var user = services.GetRequiredService<ICurrentUser>();
        if (user.IsAuthenticated &&
            !(await services.GetRequiredService<IApplicationAccess>().EnabledAsync(user.RequireId(), context.HttpContext.RequestAborted)).Contains(product))
            context.Result = new ForbidResult();
    }
}
