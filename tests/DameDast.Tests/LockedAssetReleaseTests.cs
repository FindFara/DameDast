using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using DameDast.Application.Features.FinanceRecords.Models;
using DameDast.Application.Services;
using DameDast.Domain;
using Xunit;

namespace DameDast.Tests;

public sealed class LockedAssetReleaseTests
{
    [Fact]
    public void OverdueLockedAssetsRemainReadableRemindersUntilReleased()
    {
        var asset = Change("locked", new LockedAsset("Collateral", 250, new DateOnly(2026, 10, 1), ""));
        var record = FinanceRules.Apply([], asset);
        var service = new PersonalReminderService();
        var now = DateTimeOffset.Parse("2026-11-29T21:00:00Z");
        var alert = Assert.Single(service.Notifications([record], now));
        Assert.Equal("locked", alert.Kind); Assert.Equal("/#assets", alert.Url);
        Assert.Equal("2026-10-01T00:00", alert.Occurrence);
        var receipt = FinanceRules.Apply([record], Change("notificationRead", new NotificationRead(record.Id, alert.Occurrence, null)));
        Assert.True(Assert.Single(service.Notifications([record, receipt], now)).Read);
        Assert.False(LockedAssetReleaseRules.IsDue(new LockedAsset("Future", 250, new DateOnly(2026, 12, 1), ""), new DateOnly(2026, 11, 30)));
    }

    [Fact]
    public void ReleaseCreatesOneLinkedTransferAndProtectsItFromIndependentChanges()
    {
        var account = Change("account", new Wallet("Wallet", 100, "teal"));
        var asset = Change("locked", new LockedAsset("Collateral", 250, new DateOnly(2026, 10, 1), ""));
        var records = new List<FinanceRecord> { FinanceRules.Apply([], account) };
        records.Add(FinanceRules.Apply(records, asset));
        var release = new LockedAssetRelease(Guid.NewGuid(), account.Id, new DateOnly(2026, 11, 30));
        var payload = new LockedAsset("Collateral", 250, new DateOnly(2026, 10, 1), "", true, release);
        var change = Change("locked", payload) with { Id = asset.Id, ExpectedVersion = 1 };
        var effects = FinanceRules.ApplyWithEffects(records, change);
        Assert.Equal(2, effects.Count);
        var movement = FinanceRules.Read<Movement>(effects.Single(r => r.Kind == "transaction").Data);
        Assert.Equal("transfer", movement.Type); Assert.Equal(account.Id, movement.AccountId);
        Assert.Equal(asset.Id, movement.LockedAssetId); Assert.Null(movement.DestinationId); Assert.Equal(250, movement.Amount);
        records.RemoveAll(r => r.Id == asset.Id); records.AddRange(effects);
        Assert.Throws<FinanceException>(() => FinanceRules.Apply(records, Change("transaction", movement) with { Id = release.TransactionId, ExpectedVersion = 1 }));
        Assert.Throws<FinanceException>(() => FinanceRules.Apply(records, change with { ExpectedVersion = 2, Delete = true }));
        var reversed = FinanceRules.ApplyWithEffects(records, change with { ExpectedVersion = 2, Data = JsonSerializer.SerializeToElement(payload with { Released = false, Release = null }, FinanceRules.Json) });
        Assert.True(reversed.Single(r => r.Kind == "transaction").Deleted);
        Assert.Empty(new PersonalReminderService().Notifications(records, DateTimeOffset.Parse("2026-11-30T10:00:00Z")));
    }

    [Fact]
    public async Task ReleaseSyncIsAtomicAndIdempotentAndRejectsUnknownAccounts()
    {
        await using var app = new FinanceTests.TestApp();
        using var client = app.CreateClient();
        client.DefaultRequestHeaders.Add("X-Test-User", "release-user");
        var session = await client.GetFromJsonAsync<JsonElement>("/api/session");
        client.DefaultRequestHeaders.Add("X-CSRF-TOKEN", session.GetProperty("csrf").GetString());
        var account = Change("account", new Wallet("Wallet", 100, "teal"));
        var asset = Change("locked", new LockedAsset("Collateral", 250, new DateOnly(2026, 10, 1), ""));
        Assert.Equal(HttpStatusCode.OK, (await client.PostAsJsonAsync("/api/sync", new SyncRequest([account, asset]))).StatusCode);
        var release = new LockedAssetRelease(Guid.NewGuid(), Guid.NewGuid(), new DateOnly(2026, 11, 30));
        var payload = new LockedAsset("Collateral", 250, new DateOnly(2026, 10, 1), "", true, release);
        var change = Change("locked", payload) with { Id = asset.Id, ExpectedVersion = 1 };
        Assert.Equal(HttpStatusCode.BadRequest, (await client.PostAsJsonAsync("/api/sync", new SyncRequest([change]))).StatusCode);
        change = change with { Data = JsonSerializer.SerializeToElement(payload with { Release = release with { AccountId = account.Id } }, FinanceRules.Json) };
        var request = new SyncRequest([change]);
        Assert.Equal(HttpStatusCode.OK, (await client.PostAsJsonAsync("/api/sync", request)).StatusCode);
        Assert.Equal(HttpStatusCode.OK, (await client.PostAsJsonAsync("/api/sync", request)).StatusCode);
        var snapshot = await client.GetFromJsonAsync<Snapshot>("/api/finance");
        Assert.Single(snapshot!.Records.Where(r => r.Kind == "transaction" && !r.Deleted));
        Assert.True(FinanceRules.Read<LockedAsset>(snapshot.Records.Single(r => r.Kind == "locked").Data).Released);
    }

    [Fact]
    public void VariableLockedAssetsRoundTripTheirQuantityAndCostsAndRejectInvalidPositions()
    {
        var valuation = new AssetPosition("Gold", null, "GOLD",
            [new AssetLot(Guid.NewGuid(), "2.5", "200", new DateOnly(2026, 11, 20))], []);
        var asset = new LockedAsset("Gold collateral", 250, new DateOnly(2026, 12, 1), "", Valuation: valuation);
        var record = FinanceRules.Apply([], Change("locked", asset));
        var restored = FinanceRules.Read<LockedAsset>(record.Data);
        Assert.Equal("GOLD", restored.Valuation!.MarketSymbol);
        Assert.Equal("2.5", Assert.Single(restored.Valuation.Lots).Quantity);
        Assert.Equal("200", Assert.Single(restored.Valuation.Lots).CostToman);
        Assert.Equal(250, restored.Amount);
        var invalid = valuation with { Lots = [new AssetLot(Guid.NewGuid(), "-1", "200", new DateOnly(2026, 11, 20))] };
        Assert.Throws<FinanceException>(() => FinanceRules.Apply([], Change("locked", asset with { Valuation = invalid })));
        Assert.Null(FinanceRules.Read<LockedAsset>(FinanceRules.Apply([], Change("locked", new LockedAsset("Fixed", 100, null, ""))).Data).Valuation);
    }

    private static Mutation Change(string kind, object value) => new(Guid.NewGuid(), Guid.NewGuid(), kind, 0, false, JsonSerializer.SerializeToElement(value, FinanceRules.Json));
}
