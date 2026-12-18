using Microsoft.EntityFrameworkCore;

namespace DameDast.Infrastructure.Persistence.Repositories;

public sealed class MarketSampleRepository(IDbContextFactory<FinanceDb> factory) : MarketSampleRepository<FinanceDb>(factory);
