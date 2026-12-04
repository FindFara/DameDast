using System.Net;
using DameDast.Web;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Builder;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.HttpOverrides;
using Microsoft.AspNetCore.TestHost;
using Microsoft.AspNetCore.WebUtilities;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Logging.Abstractions;
using Microsoft.Extensions.Options;
using Xunit;

namespace DameDast.Tests;

public sealed class ReverseProxyTests
{
    [Theory]
    [InlineData(false, null, "http")]
    [InlineData(true, null, "https")]
    [InlineData(true, "203.0.113.10", "https")]
    [InlineData(true, "203.0.113.11", "http")]
    public async Task ManagedHostingIsExplicitAndKnownProxyTakesPrecedence(bool trustAll, string? knownProxy, string expectedScheme)
    {
        var config = Configuration(trustAll, knownProxy);
        var services = new ServiceCollection().AddPresentation(config);
        await using var provider = services.BuildServiceProvider();
        var options = provider.GetRequiredService<IOptions<ForwardedHeadersOptions>>();
        var context = new DefaultHttpContext();
        context.Request.Scheme = "http";
        context.Connection.RemoteIpAddress = IPAddress.Parse("203.0.113.10");
        context.Request.Headers["X-Forwarded-Proto"] = "http, https";
        context.Request.Headers["X-Forwarded-For"] = "198.51.100.1, 198.51.100.2";
        var middleware = new ForwardedHeadersMiddleware(_ => Task.CompletedTask, NullLoggerFactory.Instance, options);

        await middleware.Invoke(context);

        Assert.Equal(expectedScheme, context.Request.Scheme);
        Assert.Equal(expectedScheme == "https" ? "198.51.100.2" : "203.0.113.10", context.Connection.RemoteIpAddress!.ToString());
        Assert.Equal(expectedScheme == "https" ? "http" : "http, https", context.Request.Headers["X-Forwarded-Proto"].ToString());
    }

    [Fact]
    public async Task ChabokanHttpBackendProducesHttpsGoogleCallbackAndSecureCorrelationCookie()
    {
        var builder = WebApplication.CreateBuilder();
        builder.Configuration["AllowedHosts"] = "damedast.example";
        builder.WebHost.UseTestServer();
        builder.Services.AddPresentation(Configuration(true));
        await using var app = builder.Build();
        app.Use((context, next) =>
        {
            context.Connection.RemoteIpAddress = IPAddress.Parse("203.0.113.10");
            return next(context);
        });
        app.UseForwardedHeaders();
        app.UseHttpsRedirection();
        app.UseAuthentication();
        app.Run(context => context.ChallengeAsync("Google"));
        await app.StartAsync();
        using var client = app.GetTestClient();
        client.BaseAddress = new Uri("http://damedast.example");
        client.DefaultRequestHeaders.Add("X-Forwarded-Proto", "https");
        client.DefaultRequestHeaders.Add("X-Forwarded-For", "198.51.100.2");

        using var response = await client.GetAsync("/auth/google");

        Assert.Equal(HttpStatusCode.Redirect, response.StatusCode);
        Assert.Equal("accounts.google.com", response.Headers.Location!.Host);
        Assert.Equal("https://damedast.example/signin-google", QueryHelpers.ParseQuery(response.Headers.Location.Query)["redirect_uri"].ToString());
        Assert.Contains(response.Headers.GetValues("Set-Cookie"), cookie => cookie.Contains(".AspNetCore.Correlation.") && cookie.Contains("secure", StringComparison.OrdinalIgnoreCase));
    }

    private static IConfiguration Configuration(bool trustAll, string? knownProxy = null) =>
        new ConfigurationBuilder().AddInMemoryCollection(new Dictionary<string, string?>
        {
            ["ReverseProxy:TrustAllProxies"] = trustAll.ToString(),
            ["ReverseProxy:KnownProxy"] = knownProxy,
            ["Authentication:Google:ClientId"] = "test-client",
            ["Authentication:Google:ClientSecret"] = "test-only-secret"
        }).Build();
}
