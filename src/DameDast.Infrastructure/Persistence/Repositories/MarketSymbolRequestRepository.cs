using DameDast.Application.Features.Market;
using DameDast.Application.Interfaces.Market;
using Microsoft.EntityFrameworkCore;

namespace DameDast.Infrastructure.Persistence.Repositories;

public sealed class MarketSymbolRequestRepository(IDbContextFactory<FinanceDb> factory, TimeProvider time) : IMarketSymbolRequestRepository
{
    public async Task<SymbolRequestReceipt> SubmitAsync(string userId, SymbolRequestInput input, CancellationToken cancellationToken)
    {
        await using var db = await factory.CreateDbContextAsync(cancellationToken);
        var normalized = input.Symbol.Replace('ي', 'ی').Replace('ك', 'ک').ToUpperInvariant();
        var id = Guid.NewGuid();
        var createdAt = time.GetUtcNow();
        await db.Database.ExecuteSqlInterpolatedAsync($"""
            INSERT INTO "MarketSymbolRequests" ("Id", "UserId", "Symbol", "NormalizedSymbol", "Category", "Details", "CreatedAt")
            VALUES ({id}, {userId}, {input.Symbol}, {normalized}, {input.Category}, {input.Details ?? ""}, {createdAt})
            ON CONFLICT ("UserId", "NormalizedSymbol") DO NOTHING
            """, cancellationToken);
        var savedId = await db.MarketSymbolRequests.Where(x => x.UserId == userId && x.NormalizedSymbol == normalized)
            .Select(x => x.Id).SingleAsync(cancellationToken);
        return new(savedId);
    }

    public async Task<SymbolRequestPage> ReadAsync(int page, CancellationToken cancellationToken)
    {
        const int pageSize = 50;
        await using var db = await factory.CreateDbContextAsync(cancellationToken);
        var total = await db.MarketSymbolRequests.CountAsync(cancellationToken);
        var items = await (from request in db.MarketSymbolRequests.AsNoTracking()
            join user in db.Users on request.UserId equals user.Id
            orderby request.CreatedAt descending, request.Id descending
            select new SymbolRequestItem(request.Id, request.Symbol, request.Category, request.Details, user.Name, request.CreatedAt))
            .Skip((page - 1) * pageSize).Take(pageSize).ToArrayAsync(cancellationToken);
        return new(items, page, pageSize, total);
    }
}
