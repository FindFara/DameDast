using MediatR;
using DameDast.Application.Interfaces.Sessions;
using DameDast.Application.Interfaces.Common;
using DameDast.Application.Features.FinanceRecords.Models;
using DameDast.Application.Interfaces.FinanceRecords;
using DameDast.Domain;

namespace DameDast.Application.Features.FinanceRecords.Commands;

public sealed record RestoreFinanceCommand(FinanceRestoreRequest Input) : IRequest<Snapshot>, IAuthenticatedRequest;

public sealed class RestoreFinanceCommandHandler(IFinanceRepository repository, ICurrentUser currentUser)
    : IRequestHandler<RestoreFinanceCommand, Snapshot>
{
    public Task<Snapshot> Handle(RestoreFinanceCommand request, CancellationToken cancellationToken) =>
        repository.RestoreAsync(currentUser.RequireId(), FinanceRestoreRules.Prepare(request.Input.Records), cancellationToken);
}
