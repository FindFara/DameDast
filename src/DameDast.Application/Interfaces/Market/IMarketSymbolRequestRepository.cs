using DameDast.Application.Features.Market;

namespace DameDast.Application.Interfaces.Market;

public interface IMarketSymbolRequestRepository
{
    Task<SymbolRequestReceipt> SubmitAsync(string userId, SymbolRequestInput input, CancellationToken cancellationToken);
    Task<SymbolRequestPage> ReadAsync(int page, CancellationToken cancellationToken);
}
