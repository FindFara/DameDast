using MediatR;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using DameDast.Application.Features.FinanceRecords.Commands;
using DameDast.Application.Features.FinanceRecords.Models;
using DameDast.Application.Features.FinanceRecords.Queries;

namespace DameDast.Web.Controllers;

[ApiController]
[Authorize]
[Route("api")]
public sealed class FinanceController(ISender sender) : ControllerBase
{
    [HttpGet("finance")]
    public Task<Snapshot> Read(CancellationToken cancellationToken) => sender.Send(new GetFinanceQuery(), cancellationToken);
    [HttpPost("sync")]
    [RequestSizeLimit(1_000_000)]
    public Task<Snapshot> Sync([FromBody] SyncRequest request, CancellationToken cancellationToken) => sender.Send(new SyncFinanceCommand(request), cancellationToken);
    [HttpPost("finance/restore")]
    [RequestSizeLimit(128_000_000)]
    public Task<Snapshot> Restore([FromBody] FinanceRestoreRequest request, CancellationToken cancellationToken) =>
        sender.Send(new RestoreFinanceCommand(request), cancellationToken);
}
