using System.Security.Cryptography;
using DameDast.Infrastructure;
using Microsoft.AspNetCore.Identity;
using Microsoft.Extensions.Options;

namespace DameDast.Web.Identity;

public sealed class AccountPasswordHasher
{
    private readonly PasswordHasher<AppUser> hasher = new(Options.Create(new PasswordHasherOptions { IterationCount = 210_000 }));
    private readonly AppUser dummy = new() { Id = "", Name = "" };
    private readonly string dummyHash;

    public AccountPasswordHasher()
    {
        dummyHash = hasher.HashPassword(dummy, Convert.ToHexString(RandomNumberGenerator.GetBytes(32)));
    }

    public string Hash(AppUser user, string password) => hasher.HashPassword(user, password);

    public bool Verify(AppUser? user, string password)
    {
        var result = hasher.VerifyHashedPassword(user ?? dummy, user?.PasswordHash ?? dummyHash, password);
        return user is { IsActive: true, PasswordHash: not null } && result != PasswordVerificationResult.Failed;
    }
}
