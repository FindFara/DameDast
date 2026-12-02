using System.Security.Claims;
using DameDast.Infrastructure;
using Microsoft.EntityFrameworkCore;
using MediatR;
using Microsoft.AspNetCore.Antiforgery;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using DameDast.Application.Features.Sessions.Queries;
using DameDast.Web.Configuration;

namespace DameDast.Web.Controllers;

[ApiController]
[AllowAnonymous]
[Route("api/session")]
public sealed class SessionController(ISender sender, IAntiforgery antiforgery, GoogleAuthenticationSettings google, IConfiguration configuration, DameDast.Application.Interfaces.Sessions.ICurrentUser currentUser, FinanceDb db) : ControllerBase
{
    [HttpGet]
    [ResponseCache(NoStore = true, Location = ResponseCacheLocation.None)]
    public async Task<IActionResult> Read(CancellationToken cancellationToken)
    {
        var session = await sender.Send(new GetSessionQuery(), cancellationToken);
        var canSetPassword = User.HasClaim("damedast:login", "google") && User.FindFirstValue(ClaimTypes.NameIdentifier) is { } id &&
            await db.Users.AnyAsync(user => user.Id == id && user.IsActive && user.PasswordHash == null, cancellationToken);
        return Ok(new { passwordLogin = true, canSetPassword, session.Authenticated, session.UserId, session.Name, session.PictureUrl, isAdmin = currentUser.IsAdmin, googleConfigured = google.Configured, demoEnabled = configuration.GetValue<bool>("Features:DemoData"), session.PushConfigured, csrf = antiforgery.GetAndStoreTokens(HttpContext).RequestToken });
    }
}
