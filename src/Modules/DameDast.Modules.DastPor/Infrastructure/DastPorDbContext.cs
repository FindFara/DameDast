using DameDast.Infrastructure;
using DameDast.PlatformPersistence;
using Microsoft.EntityFrameworkCore;

namespace DameDast.Modules.DastPor;

public sealed class DastPorDbContext(DbContextOptions<DastPorDbContext> options) : ProductDbContext(options)
{
    public DbSet<MarketSample> MarketSamples => Set<MarketSample>();
    public DbSet<MarketSymbolRequest> MarketSymbolRequests => Set<MarketSymbolRequest>();

    protected override void OnModelCreating(ModelBuilder model)
    {
        base.OnModelCreating(model);
        model.ApplyConfigurationsFromAssembly(typeof(DastPorDbContext).Assembly);
        DatabaseStorage.ApplySqliteModel(model, this, Schema);
    }

    protected override string Schema => ModuleRegistration.Schema;
}
