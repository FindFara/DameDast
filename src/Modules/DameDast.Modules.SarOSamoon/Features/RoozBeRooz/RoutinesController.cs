using System.Security.Claims;
using DameDast.Contracts;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace DameDast.Modules.SarOSamoon.Features.RoozBeRooz;

[Authorize]
[ApiController]
[Route("api/platform/sarosamoon/routines")]
public sealed class RoutinesController(RoutineService service, IApplicationAccess access) : ControllerBase
{
    [HttpGet]
    public Task<IActionResult> List([FromQuery] DateOnly? date, [FromQuery] bool archived, [FromQuery] string? calendar, CancellationToken ct) =>
        Execute(async user => Ok(await service.ListAsync(user, date, archived, calendar != "gregory", ct)), ct);

    [HttpPost]
    public Task<IActionResult> Create(RoutineSettings settings, CancellationToken ct) =>
        Execute(async user => Ok(new { id = await service.SaveAsync(user, null, settings, ct) }), ct);

    [HttpPut("{id:guid}")]
    public Task<IActionResult> Edit(Guid id, RoutineSettings settings, CancellationToken ct) =>
        Execute(async user => await service.SaveAsync(user, id, settings, ct) is null ? NotFound() : NoContent(), ct);

    [HttpPut("{id:guid}/archive")]
    public Task<IActionResult> Archive(Guid id, ChangeArchive request, CancellationToken ct) =>
        Execute(async user => await service.ArchiveAsync(user, id, request.Archived, ct) ? NoContent() : NotFound(), ct);

    [HttpPut("{id:guid}/logs/{date}")]
    public Task<IActionResult> Log(Guid id, DateOnly date, RoutineCheckIn checkIn, CancellationToken ct) =>
        Execute(async user => await service.LogAsync(user, id, date, checkIn, ct) ? NoContent() : NotFound(), ct);

    private async Task<IActionResult> Execute(Func<string, Task<IActionResult>> action, CancellationToken ct)
    {
        if (User.FindFirstValue(ClaimTypes.NameIdentifier) is not { Length: > 0 } user) return Unauthorized();
        if (!(await access.EnabledAsync(user, ct)).Contains(ModuleRegistration.Key)) return Forbid();
        try { return await action(user); }
        catch (RoutineValidationException error) { return BadRequest(new { error = error.Message }); }
    }

    public sealed record ChangeArchive(bool Archived);
}
