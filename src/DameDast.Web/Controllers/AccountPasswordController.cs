using System.ComponentModel.DataAnnotations;
using System.Security.Claims;
using DameDast.Application.Interfaces.Sessions;
using DameDast.Web.Identity;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Authentication.Cookies;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;

namespace DameDast.Web.Controllers;

[ApiController]
[Route("auth/password")]
[ResponseCache(NoStore = true, Location = ResponseCacheLocation.None)]
public sealed class AccountPasswordController(IAccountPasswordRepository accounts, AccountPasswordHasher passwords) : ControllerBase
{
    [HttpPost("setup")]
    [Authorize]
    public async Task<IActionResult> Setup(SetupCredentials input, CancellationToken ct)
    {
        if (!User.HasClaim("damedast:login", "google") ||
            User.FindFirstValue(ClaimTypes.NameIdentifier) is not { } id)
            return Forbid();
        if (input.Password.Length < 12)
            return BadRequest(new { error = "Use at least 12 characters for the password." });

        if (input.Password != input.PasswordConfirmation)
            return BadRequest(new { error = "Passwords do not match." });

        if (!await accounts.CanSetPasswordAsync(id, ct)) return Conflict();
        var login = input.Username.ToLowerInvariant();
        var hash = passwords.Hash(id, input.Password);
        return await accounts.TrySetPasswordAsync(id, login, hash, ct) ? NoContent() : Conflict();
    }

    [HttpPost("login")]
    [AllowAnonymous]
    [EnableRateLimiting("password-login")]
    public async Task<IActionResult> Login(Credentials input, CancellationToken ct)
    {
        if (User.Identity?.IsAuthenticated == true) return Conflict();
        var login = input.Username.ToLowerInvariant();
        var account = await accounts.FindByLoginAsync(login, ct);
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

    public sealed record SetupCredentials(
        [Required, RegularExpression("^[a-zA-Z0-9._-]{3,48}$")] string Username,
        [Required, StringLength(128, MinimumLength = 12)] string Password,
        [Required, StringLength(128)] string PasswordConfirmation);

    public sealed record Credentials(
        [Required, RegularExpression("^[a-zA-Z0-9._-]{3,48}$")] string Username,
        [Required, StringLength(128)] string Password);
}
