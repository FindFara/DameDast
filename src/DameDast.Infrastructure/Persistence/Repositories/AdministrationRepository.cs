using Microsoft.EntityFrameworkCore;

namespace DameDast.Infrastructure.Persistence.Repositories;

// Retained for legacy migration tools and tests that open the old schema.
public sealed class AdministrationRepository(IDbContextFactory<FinanceDb> factory, TimeProvider time) : AdministrationRepository<FinanceDb>(factory, time);
