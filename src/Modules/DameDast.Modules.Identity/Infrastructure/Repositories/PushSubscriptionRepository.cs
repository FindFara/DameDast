using DameDast.PlatformPersistence;
using System.Security.Cryptography;
using System.Text;
using Microsoft.EntityFrameworkCore;
using DameDast.Application.Interfaces.FinanceRecords;
using DameDast.Application.Interfaces.Market;
using DameDast.Application.Interfaces.Reminders;
using DameDast.Application.Features.Reminders.Models;

namespace DameDast.Infrastructure.Persistence.Repositories;

public class PushSubscriptionRepository<TContext>(IDbContextFactory<TContext> factory) : IPushSubscriptionRepository where TContext : DbContext
{
    public async Task UpsertAsync(string userId, PushRegistration registration, CancellationToken cancellationToken)
    {
        await using var db = await factory.CreateDbContextAsync(cancellationToken);
        var id = EndpointId(registration.Endpoint);
        await db.ExecuteStoreSqlAsync($"""
            INSERT INTO "Subscriptions" ("Id", "UserId", "Endpoint", "Auth", "P256dh", "Language", "RemindersEnabled", "InstallmentsEnabled")
            VALUES ({id}, {userId}, {registration.Endpoint}, {registration.Keys.Auth}, {registration.Keys.P256dh}, {registration.Language}, {registration.RemindersEnabled}, {registration.InstallmentsEnabled})
            ON CONFLICT ("Id") DO UPDATE SET
                "UserId" = EXCLUDED."UserId", "Endpoint" = EXCLUDED."Endpoint",
                "Auth" = EXCLUDED."Auth", "P256dh" = EXCLUDED."P256dh", "Language" = EXCLUDED."Language",
                "RemindersEnabled" = EXCLUDED."RemindersEnabled", "InstallmentsEnabled" = EXCLUDED."InstallmentsEnabled"
            """, cancellationToken);
    }

    public async Task RemoveAsync(string userId, string endpoint, CancellationToken cancellationToken)
    {
        await using var db = await factory.CreateDbContextAsync(cancellationToken);
        var id = EndpointId(endpoint);
        await db.Set<DeviceSubscription>().Where(x => x.Id == id && x.UserId == userId).ExecuteDeleteAsync(cancellationToken);
    }

    public async Task<IReadOnlyList<PushDevice>> ReadAllAsync(CancellationToken cancellationToken)
    {
        await using var db = await factory.CreateDbContextAsync(cancellationToken);
        return await db.Set<DeviceSubscription>().AsNoTracking().Select(x => new PushDevice(x.Id, x.UserId, x.Endpoint, x.P256dh, x.Auth, x.Language, x.RemindersEnabled, x.InstallmentsEnabled)).ToListAsync(cancellationToken);
    }

    private static string EndpointId(string endpoint) => Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(endpoint)));
}
