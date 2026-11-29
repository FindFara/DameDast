using System.Net;
using DameDast.Application.Interfaces.Administration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.DependencyInjection.Extensions;
using Xunit;

namespace DameDast.Tests;

public sealed class IntroductionTests
{
    [Fact]
    public async Task PublicIntroductionAndAliasRenderOutsideAppShellAndSurviveAnalyticsFailure()
    {
        var recorder = new UnavailableRecorder();
        await using var app = new FinanceTests.TestApp(services =>
        {
            services.RemoveAll<IPageViewRecorder>();
            services.AddSingleton<IPageViewRecorder>(recorder);
        });
        using var client = app.CreateClient(new() { AllowAutoRedirect = false });
        foreach (var route in new[] { "/intro", "/about", "/intro/" })
        {
            var response = await client.GetAsync(route);
            Assert.Equal(HttpStatusCode.OK, response.StatusCode);
            Assert.Equal("text/html", response.Content.Headers.ContentType?.MediaType);
            var html = await response.Content.ReadAsStringAsync();
            Assert.Contains("<html lang=\"fa\" dir=\"rtl\">", html);
            Assert.Contains("روزت و پولت،", html);
            Assert.Contains("/intro/introduction.js?v=", html);
            Assert.Contains("/intro/introduction.css?v=", html);
            Assert.Contains("/?lang=fa#workbench", html);
            Assert.Contains("id=\"demo-assets\"", html);
            Assert.DoesNotContain("id=\"app-sidebar\"", html);
            Assert.DoesNotContain("asp-append-version", html);
            Assert.DoesNotContain("/downloads/", html);
            Assert.Contains("script-src 'self'", response.Headers.GetValues("Content-Security-Policy").Single());
        }
        Assert.Equal(new[] { "introduction", "introduction", "introduction" }, recorder.Pages);
        var appHtml = await (await client.GetAsync("/")).Content.ReadAsStringAsync();
        Assert.Contains("id=\"app-sidebar\"", appHtml);
        foreach (var path in new[] { "/intro/introduction.css", "/intro/introduction.js", "/intro/theme-init.js" })
            Assert.Equal(HttpStatusCode.OK, (await client.GetAsync(path)).StatusCode);
    }

    private sealed class UnavailableRecorder : IPageViewRecorder
    {
        public List<string> Pages { get; } = [];
        public void Record(string page) { Pages.Add(page); throw new InvalidOperationException("Unavailable"); }
    }
}
