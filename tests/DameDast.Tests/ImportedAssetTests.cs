using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using DameDast.Application.Features.FinanceRecords.Models;
using DameDast.Domain;
using Xunit;

namespace DameDast.Tests;

public sealed class ImportedAssetTests
{
    private static readonly DateTimeOffset Observed = DateTimeOffset.Parse("2026-11-25T10:00:00Z");
    private static readonly string Source = JsonSerializer.Serialize(new[] { "external", "agah", "Main", "Portfolio", "assets", "A" });
    private static AssetPosition Holding() => new("A", Source, null, [], [], new("capture-1", "agah", "equity", "", "10", "25000", null, Observed));

    [Fact]
    public void ImportedValuesKeepPortfolioPrecisionAndValidateSourceIdentity()
    {
        var position = Holding();
        AssetRules.Validate(position);
        var exact = position with { Imported = position.Imported! with { Quantity = "0.000000000000000001", ValueToman = "999999999999999.99" } };
        AssetRules.Validate(exact);
        var roundTrip = FinanceRules.Read<AssetPosition>(JsonSerializer.SerializeToElement(exact, FinanceRules.Json));
        Assert.Equal(exact.Imported, roundTrip.Imported);
        AssetRules.Validate(position with { Imported = position.Imported! with { Quantity = "0", ValueToman = null } });
        Assert.Throws<FinanceException>(() => AssetRules.Validate(position with { Imported = position.Imported! with { LockedToman = "25001" } }));
        Assert.Throws<FinanceException>(() => AssetRules.Validate(position with { Imported = position.Imported! with { Provider = "nobitex" } }));
        Assert.Throws<FinanceException>(() => AssetRules.Validate(position with { Imported = position.Imported! with { Quantity = null, ValueToman = null } }));
        Assert.Throws<FinanceException>(() => AssetRules.Validate(position with { SourceKey = "[]" }));
        AssetRules.Validate(position with { Imported = null }); // Older personal assets remain valid.
    }

    [Fact]
    public async Task ImportedHoldingsUseNormalAssetSyncPerformanceAndDeletionWithoutAnExternalSnapshot()
    {
        await using var app = new FinanceTests.TestApp();
        using var client = app.CreateClient();
        client.DefaultRequestHeaders.Add("X-Test-User", "alice");
        var session = await client.GetFromJsonAsync<JsonElement>("/api/session", CancellationToken.None);
        client.DefaultRequestHeaders.Add("X-CSRF-TOKEN", session.GetProperty("csrf").GetString());
        var data = Holding() with { Lots = [new(Guid.NewGuid(), "10", "10000", new DateOnly(2026, 11, 1))] };
        var change = new Mutation(Guid.NewGuid(), Guid.NewGuid(), "assetPosition", 0, false, JsonSerializer.SerializeToElement(data, FinanceRules.Json));
        var response = await client.PostAsJsonAsync("/api/sync", new SyncRequest([change]), CancellationToken.None);
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var snapshot = await client.GetFromJsonAsync<Snapshot>("/api/finance", CancellationToken.None);
        var saved = Assert.Single(snapshot!.Records);
        Assert.Equal("assetPosition", saved.Kind);
        Assert.Equal(data.Imported, FinanceRules.Read<AssetPosition>(saved.Data).Imported);
        var gain = await client.GetFromJsonAsync<AssetGain>($"/api/assets/{change.Id}/performance", CancellationToken.None);
        Assert.Equal(25000, gain!.ValueToman);
        Assert.Equal(15000, gain.ProfitToman);
        var deletion = change with { OperationId = Guid.NewGuid(), ExpectedVersion = 1, Delete = true, Data = JsonSerializer.SerializeToElement<object?>(null) };
        Assert.Equal(HttpStatusCode.OK, (await client.PostAsJsonAsync("/api/sync", new SyncRequest([deletion]), CancellationToken.None)).StatusCode);
        snapshot = await client.GetFromJsonAsync<Snapshot>("/api/finance", CancellationToken.None);
        Assert.True(Assert.Single(snapshot!.Records).Deleted);
        Assert.Equal(data.Imported, FinanceRules.Read<AssetPosition>(snapshot.Records[0].Data).Imported);
        client.DefaultRequestHeaders.Remove("X-Test-User");
        client.DefaultRequestHeaders.Add("X-Test-User", "bob");
        Assert.Empty((await client.GetFromJsonAsync<Snapshot>("/api/finance", CancellationToken.None))!.Records);
    }
}
