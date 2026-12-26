using DameDast.PlatformPersistence;
using DameDast.Contracts;
using DameDast.Modules.DastPor;
using DameDast.Application.Features.Market;
using DameDast.Application.Interfaces.Market;
using Microsoft.EntityFrameworkCore;

namespace DameDast.Infrastructure.Persistence.Repositories;

public sealed class MarketSymbolRequestRepository(IDbContextFactory<DastPorDbContext> factory, TimeProvider time, IUserNames names) : IMarketSymbolRequestRepository
{
    public async Task<SymbolRequestReceipt> SubmitAsync(string userId, SymbolRequestInput input, CancellationToken cancellationToken)
    {
        await using var db = await factory.CreateDbContextAsync(cancellationToken);
        var normalized = input.Symbol.Replace('ي', 'ی').Replace('ك', 'ک').ToUpperInvariant();
        var id = Guid.NewGuid();
        var createdAt = time.GetUtcNow();
        await db.ExecuteStoreSqlAsync($"""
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
        var requests = await db.MarketSymbolRequests.AsNoTracking().OrderByDescending(x => x.CreatedAt)
            .ThenByDescending(x => x.Id).Skip((page - 1) * pageSize).Take(pageSize).ToArrayAsync(cancellationToken);
        var users = await names.ReadAsync(requests.Select(x => x.UserId).Distinct().ToArray(), cancellationToken);
        var items = requests.Select(x => new SymbolRequestItem(x.Id, x.Symbol, x.Category, x.Details,
            users.GetValueOrDefault(x.UserId) ?? x.UserId, x.CreatedAt)).ToArray();
        return new(items, page, pageSize, total);
    }
}
