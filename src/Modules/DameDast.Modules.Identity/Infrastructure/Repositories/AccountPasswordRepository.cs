using DameDast.Application.Interfaces.Sessions;
using Microsoft.EntityFrameworkCore;
using Npgsql;

namespace DameDast.Modules.Identity;

internal sealed class AccountPasswordRepository(IdentityDbContext db) : IAccountPasswordRepository
{
    public Task<bool> CanSetPasswordAsync(string userId, CancellationToken ct) =>
        db.Users.AnyAsync(user => user.Id == userId && user.IsActive && user.PasswordHash == null, ct);

    public async Task<bool> TrySetPasswordAsync(string userId, string loginName, string passwordHash, CancellationToken ct)
    {
        try
        {
            var updated = await db.Users
                .Where(user => user.Id == userId && user.IsActive && user.PasswordHash == null)
                .ExecuteUpdateAsync(set => set.SetProperty(user => user.LoginName, loginName)
                    .SetProperty(user => user.PasswordHash, passwordHash), ct);
            return updated == 1;
        }
        catch (Exception ex) when (DameDast.PlatformPersistence.DatabaseStorage.IsSqliteUnique(ex) || ex is PostgresException { SqlState: PostgresErrorCodes.UniqueViolation })
        {
            return false;
        }
    }

    public Task<PasswordAccount?> FindByLoginAsync(string loginName, CancellationToken ct) =>
        db.Users.Where(user => user.LoginName == loginName)
            .Select(user => new PasswordAccount(user.Id, user.Name, user.Email, user.IsActive, user.PasswordHash))
            .SingleOrDefaultAsync(ct);
}
