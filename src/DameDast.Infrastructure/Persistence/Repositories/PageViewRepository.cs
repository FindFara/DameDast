using Microsoft.EntityFrameworkCore;

namespace DameDast.Infrastructure.Persistence.Repositories;

// Retained for legacy migration tools and tests that open the old schema.
public sealed class PageViewRepository(IDbContextFactory<FinanceDb> factory) : PageViewRepository<FinanceDb>(factory);
