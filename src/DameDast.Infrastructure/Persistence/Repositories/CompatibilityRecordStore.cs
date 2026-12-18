using System.Data.Common;
using System.Text.Json;
using DameDast.Domain;
using DameDast.PlatformPersistence;

namespace DameDast.Infrastructure.Persistence.Repositories;

// The old sync contract carries a single revision, operation IDs and an ordered mixed batch.
internal sealed class CompatibilityRecordStore
{
    private readonly IModuleRecordStore[] stores;
    private readonly IModuleRecordStore fallback;

    public CompatibilityRecordStore(IEnumerable<IModuleRecordStore> stores)
    {
        this.stores = stores.ToArray();
        fallback = this.stores.Single(x => x.IsFallback);
    }

    public async Task<List<StoredRecord>> ReadAsync(string userId, DbTransaction transaction, CancellationToken ct)
    {
        var records = new List<StoredRecord>();
        foreach (var store in stores)
            records.AddRange(await store.ReadAsync(userId, transaction, ct));
        return records.OrderBy(x => x.SortOrder).ToList();
    }

    public string Owner(string kind) => StoreFor(kind).ModuleKey;

    private IModuleRecordStore StoreFor(string kind) => stores.FirstOrDefault(store => store.Owns(kind)) ?? fallback;

    public async Task WriteAsync(IReadOnlyCollection<StoredRecord> records, DbTransaction transaction, CancellationToken ct)
    {
        foreach (var group in records.GroupBy(x => StoreFor(x.Kind)))
            await group.Key.WriteAsync(group.ToArray(), transaction, ct);
    }

    public static FinanceRecord ToDomain(StoredRecord x) =>
        new(x.Id, x.Kind, x.Version, x.Deleted, JsonSerializer.Deserialize<JsonElement>(x.Data));

    public static StoredRecord FromDomain(string userId, FinanceRecord x, long sortOrder) =>
        new(userId, x.Id, x.Kind, x.Version, x.Deleted, sortOrder, x.Data.GetRawText());
}
