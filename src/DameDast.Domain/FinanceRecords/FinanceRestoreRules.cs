using System.Text.Json;

namespace DameDast.Domain;

public static class FinanceRestoreRules
{
    private static readonly HashSet<string> Kinds =
    [
        "account", "category", "transaction", "budget", "goal", "installment", "receivable",
        "locked", "allocationPlan", "monthlyExpense", "investmentStep", "benchmarkSeries",
        "externalSnapshot", "assetPosition", "portfolioDay", "project"
    ];

    public static IReadOnlyList<Mutation> Prepare(IReadOnlyList<FinanceRecord> records)
    {
        if (records is null || records.Count is < 1 or > 50_000 ||
            records.Any(record => record is null || record.Id == Guid.Empty || record.Deleted ||
                !Kinds.Contains(record.Kind) || record.Data.ValueKind != JsonValueKind.Object) ||
            records.Select(record => record.Id).Distinct().Count() != records.Count)
            throw new FinanceException("Invalid financial backup.");

        // Restoring an owner recreates its payment or transfer through the normal ledger rules.
        var linked = new Dictionary<Guid, Guid>();
        foreach (var record in records)
        {
            if (LinkedTransaction(record.Kind, record.Data) is not { } transactionId) continue;
            if (!linked.TryAdd(transactionId, record.Id))
                throw new FinanceException("Invalid financial backup.");
        }

        return records.Where(record => !IsGeneratedMovement(record, linked))
            .OrderBy(record => record.Kind switch
            {
                "account" or "category" or "project" => 0,
                "monthlyExpense" => 1,
                "transaction" => 3,
                _ => 2
            })
            .Select(record => new Mutation(Guid.NewGuid(), record.Id, record.Kind, 0, false, record.Data))
            .ToArray();
    }

    public static IReadOnlyList<FinanceRecord> Apply(IReadOnlyList<FinanceRecord> records, Mutation change)
    {
        var existing = records.SingleOrDefault(record => record.Id == change.Id);
        if (existing is not null && existing.Kind != change.Kind)
            throw new FinanceException("A backup record conflicts with a different record type.");
        if (existing is { Deleted: false }) return [];

        var transactionId = LinkedTransaction(change.Kind, change.Data);
        var linked = transactionId is null ? null : records.SingleOrDefault(record => record.Id == transactionId);
        if (linked is { Deleted: true } && (linked.Kind != "transaction" || MovementOwner(linked.Data) != change.Id))
            throw new FinanceException("A backup record conflicts with a different record type.");

        if (existing is null && linked is not { Deleted: true })
            return FinanceRules.ApplyWithEffects(records, change);

        // Validate restorations as insertions and retain monotonic versions for recovered rows.
        var active = records.Where(record => record.Id != existing?.Id &&
            (linked is not { Deleted: true } || record.Id != linked.Id)).ToArray();
        return FinanceRules.ApplyWithEffects(active, change)
            .Select(record => record.Id == existing?.Id ? record with { Version = existing.Version + 1 }
                : record.Id == linked?.Id && linked.Deleted ? record with { Version = linked.Version + 1 }
                : record).ToArray();
    }

    private static Guid? LinkedTransaction(string kind, JsonElement data) => kind switch
    {
        "installment" => FinanceRules.Read<Installment>(data).Payment?.TransactionId,
        "locked" => FinanceRules.Read<LockedAsset>(data).Release?.TransactionId,
        "assetPosition" => FinanceRules.Read<AssetPosition>(data).Purchase?.TransactionId,
        _ => null
    };

    private static Guid? MovementOwner(JsonElement data)
    {
        var movement = FinanceRules.Read<Movement>(data);
        return movement.InstallmentId ?? movement.LockedAssetId ?? movement.AssetPositionId;
    }

    private static bool IsGeneratedMovement(FinanceRecord record, Dictionary<Guid, Guid> linked)
    {
        if (record.Kind != "transaction" || MovementOwner(record.Data) is not { } owner) return false;
        if (!linked.TryGetValue(record.Id, out var expectedOwner) || owner != expectedOwner)
            throw new FinanceException("A linked transaction is missing its source in this backup.");
        return true;
    }
}
