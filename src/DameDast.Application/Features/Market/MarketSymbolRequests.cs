using DameDast.Application.Features.Administration;
using DameDast.Application.Interfaces.Common;
using DameDast.Application.Interfaces.Market;
using DameDast.Application.Interfaces.Sessions;
using DameDast.Domain;
using MediatR;

namespace DameDast.Application.Features.Market;

public sealed record SymbolRequestInput(string Symbol, string Category, string? Details);
public sealed record SymbolRequestReceipt(Guid Id);
public sealed record SymbolRequestItem(Guid Id, string Symbol, string Category, string Details, string UserName, DateTimeOffset CreatedAt);
public sealed record SymbolRequestPage(IReadOnlyList<SymbolRequestItem> Items, int Page, int PageSize, int Total);
public sealed record RequestMarketSymbolCommand(SymbolRequestInput Input) : IRequest<SymbolRequestReceipt>, IAuthenticatedRequest;
public sealed record GetMarketSymbolRequestsQuery(int Page = 1) : IRequest<SymbolRequestPage>, IAdminRequest;

public sealed class MarketSymbolRequestHandlers(IMarketSymbolRequestRepository repository, ICurrentUser user) :
    IRequestHandler<RequestMarketSymbolCommand, SymbolRequestReceipt>,
    IRequestHandler<GetMarketSymbolRequestsQuery, SymbolRequestPage>
{
    public Task<SymbolRequestReceipt> Handle(RequestMarketSymbolCommand request, CancellationToken cancellationToken) =>
        repository.SubmitAsync(user.RequireId(), Normalize(request.Input), cancellationToken);

    public Task<SymbolRequestPage> Handle(GetMarketSymbolRequestsQuery request, CancellationToken cancellationToken) =>
        repository.ReadAsync(Math.Clamp(request.Page, 1, 10000), cancellationToken);

    private static SymbolRequestInput Normalize(SymbolRequestInput input)
    {
        var symbol = input.Symbol?.Trim() ?? "";
        var details = input.Details?.Trim() ?? "";
        if (symbol.Length is < 1 or > 120 || symbol.Any(char.IsControl))
            throw new FinanceException("Enter a symbol or name between 1 and 120 characters.");
        if (input.Category is not ("crypto" or "metals" or "fx" or "funds" or "stocks" or "other"))
            throw new FinanceException("Choose a market category.");
        if (details.Length > 1000)
            throw new FinanceException("Keep the request details within 1000 characters.");
        if (Models.MarketCatalog.Instruments.Any(i => i.Symbol.Equals(symbol, StringComparison.OrdinalIgnoreCase)
            || i.Name.Equals(symbol, StringComparison.OrdinalIgnoreCase) || i.NameFa == symbol))
            throw new FinanceException("This instrument is already in the market.");
        return new(symbol, input.Category, details);
    }
}
