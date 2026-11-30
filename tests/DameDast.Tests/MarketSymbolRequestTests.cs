using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using DameDast.Application.Features.Market;
using DameDast.Infrastructure;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Xunit;

namespace DameDast.Tests;

public sealed class MarketSymbolRequestTests
{
    [Fact]
    public async Task RequestsRequireAuthenticationAndCsrfAndAreVisibleOnlyToAdmins()
    {
        await using var app = new FinanceTests.TestApp();
        using var user = app.CreateClient(new() { AllowAutoRedirect = false });
        var input = new SymbolRequestInput("TEST-NEW-SYMBOL", "stocks", "Please add this instrument.");
        Assert.Equal(HttpStatusCode.Unauthorized, (await user.PostAsJsonAsync("/api/market/requests", input)).StatusCode);
        user.DefaultRequestHeaders.Add("X-Test-User", "alice");
        Assert.Equal(HttpStatusCode.BadRequest, (await user.PostAsJsonAsync("/api/market/requests", input)).StatusCode);
        await SetCsrfAsync(user, CancellationToken.None);
        var first = await user.PostAsJsonAsync("/api/market/requests", input);
        Assert.Equal(HttpStatusCode.OK, first.StatusCode);
        var receipt = await first.Content.ReadFromJsonAsync<SymbolRequestReceipt>();
        var retry = await user.PostAsJsonAsync("/api/market/requests", input with { Symbol = " test-new-symbol " });
        Assert.Equal(receipt, await retry.Content.ReadFromJsonAsync<SymbolRequestReceipt>());
        Assert.Equal(HttpStatusCode.BadRequest, (await user.PostAsJsonAsync("/api/market/requests", input with { Symbol = "BTC" })).StatusCode);
        Assert.Equal(HttpStatusCode.BadRequest, (await user.PostAsJsonAsync("/api/market/requests", input with { Category = "invalid" })).StatusCode);
        Assert.Equal(HttpStatusCode.Forbidden, (await user.GetAsync("/admin/api/market-requests")).StatusCode);

        using var admin = app.CreateClient();
        admin.DefaultRequestHeaders.Add("X-Test-User", "root");
        await SetCsrfAsync(admin, CancellationToken.None);
        using (var scope = app.Services.CreateScope())
        {
            var db = scope.ServiceProvider.GetRequiredService<FinanceDb>();
            db.UserRoles.Add(new() { UserId = "root", RoleName = "Admin" });
            await db.SaveChangesAsync();
            Assert.False(db.Database.HasPendingModelChanges());
        }
        var page = await admin.GetFromJsonAsync<SymbolRequestPage>("/admin/api/market-requests");
        Assert.Equal(input.Symbol, Assert.Single(page!.Items).Symbol);
        Assert.Equal(input.Details, page.Items[0].Details);
        Assert.Equal(1, page.Total);
    }

    private static async Task SetCsrfAsync(HttpClient client, CancellationToken cancellationToken)
    {
        var session = await client.GetFromJsonAsync<JsonElement>("/api/session", cancellationToken);
        client.DefaultRequestHeaders.Add("X-CSRF-TOKEN", session.GetProperty("csrf").GetString());
    }
}
