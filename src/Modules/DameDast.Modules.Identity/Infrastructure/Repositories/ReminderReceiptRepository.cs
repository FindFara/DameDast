using DameDast.PlatformPersistence;
using Microsoft.EntityFrameworkCore;
using DameDast.Application.Interfaces.FinanceRecords;
using DameDast.Application.Interfaces.Market;
using DameDast.Application.Interfaces.Reminders;

namespace DameDast.Infrastructure.Persistence.Repositories;

public class ReminderReceiptRepository<TContext>(IDbContextFactory<TContext> factory) : IReminderReceiptRepository where TContext : DbContext
{
    public async Task<bool> ExistsAsync(string key, CancellationToken cancellationToken)
    {
        await using var db = await factory.CreateDbContextAsync(cancellationToken);
        return await db.Set<ReminderReceipt>().AnyAsync(x => x.Key == key, cancellationToken);
    }

    public async Task RecordAsync(string key, DateTimeOffset sentAt, CancellationToken cancellationToken)
    {
        await using var db = await factory.CreateDbContextAsync(cancellationToken);
        await db.ExecuteStoreSqlAsync($"""
            INSERT INTO "ReminderReceipts" ("Key", "SentAt") VALUES ({key}, {sentAt.ToUniversalTime()})
            ON CONFLICT ("Key") DO NOTHING
            """, cancellationToken);
    }
}
