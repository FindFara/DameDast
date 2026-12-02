using System.ComponentModel.DataAnnotations;
using System.Security.Claims;
using DameDast.Infrastructure;
using DameDast.Web.Identity;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Authentication.Cookies;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;
using Microsoft.EntityFrameworkCore;
using Npgsql;

namespace DameDast.Web.Controllers;

[ApiController]
[Route("auth/password")]
[ResponseCache(NoStore = true, Location = ResponseCacheLocation.None)]
public sealed class AccountPasswordController(FinanceDb db, AccountPasswordHasher passwords) : ControllerBase
{
    [HttpPost("setup")]
    [Authorize]
    public async Task<IActionResult> Setup(Credentials input, CancellationToken ct)
    {
        if (!User.HasClaim("damedast:login", "google") ||
            User.FindFirstValue(ClaimTypes.NameIdentifier) is not { } id)
            return Forbid();
        if (input.Password.Length < 12)
            return BadRequest(new { error = "Use at least 12 characters for the password." });

        var account = await db.Users.AsNoTracking().SingleOrDefaultAsync(x => x.Id == id && x.IsActive, ct);
        if (account is null) return Forbid();
        if (account.PasswordHash is not null) return Conflict();

        var login = input.Username.ToLowerInvariant();
        var hash = passwords.Hash(account, input.Password);
        try
        {
            var updated = await db.Users
                .Where(x => x.Id == id && x.IsActive && x.PasswordHash == null)
                .ExecuteUpdateAsync(set => set.SetProperty(x => x.LoginName, login)
                    .SetProperty(x => x.PasswordHash, hash), ct);
            return updated == 1 ? NoContent() : Conflict();
        }
        catch (PostgresException ex) when (ex.SqlState == PostgresErrorCodes.UniqueViolation)
        {
            return Conflict();
        }
    }

    [HttpPost("login")]
    [AllowAnonymous]
    [EnableRateLimiting("password-login")]
    public async Task<IActionResult> Login(Credentials input, CancellationToken ct)
    {
        if (User.Identity?.IsAuthenticated == true) return Conflict();
        var login = input.Username.ToLowerInvariant();
        var account = await db.Users.AsNoTracking().SingleOrDefaultAsync(x => x.LoginName == login, ct);
        if (!passwords.Verify(account, input.Password) || account is null) return Unauthorized();

        var claims = new List<Claim>
        {
            new(ClaimTypes.NameIdentifier, account.Id),
            new(ClaimTypes.Name, account.Name)
        };
        if (account.Email is { } email) claims.Add(new(ClaimTypes.Email, email));
        var identity = new ClaimsIdentity(claims, CookieAuthenticationDefaults.AuthenticationScheme);
        await HttpContext.SignInAsync(CookieAuthenticationDefaults.AuthenticationScheme,
            new ClaimsPrincipal(identity), new AuthenticationProperties { IsPersistent = true });
        return NoContent();
    }

    public sealed record Credentials(
        [Required, RegularExpression("^[a-zA-Z0-9._-]{3,48}$")] string Username,
        [Required, StringLength(128)] string Password);
}
