using System;
using System.Linq;
using System.Net.Http;
using System.Threading;
using System.Threading.Tasks;
using System.Net;
using System.Net.Sockets;
using System.Text.Json;
using System.Text.Json.Serialization;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Extensions.Caching.Memory;

namespace DameDast.Web.Controllers;

[ApiController]
[AllowAnonymous]
[Route("api/platform/network")]
public sealed class NetworkController(IHttpClientFactory clients, IMemoryCache cache) : ControllerBase
{
    [HttpGet("identity")]
    [ResponseCache(NoStore = true, Location = ResponseCacheLocation.None)]
    public async Task<IActionResult> Identity([FromQuery] string? ip, CancellationToken cancellationToken)
    {
        IPAddress? address;
        if (ip is not null)
        {
            if (ip.Length > 45 || !IPAddress.TryParse(ip, out address) || !IsExternalAddress(address))
                return BadRequest(new { error = "A public IP address is required." });
        }
        else
        {
            // UseForwardedHeaders handles trusted proxies; never parse raw forwarded headers here.
            address = HttpContext.Connection.RemoteIpAddress;
            if (address is null || !IsExternalAddress(address))
                return StatusCode(StatusCodes.Status503ServiceUnavailable, new { error = "The browser's public IP is required." });
        }

        address = Normalize(address);
        var cacheKey = $"network-ipmyp:{address}";
        if (cache.TryGetValue<IpMypNetworkIdentity>(cacheKey, out var saved) && saved is not null)
            return Ok(saved);
        if (cache.TryGetValue("network-ipmyp:backoff", out _))
            return StatusCode(StatusCodes.Status503ServiceUnavailable, new { error = "IP information is temporarily unavailable." });

        try
        {
            using var client = clients.CreateClient("network-ipmyp");
            // The upstream host is fixed. The path accepts only a parsed IP, never a URL or hostname.
            using var response = await client.GetAsync($"json/{Uri.EscapeDataString(address.ToString())}", cancellationToken);
            if (response.StatusCode == HttpStatusCode.TooManyRequests)
                cache.Set("network-ipmyp:backoff", true, TimeSpan.FromMinutes(1));
            if (!response.IsSuccessStatusCode)
                return Unavailable();

            using var document = await JsonDocument.ParseAsync(await response.Content.ReadAsStreamAsync(cancellationToken), cancellationToken: cancellationToken);
            var root = document.RootElement;
            if (root.ValueKind != JsonValueKind.Object || Field(root, "status") != "success" ||
                !IPAddress.TryParse(Field(root, "query"), out var reported) || !Normalize(reported).Equals(address))
                return Unavailable();

            var countryCode = Field(root, "countryCode").ToUpperInvariant();
            if (countryCode.Length != 2 || !countryCode.All(char.IsAsciiLetter)) countryCode = "";
            var organization = Field(root, "org");
            var result = new IpMypNetworkIdentity("success", address.ToString(), countryCode, Field(root, "country"),
                organization.Length > 0 ? organization : Field(root, "isp"), Field(root, "city"));
            cache.Set(cacheKey, result, TimeSpan.FromMinutes(5));
            return Ok(result);
        }
        catch (HttpRequestException) { return Unavailable(); }
        catch (JsonException) { return Unavailable(); }
        catch (OperationCanceledException) when (!cancellationToken.IsCancellationRequested) { return Unavailable(); }
    }

    private ObjectResult Unavailable() => StatusCode(StatusCodes.Status503ServiceUnavailable, new { error = "IP information is unavailable." });
    private static IPAddress Normalize(IPAddress address) => address.IsIPv4MappedToIPv6 ? address.MapToIPv4() : address;
    private static string Field(JsonElement root, string name)
    {
        var text = root.TryGetProperty(name, out var value) && value.ValueKind == JsonValueKind.String ? value.GetString()?.Trim() ?? "" : "";
        return text.Length > 120 ? text[..120] : text;
    }
    private static bool IsExternalAddress(IPAddress address)
    {
        address = Normalize(address);
        if (IPAddress.IsLoopback(address) || address.Equals(IPAddress.Any) || address.Equals(IPAddress.IPv6Any) || address.IsIPv6LinkLocal || address.IsIPv6Multicast)
            return false;
        var bytes = address.GetAddressBytes();
        if (address.AddressFamily == AddressFamily.InterNetworkV6)
            return (bytes[0] & 0xfe) != 0xfc && !(bytes[0] == 0xfe && (bytes[1] & 0xc0) == 0xc0);
        return bytes[0] != 0 && bytes[0] != 10 && bytes[0] != 127 && bytes[0] < 224 &&
            !(bytes[0] == 169 && bytes[1] == 254) && !(bytes[0] == 172 && bytes[1] >= 16 && bytes[1] <= 31) &&
            !(bytes[0] == 192 && bytes[1] == 168) && !(bytes[0] == 100 && bytes[1] >= 64 && bytes[1] <= 127);
    }
}

public sealed record IpMypNetworkIdentity(
    [property: JsonPropertyName("status")] string Status,
    [property: JsonPropertyName("query")] string Query,
    [property: JsonPropertyName("countryCode")] string CountryCode,
    [property: JsonPropertyName("country")] string Country,
    [property: JsonPropertyName("org")] string Organization,
    [property: JsonPropertyName("city")] string City);
