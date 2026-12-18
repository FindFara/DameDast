using Microsoft.AspNetCore.Authentication.Cookies;
using Microsoft.AspNetCore.DataProtection;
using Microsoft.AspNetCore.HttpOverrides;
using Microsoft.AspNetCore.Mvc;
using DameDast.Application.Interfaces.Sessions;
using DameDast.Web.Configuration;
using DameDast.Web.Filters;
using DameDast.Web.Identity;

namespace DameDast.Web;

public static class DependencyInjection
{
    public static IServiceCollection AddPresentation(this IServiceCollection services, IConfiguration configuration)
    {
        services.AddHttpContextAccessor();
        services.AddScoped<ICurrentUser, CurrentUser>();
        services.AddScoped<CsrfValidationFilter>();
        services.AddControllersWithViews(options => options.Filters.AddService<CsrfValidationFilter>()).AddApplicationPart(typeof(DameDast.Modules.Workspace.Endpoints.PlatformController).Assembly).AddApplicationPart(typeof(DameDast.Modules.SarOSamoon.Features.RoozBeRooz.RoutinesController).Assembly).ConfigureApiBehaviorOptions(options => options.InvalidModelStateResponseFactory = _ => new BadRequestObjectResult(new { error = "Invalid request. Check the submitted fields." }));
        services.AddDataProtection().PersistKeysToFileSystem(new DirectoryInfo(Path.Combine(configuration["Storage:DataDirectory"] ?? "data", "keys"))).SetApplicationName("DameDast");
        services.AddAntiforgery(options =>
        {
            options.HeaderName = "X-CSRF-TOKEN";
            options.Cookie.SecurePolicy = CookieSecurePolicy.SameAsRequest;
        });
        services.Configure<ForwardedHeadersOptions>(options =>
        {
            options.ForwardedHeaders = ForwardedHeaders.XForwardedFor | ForwardedHeaders.XForwardedProto;
            options.ForwardLimit = 1;
            if (System.Net.IPAddress.TryParse(configuration["ReverseProxy:KnownProxy"], out var proxy))
                options.KnownProxies.Add(proxy);
            else if (configuration.GetValue<bool>("ReverseProxy:TrustAllProxies"))
            {
                // Chabokan terminates TLS at its edge, as in the Chamedoon deployment.
                // Enable only when the application is reachable exclusively through that edge.
                options.KnownIPNetworks.Clear();
                options.KnownProxies.Clear();
            }
        });
        AddAuthentication(services, configuration);
        services.AddAuthorization();
        services.AddSingleton<AccountPasswordHasher>();
        services.AddRateLimiter(options =>
        {
            options.RejectionStatusCode = StatusCodes.Status429TooManyRequests;
            options.AddPolicy("password-login", context => System.Threading.RateLimiting.RateLimitPartition.GetFixedWindowLimiter(
                context.Connection.RemoteIpAddress?.ToString() ?? "unknown",
                _ => new System.Threading.RateLimiting.FixedWindowRateLimiterOptions
                { PermitLimit = 8, Window = TimeSpan.FromMinutes(1), QueueLimit = 0 }));
            options.AddPolicy("market-requests", context => System.Threading.RateLimiting.RateLimitPartition.GetFixedWindowLimiter(
                context.User.FindFirst(System.Security.Claims.ClaimTypes.NameIdentifier)?.Value ?? context.Connection.RemoteIpAddress?.ToString() ?? "unknown",
                _ => new System.Threading.RateLimiting.FixedWindowRateLimiterOptions
                { PermitLimit = 10, Window = TimeSpan.FromHours(1), QueueLimit = 0 }));
            options.AddPolicy("page-views", context => System.Threading.RateLimiting.RateLimitPartition.GetFixedWindowLimiter(
                context.Connection.RemoteIpAddress?.ToString() ?? "unknown", _ => new System.Threading.RateLimiting.FixedWindowRateLimiterOptions
                { PermitLimit = 120, Window = TimeSpan.FromMinutes(1), QueueLimit = 0 }));
        });
        return services;
    }

    private static void AddAuthentication(IServiceCollection services, IConfiguration configuration)
    {
        services.AddAuthentication(CookieAuthenticationDefaults.AuthenticationScheme).AddCookie(options =>
        {
            options.Cookie.Name = "DameDast.Session";
            options.Cookie.HttpOnly = true;
            options.Cookie.SameSite = SameSiteMode.Lax;
            options.Cookie.SecurePolicy = CookieSecurePolicy.SameAsRequest;
            options.ExpireTimeSpan = TimeSpan.FromDays(14);
            options.SlidingExpiration = true;
            options.Events.OnRedirectToLogin = context => SetStatusCode(context.Response, StatusCodes.Status401Unauthorized);
            options.Events.OnRedirectToAccessDenied = context => SetStatusCode(context.Response, StatusCodes.Status403Forbidden);
        });
        services.AddGoogleSignIn(configuration);
    }

    private static Task SetStatusCode(HttpResponse response, int statusCode)
    {
        response.StatusCode = statusCode;
        return Task.CompletedTask;
    }
}
