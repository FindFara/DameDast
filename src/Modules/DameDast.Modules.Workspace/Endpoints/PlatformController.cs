using System.Security.Claims;
using DameDast.Contracts;
using DameDast.WorkspaceEngine;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace DameDast.Modules.Workspace.Endpoints;

[ApiController]
[Authorize]
[ResponseCache(NoStore = true, Location = ResponseCacheLocation.None)]
[Route("api/platform")]
public sealed class PlatformController(
    ApplicationRegistry applications, WidgetRegistry widgets, IEnumerable<IWorkspaceStore> stores,
    IApplicationAccess access) : ControllerBase
{
    [HttpGet("applications")]
    [AllowAnonymous]
    public async Task<IActionResult> Applications(CancellationToken ct)
    {
        var active = User.Identity?.IsAuthenticated == true && UserId is { } id ? await access.EnabledAsync(id, ct) : null;
        return Ok(applications.All.Select(definition => new
        {
            definition,
            enabled = active is null || active.Contains(definition.Key),
            widgets = widgets.GetWidgets(definition.Key),
            defaults = widgets.CreateDefault(definition.Key).Select(x => new { x.WidgetKey, x.PositionX, x.PositionY, x.Width, x.Height })
        }));
    }

    [HttpPut("applications/{product}")]
    public async Task<IActionResult> SetApplication(string product, SetApplicationAccess request, CancellationToken ct)
    {
        if (applications.Find(product) is null) return NotFound();
        if (product == "damedast" && !request.Enabled) return BadRequest(new { error = "The personal desk is always available." });
        if (UserId is not { } userId) return Unauthorized();
        await access.SetEnabledAsync(userId, product, request.Enabled, ct);
        return NoContent();
    }

    [HttpGet("{product}/workspace")]
    public async Task<IActionResult> Read(string product, CancellationToken ct)
    {
        if (FindStore(product) is not { } store) return NotFound();
        if (UserId is not { } userId) return Unauthorized();
        if (!await IsEnabled(userId, product, ct)) return Forbid();
        return Ok(await store.GetAsync(userId, ct));
    }

    [HttpPut("{product}/workspace")]
    public Task<IActionResult> Save(string product, SaveLayout request, CancellationToken ct) =>
        request.Widgets is null
            ? Task.FromResult<IActionResult>(BadRequest(new { error = "A widget list is required." }))
            : Replace(product, request.Revision, request.Widgets, ct);

    [HttpPost("{product}/workspace/reset")]
    public Task<IActionResult> Reset(string product, ResetLayout request, CancellationToken ct) =>
        applications.Find(product) is null
            ? Task.FromResult<IActionResult>(NotFound())
            : Replace(product, request.Revision, widgets.CreateDefault(product), ct);

    private async Task<IActionResult> Replace(string product, long revision, IReadOnlyList<WidgetPlacement> layout, CancellationToken ct)
    {
        if (FindStore(product) is not { } store) return NotFound();
        if (UserId is not { } userId) return Unauthorized();
        if (!await IsEnabled(userId, product, ct)) return Forbid();
        try
        {
            if (await store.ReplaceAsync(userId, revision, layout, ct) is not { } saved)
                return Conflict(new { error = "The workspace changed on another device. Reload before editing." });
            return Ok(saved);
        }
        catch (LayoutValidationException e)
        {
            return BadRequest(new { error = e.Message });
        }
    }

    private string? UserId => User.FindFirstValue(ClaimTypes.NameIdentifier);
    private IWorkspaceStore? FindStore(string product) => stores.SingleOrDefault(x => x.ModuleKey == product);
    private async Task<bool> IsEnabled(string userId, string product, CancellationToken ct) =>
        (await access.EnabledAsync(userId, ct)).Contains(product);

    public sealed record SetApplicationAccess(bool Enabled);
    public sealed record ResetLayout(long Revision);
}
