using DameDast.Contracts;
using Microsoft.EntityFrameworkCore;

namespace DameDast.Modules.Identity;

internal sealed class UserNames(IDbContextFactory<IdentityDbContext> factory) : IUserNames
{
    public async Task<IReadOnlyDictionary<string, string>> ReadAsync(string[] userIds, CancellationToken ct)
    {
        await using var db = await factory.CreateDbContextAsync(ct);
        return await db.Users.AsNoTracking().Where(x => userIds.Contains(x.Id)).ToDictionaryAsync(x => x.Id, x => x.Name, ct);
    }
}
