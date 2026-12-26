using DameDast.PlatformPersistence;
using DameDast.Contracts;
using Microsoft.EntityFrameworkCore;

namespace DameDast.Modules.Identity;

internal sealed class ApplicationAccess(IDbContextFactory<IdentityDbContext> factory, ApplicationRegistry registry) : IApplicationAccess
{
    public async Task<IReadOnlySet<string>> EnabledAsync(string userId, CancellationToken ct)
    {
        await using var db = await factory.CreateDbContextAsync(ct);
        var disabled = await db.DisabledApplications.Where(x => x.UserId == userId).Select(x => x.Product).ToListAsync(ct);
        return registry.All.Select(x => x.Key).Except(disabled).ToHashSet(StringComparer.Ordinal);
    }

    public async Task SetEnabledAsync(string userId, string product, bool enabled, CancellationToken ct)
    {
        await using var db = await factory.CreateDbContextAsync(ct);
        if (enabled)
        {
            await db.DisabledApplications.Where(x => x.UserId == userId && x.Product == product).ExecuteDeleteAsync(ct);
        }
        else
        {
            await db.ExecuteStoreSqlAsync($"""
                INSERT INTO identity."DisabledApplications" ("UserId", "Product") VALUES ({userId}, {product})
                ON CONFLICT DO NOTHING
                """, ct);
        }
    }
}
