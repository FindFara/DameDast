using System.Data.Common;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Storage;
using Microsoft.Extensions.DependencyInjection;

namespace DameDast.PlatformPersistence;

public sealed record StoredRecord(string UserId, Guid Id, string Kind, long Version, bool Deleted, long SortOrder, string Data);

public interface IModuleRecordStore
{
    string ModuleKey { get; }
    bool Owns(string kind);
    bool IsFallback { get; }
    Task<IReadOnlyList<StoredRecord>> ReadAsync(string userId, DbTransaction transaction, CancellationToken ct);
    Task WriteAsync(IReadOnlyCollection<StoredRecord> records, DbTransaction transaction, CancellationToken ct);
}

internal sealed class ModuleRecordStore<T>(IDbContextFactory<T> factory, IReadOnlySet<string> kinds, bool fallback, string module) : IModuleRecordStore
    where T : ProductDbContext
{
    public string ModuleKey { get; } = module;
    public bool Owns(string kind) => kinds.Contains(kind);
    public bool IsFallback => fallback;

    public async Task<IReadOnlyList<StoredRecord>> ReadAsync(string userId, DbTransaction transaction, CancellationToken ct)
    {
        await using var db = factory.CreateDbContext();
        db.Database.SetDbConnection(transaction.Connection);
        await db.Database.UseTransactionAsync(transaction, ct);
        return await db.Records.AsNoTracking().Where(x => x.UserId == userId).ToListAsync(ct);
    }

    public async Task WriteAsync(IReadOnlyCollection<StoredRecord> records, DbTransaction transaction, CancellationToken ct)
    {
        if (records.Count == 0) return;
        await using var db = factory.CreateDbContext();
        db.Database.SetDbConnection(transaction.Connection);
        await db.Database.UseTransactionAsync(transaction, ct);
        var userId = records.First().UserId;
        var ids = records.Select(x => x.Id).ToArray();
        var existing = await db.Records.Where(x => x.UserId == userId && ids.Contains(x.Id)).ToDictionaryAsync(x => x.Id, ct);
        foreach (var record in records)
        {
            if (existing.TryGetValue(record.Id, out var previous))
                db.Entry(previous).CurrentValues.SetValues(record);
            else
                db.Records.Add(record);
        }
        await db.SaveChangesAsync(ct);
    }
}

public static class ModuleRecords
{
    public static void RegisterRecords<T>(this IServiceCollection services, string module, string[] kinds, bool fallback = false)
        where T : ProductDbContext =>
        services.AddSingleton<IModuleRecordStore>(p => new ModuleRecordStore<T>(
            p.GetRequiredService<IDbContextFactory<T>>(), kinds.ToHashSet(StringComparer.Ordinal), fallback, module));
}
