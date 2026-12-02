namespace DameDast.Application.Interfaces.Sessions;

public sealed record PasswordAccount(string Id, string Name, string? Email, bool IsActive, string? PasswordHash);

public interface IAccountPasswordRepository
{
    Task<bool> CanSetPasswordAsync(string userId, CancellationToken cancellationToken);
    Task<bool> TrySetPasswordAsync(string userId, string loginName, string passwordHash, CancellationToken cancellationToken);
    Task<PasswordAccount?> FindByLoginAsync(string loginName, CancellationToken cancellationToken);
}
