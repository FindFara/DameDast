using System.Text.Json;

namespace DameDast.Domain;

public static class LockedAssetReleaseRules
{
    public static bool IsDue(LockedAsset asset, DateOnly today) => !asset.Released && asset.ReleaseDate is { } date && date <= today;

    public static void CheckChange(IReadOnlyList<FinanceRecord> records, Mutation change)
    {
        var current = records.SingleOrDefault(r => r.Id == change.Id);
        if (change.Kind == "transaction" && (current is { Kind: "transaction" } && FinanceRules.Read<Movement>(current.Data).LockedAssetId is not null
            || !change.Delete && FinanceRules.Read<Movement>(change.Data).LockedAssetId is not null))
            throw new FinanceException("Manage this transfer from its locked asset.");
        if (current is not { Kind: "locked", Deleted: false }) return;
        var old = FinanceRules.Read<LockedAsset>(current.Data);
        if (old.Release is null) return;
        if (change.Delete || change.Kind != "locked")
            throw new FinanceException("Reverse the release before deleting or changing the asset type.");
        var next = FinanceRules.Read<LockedAsset>(change.Data);
        if (next.Release is { } release && release.TransactionId != old.Release.TransactionId)
            throw new FinanceException("Reverse the release before replacing its transfer.");
    }

    public static void Validate(IReadOnlyList<FinanceRecord> records, LockedAsset asset, Guid id)
    {
        var previous = records.SingleOrDefault(r => r.Id == id && r.Kind == "locked");
        var old = previous is null ? null : FinanceRules.Read<LockedAsset>(previous.Data);
        if (asset.Release is not { } release)
        {
            if (asset.Released && (old?.Released != true || old?.Release is not null))
                throw new FinanceException("Choose an account to release this asset.");
            return;
        }
        if (!asset.Released || release.TransactionId == Guid.Empty || release.TransactionId == id
            || release.Date.Year is < 2000 or > 2100
            || !records.Any(r => r.Id == release.AccountId && r.Kind == "account" && !r.Deleted))
            throw new FinanceException("Choose an account to release this asset.");
        var transaction = records.SingleOrDefault(r => r.Id == release.TransactionId);
        if (transaction is not null && (transaction.Kind != "transaction" || transaction.Deleted
            || FinanceRules.Read<Movement>(transaction.Data).LockedAssetId != id))
            throw new FinanceException("This release transaction is already in use.");
    }

    public static IReadOnlyList<FinanceRecord> Apply(IReadOnlyList<FinanceRecord> records, Mutation change)
    {
        var updated = FinanceRules.Apply(records, change);
        if (change.Delete) return [updated];
        var asset = FinanceRules.Read<LockedAsset>(updated.Data);
        var old = records.SingleOrDefault(r => r.Id == change.Id && r.Kind == "locked");
        var release = asset.Release ?? (old is null ? null : FinanceRules.Read<LockedAsset>(old.Data).Release);
        if (release is null) return [updated];
        var previous = records.SingleOrDefault(r => r.Id == release.TransactionId);
        var movement = new Movement(release.AccountId, null, "transfer", asset.Amount, "Other", release.Date, asset.Name, LockedAssetId: change.Id);
        var effect = new Mutation(change.OperationId, release.TransactionId, "transaction", previous?.Version ?? 0,
            asset.Release is null, JsonSerializer.SerializeToElement(movement, FinanceRules.Json));
        return [updated, FinanceRules.Apply(records.Where(r => r.Id != change.Id).Append(updated).ToArray(), effect, paymentEffect: true)];
    }
}
