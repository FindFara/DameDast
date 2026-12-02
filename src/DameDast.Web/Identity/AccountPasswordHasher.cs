using System.Security.Cryptography;
using DameDast.Application.Interfaces.Sessions;
using Microsoft.AspNetCore.Identity;
using Microsoft.Extensions.Options;

namespace DameDast.Web.Identity;

public sealed class AccountPasswordHasher
{
    private readonly PasswordHasher<string> hasher = new(Options.Create(new PasswordHasherOptions { IterationCount = 210_000 }));
    private readonly string dummyHash;

    public AccountPasswordHasher()
    {
        dummyHash = hasher.HashPassword("", Convert.ToHexString(RandomNumberGenerator.GetBytes(32)));
    }

    public string Hash(string userId, string password) => hasher.HashPassword(userId, password);

    public bool Verify(PasswordAccount? user, string password)
    {
        var result = hasher.VerifyHashedPassword(user?.Id ?? "", user?.PasswordHash ?? dummyHash, password);
        return user is { IsActive: true, PasswordHash: not null } && result != PasswordVerificationResult.Failed;
    }
}
