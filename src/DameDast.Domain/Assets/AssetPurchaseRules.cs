using System.Text.Json;

namespace DameDast.Domain;

public sealed record AssetPurchase(Guid AccountId, Guid TransactionId, decimal Amount, DateOnly Date);

public static class AssetPurchaseRules
{
    public static void CheckChange(IReadOnlyList<FinanceRecord> records, Mutation change)
    {
        var current = records.SingleOrDefault(r => r.Id == change.Id);
        if (change.Kind == "transaction" && (current is not null && FinanceRules.Read<Movement>(current.Data).AssetPositionId is not null
            || !change.Delete && FinanceRules.Read<Movement>(change.Data).AssetPositionId is not null))
            throw new FinanceException("Edit this investment from its asset.");
        if (current is { Kind: "assetPosition", Deleted: false } && FinanceRules.Read<AssetPosition>(current.Data).Purchase is { } purchase)
        {
            if (change.Delete || change.Kind != "assetPosition")
                throw new FinanceException("Remove the investment account before deleting or changing this asset.");
            var next = FinanceRules.Read<AssetPosition>(change.Data);
            if (next.Purchase is not null && next.Purchase.TransactionId != purchase.TransactionId)
                throw new FinanceException("Invalid investment transaction.");
        }
    }

    public static void Validate(IReadOnlyList<FinanceRecord> records, AssetPosition position, Guid id)
    {
        if (position.Purchase is not { } purchase) return;
        if (purchase.TransactionId == Guid.Empty || purchase.TransactionId == id ||
            !records.Any(r => r.Id == purchase.AccountId && r.Kind == "account" && !r.Deleted) ||
            purchase.Amount <= 0 || decimal.Truncate(purchase.Amount) != purchase.Amount ||
            purchase.Amount != position.Lots.Sum(l => l.CostToman is null ? 0 : AssetRules.Number(l.CostToman, 2)) ||
            position.Lots.Any(l => l.CostToman is null) || purchase.Date.Year is < 2000 or > 2100)
            throw new FinanceException("Choose an investment account and enter the whole-toman purchase cost.");
        var transaction = records.SingleOrDefault(r => r.Id == purchase.TransactionId);
        if (transaction is not null && (transaction.Kind != "transaction" || FinanceRules.Read<Movement>(transaction.Data).AssetPositionId != id))
            throw new FinanceException("Invalid investment transaction.");
    }

    public static IReadOnlyList<FinanceRecord> Apply(IReadOnlyList<FinanceRecord> records, Mutation change)
    {
        var updated = FinanceRules.Apply(records, change);
        var position = FinanceRules.Read<AssetPosition>(updated.Data);
        var old = records.SingleOrDefault(r => r.Id == change.Id);
        var purchase = position.Purchase ?? (old is null ? null : FinanceRules.Read<AssetPosition>(old.Data).Purchase);
        if (purchase is null) return [updated];
        var previous = records.SingleOrDefault(r => r.Id == purchase.TransactionId);
        var movement = new Movement(purchase.AccountId, null, "transfer", purchase.Amount, "Other", purchase.Date,
            position.Name, AssetPositionId: change.Id);
        var effect = new Mutation(change.OperationId, purchase.TransactionId, "transaction", previous?.Version ?? 0,
            position.Purchase is null, JsonSerializer.SerializeToElement(movement, FinanceRules.Json));
        return [updated, FinanceRules.Apply(records.Where(r => r.Id != updated.Id).Append(updated).ToArray(), effect, paymentEffect: true)];
    }
}
