using System.Text.Json;
using DameDast.Domain;
using Xunit;

namespace DameDast.Tests;

public sealed class AssetPurchaseTests
{
    [Fact]
    public void PurchaseCreatesOneLinkedTransferAndEditingUpdatesTheSameTransfer()
    {
        var accountId = Guid.NewGuid();
        var assetId = Guid.NewGuid();
        var transactionId = Guid.NewGuid();
        var account = new FinanceRecord(accountId, "account", 1, false,
            JsonSerializer.SerializeToElement(new Wallet("Bank", 1000, "blue"), FinanceRules.Json));
        var position = new AssetPosition("Gold", null, null,
            [new(Guid.NewGuid(), "1", "200", new(2026, 12, 1))], [],
            Purchase: new(accountId, transactionId, 200, new(2026, 12, 1)));
        var mutation = new Mutation(Guid.NewGuid(), assetId, "assetPosition", 0, false,
            JsonSerializer.SerializeToElement(position, FinanceRules.Json));
        var created = FinanceRules.ApplyWithEffects([account], mutation);
        var transfer = FinanceRules.Read<Movement>(Assert.Single(created, r => r.Kind == "transaction").Data);
        Assert.Equal("transfer", transfer.Type);
        Assert.Equal(200, transfer.Amount);
        Assert.Equal(accountId, transfer.AccountId);
        Assert.Equal(assetId, transfer.AssetPositionId);
        var records = new[] { account }.Concat(created).ToArray();
        var updatedPosition = position with {
            Lots = [position.Lots[0] with { CostToman = "300" }],
            Purchase = position.Purchase! with { Amount = 300 }
        };
        var edited = FinanceRules.ApplyWithEffects(records, mutation with {
            OperationId = Guid.NewGuid(), ExpectedVersion = 1,
            Data = JsonSerializer.SerializeToElement(updatedPosition, FinanceRules.Json)
        });
        Assert.Equal(transactionId, Assert.Single(edited, r => r.Kind == "transaction").Id);
        Assert.Equal(300, FinanceRules.Read<Movement>(edited.Single(r => r.Kind == "transaction").Data).Amount);
        Assert.Throws<ConflictException>(() => FinanceRules.ApplyWithEffects(records, mutation));
        Assert.Throws<FinanceException>(() => FinanceRules.ApplyWithEffects(records,
            new(Guid.NewGuid(), transactionId, "transaction", 1, true, default)));
        var removed = FinanceRules.ApplyWithEffects(records, mutation with {
            OperationId = Guid.NewGuid(), ExpectedVersion = 1,
            Data = JsonSerializer.SerializeToElement(position with { Purchase = null }, FinanceRules.Json)
        });
        Assert.True(removed.Single(r => r.Kind == "transaction").Deleted);
    }
}
