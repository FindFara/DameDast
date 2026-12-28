using System;
using System.Collections.Generic;
using System.Net.Http;
using System.Threading;
using System.Threading.Tasks;
using System.Net;
using System.Text;
using DameDast.Web.Controllers;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Extensions.Caching.Memory;
using Xunit;

namespace DameDast.Tests;

public sealed class NetworkControllerTests
{
    [Fact]
    public async Task Looks_up_the_connection_address_and_caches_matching_results()
    {
        using var cache = new MemoryCache(new MemoryCacheOptions());
        var calls = new List<Uri>();
        var factory = new StubFactory(request =>
        {
            calls.Add(request.RequestUri!);
            return Json("""{"status":"success","query":"203.0.113.8","countryCode":"IR","country":"Iran","isp":"Fallback ISP","city":"Tehran"}""");
        });
        var controller = Controller(factory, cache, "203.0.113.8");
        controller.HttpContext.Request.Headers["X-Forwarded-For"] = "198.51.100.10";
        var first = Assert.IsType<OkObjectResult>(await controller.Identity(null, CancellationToken.None));
        var identity = Assert.IsType<IpMypNetworkIdentity>(first.Value);
        Assert.Equal("203.0.113.8", identity.Query);
        Assert.Equal("IR", identity.CountryCode);
        Assert.Equal("Fallback ISP", identity.Organization);
        Assert.Equal("https://api.ipmyp.ir/json/203.0.113.8", Assert.Single(calls).AbsoluteUri);
        Assert.IsType<OkObjectResult>(await controller.Identity(null, CancellationToken.None));
        Assert.Single(calls);
    }

    [Theory]
    [InlineData("127.0.0.1")]
    [InlineData("::1")]
    [InlineData("192.168.1.1")]
    [InlineData("10.0.0.1")]
    [InlineData("fd00::1")]
    public async Task Private_connections_do_not_fall_back_to_the_servers_public_address(string address)
    {
        using var cache = new MemoryCache(new MemoryCacheOptions());
        var controller = Controller(new StubFactory(_ => throw new InvalidOperationException("Must not contact IPMYP")), cache, address);
        var result = Assert.IsType<ObjectResult>(await controller.Identity(null, CancellationToken.None));
        Assert.Equal(StatusCodes.Status503ServiceUnavailable, result.StatusCode);
    }

    [Fact]
    public async Task Local_clients_can_supply_their_browser_observed_public_address()
    {
        using var cache = new MemoryCache(new MemoryCacheOptions());
        var controller = Controller(new StubFactory(_ => Json("""{"status":"success","query":"203.0.113.9","countryCode":"DE","country":"Germany","org":"Example"}""")), cache, "127.0.0.1");
        Assert.IsType<OkObjectResult>(await controller.Identity("203.0.113.9", CancellationToken.None));
        Assert.IsType<BadRequestObjectResult>(await controller.Identity("https://example.com", CancellationToken.None));
        Assert.IsType<BadRequestObjectResult>(await controller.Identity("192.168.1.1", CancellationToken.None));
    }

    [Fact]
    public async Task Mismatched_upstream_addresses_are_not_shown_as_the_clients_address()
    {
        using var cache = new MemoryCache(new MemoryCacheOptions());
        var controller = Controller(new StubFactory(_ => Json("""{"status":"success","query":"198.51.100.10"}""")), cache, "203.0.113.8");
        var result = Assert.IsType<ObjectResult>(await controller.Identity(null, CancellationToken.None));
        Assert.Equal(StatusCodes.Status503ServiceUnavailable, result.StatusCode);
    }

    [Fact]
    public async Task Upstream_rate_limits_back_off_for_subsequent_lookups()
    {
        using var cache = new MemoryCache(new MemoryCacheOptions());
        var calls = 0;
        var controller = Controller(new StubFactory(_ => { calls++; return new HttpResponseMessage(HttpStatusCode.TooManyRequests); }), cache, "203.0.113.8");
        Assert.Equal(StatusCodes.Status503ServiceUnavailable, Assert.IsType<ObjectResult>(await controller.Identity(null, CancellationToken.None)).StatusCode);
        Assert.Equal(StatusCodes.Status503ServiceUnavailable, Assert.IsType<ObjectResult>(await controller.Identity("203.0.113.9", CancellationToken.None)).StatusCode);
        Assert.Equal(1, calls);
    }

    private static NetworkController Controller(IHttpClientFactory factory, IMemoryCache cache, string address)
    {
        var controller = new NetworkController(factory, cache)
        {
            ControllerContext = new ControllerContext { HttpContext = new DefaultHttpContext() }
        };
        controller.HttpContext.Connection.RemoteIpAddress = IPAddress.Parse(address);
        return controller;
    }

    private static HttpResponseMessage Json(string body) => new(HttpStatusCode.OK) { Content = new StringContent(body, Encoding.UTF8, "application/json") };
    private sealed class StubFactory(Func<HttpRequestMessage, HttpResponseMessage> respond) : IHttpClientFactory
    {
        public HttpClient CreateClient(string name)
        {
            Assert.Equal("network-ipmyp", name);
            return new HttpClient(new StubHandler(respond)) { BaseAddress = new Uri("https://api.ipmyp.ir/") };
        }
    }
    private sealed class StubHandler(Func<HttpRequestMessage, HttpResponseMessage> respond) : HttpMessageHandler
    {
        protected override Task<HttpResponseMessage> SendAsync(HttpRequestMessage request, CancellationToken cancellationToken) => Task.FromResult(respond(request));
    }
}
