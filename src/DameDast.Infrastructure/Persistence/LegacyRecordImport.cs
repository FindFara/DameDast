using DameDast.Infrastructure.Persistence.Repositories;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Storage;
using Microsoft.Extensions.DependencyInjection;

namespace DameDast.Infrastructure.Persistence;

public static class LegacyRecordImport
{
    public static IServiceCollection AddModularRecordSync(this IServiceCollection services)
    {
        services.AddSingleton<CompatibilityRecordStore>();
        services.AddSingleton<WorkspaceEngine.ILegacyLayoutSource, LegacyLayoutSource>();
        services.AddScoped<Application.Interfaces.FinanceRecords.IFinanceRepository, ModularSyncRepository>();
        return services;
    }

    public static async Task ImportLegacyRecordsAsync(this IServiceProvider services, CancellationToken ct)
    {
        await using var scope = services.CreateAsyncScope();
        var factory = scope.ServiceProvider.GetRequiredService<IDbContextFactory<FinanceDb>>();
        await using var db = await factory.CreateDbContextAsync(ct);
        // A local test file starts from the current models, with no legacy PostgreSQL data to move.
        if (db.Database.IsSqlite()) return;
        await using var transaction = await db.Database.BeginTransactionAsync(ct);
        await db.Database.ExecuteSqlRawAsync("""
            SELECT pg_advisory_xact_lock(927614821);
            CREATE TABLE IF NOT EXISTS workspace."LegacyImports" ("Name" text PRIMARY KEY);
            """, ct);
        var done = await db.Database.SqlQueryRaw<bool>("""
            SELECT EXISTS (SELECT 1 FROM workspace."LegacyImports" WHERE "Name" = 'modular-records-v1') AS "Value"
            """).SingleAsync(ct);
        if (!done)
        {
            await db.Database.ExecuteSqlRawAsync("""
                LOCK TABLE "Ledgers", "FinanceRecords", "Receipts" IN SHARE MODE;
                """, ct);
            var destination = scope.ServiceProvider.GetRequiredService<CompatibilityRecordStore>();
            // Bound memory use without changing per-user ordering or splitting the migration transaction.
            string? lastUser = null;
            while (true)
            {
                var users = await db.Ledgers.AsNoTracking()
                    .Where(x => lastUser == null || string.Compare(x.UserId, lastUser) > 0)
                    .OrderBy(x => x.UserId).Select(x => x.UserId).Take(100).ToListAsync(ct);
                if (users.Count == 0) break;
                foreach (var user in users)
                {
                    var records = await db.FinanceRecords.AsNoTracking().Where(x => x.UserId == user)
                        .OrderBy(x => x.SortOrder).Select(x => new PlatformPersistence.StoredRecord(x.UserId, x.Id, x.Kind, x.Version, x.Deleted, x.SortOrder, x.Data)).ToListAsync(ct);
                    await destination.WriteAsync(records, transaction.GetDbTransaction(), ct);
                }
                lastUser = users[^1];
            }
            await db.Database.ExecuteSqlRawAsync("""
                INSERT INTO workspace."LegacyImports" ("Name") VALUES ('modular-records-v1');
                """, ct);
        }
        await transaction.CommitAsync(ct);
    }
}
