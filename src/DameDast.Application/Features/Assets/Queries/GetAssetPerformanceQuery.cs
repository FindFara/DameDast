using MediatR;
using DameDast.Application.Interfaces.Assets;
using DameDast.Application.Interfaces.Common;
using DameDast.Application.Interfaces.FinanceRecords;
using DameDast.Application.Interfaces.Sessions;
using DameDast.Common;
using DameDast.Domain;
using System.Globalization;
namespace DameDast.Application.Features.Assets.Queries;
public sealed record GetAssetPerformanceQuery(Guid Id) : IRequest<AssetGain>, IAuthenticatedRequest;
public sealed class GetAssetPerformanceQueryHandler(IFinanceService finance, IAssetPerformanceService performance,
    ICurrentUser user, TimeProvider clock) : IRequestHandler<GetAssetPerformanceQuery, AssetGain>
{
    public async Task<AssetGain> Handle(GetAssetPerformanceQuery request, CancellationToken cancellationToken)
    {
        var snapshot = await finance.ReadAsync(user.RequireId(), cancellationToken);
        var record = snapshot.Records.FirstOrDefault(x => x.Id == request.Id && !x.Deleted && x.Kind == "assetPosition")
            ?? throw new FinanceException("Asset not found.");
        var position = FinanceRules.Read<AssetPosition>(record.Data);
        var today = clock.TehranToday();
        var valuation = position.Valuations.Where(x => x.Date <= today).OrderByDescending(x => x.Date).FirstOrDefault();
        var imported = position.Imported is { Present: true } holding ? holding : null;
        var asOf = valuation?.Date ?? (imported is null ? today : DateOnly.FromDateTime(imported.ObservedAt.ToOffset(TimeSpan.FromHours(3.5)).DateTime));
        decimal? value = valuation is not null ? AssetRules.Number(valuation.ValueToman, 2)
            : imported?.ValueToman is { } captured ? decimal.Parse(captured, NumberStyles.AllowDecimalPoint, CultureInfo.InvariantCulture) : null;
        decimal? quantity = imported?.Quantity is { } amount ? decimal.Parse(amount, NumberStyles.AllowDecimalPoint, CultureInfo.InvariantCulture) : null;
        return performance.Calculate(position, asOf, value, quantity);
    }
}
