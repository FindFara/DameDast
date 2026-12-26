using DameDast.PlatformPersistence;
using Microsoft.EntityFrameworkCore;

namespace DameDast.Infrastructure;

public sealed class FinanceDb(DbContextOptions<FinanceDb> options) : DbContext(options)
{
    public DbSet<AppUser> Users => Set<AppUser>();
    public DbSet<AppRole> Roles => Set<AppRole>();
    public DbSet<AppUserRole> UserRoles => Set<AppUserRole>();
    public DbSet<PageViewDaily> PageViews => Set<PageViewDaily>();

    public DbSet<LedgerRow> Ledgers => Set<LedgerRow>();
    public DbSet<FinanceRecordRow> FinanceRecords => Set<FinanceRecordRow>();
    public DbSet<Receipt> Receipts => Set<Receipt>();
    public DbSet<DeviceSubscription> Subscriptions => Set<DeviceSubscription>();
    public DbSet<ReminderReceipt> ReminderReceipts => Set<ReminderReceipt>();
    public DbSet<MarketSample> MarketSamples => Set<MarketSample>();
    public DbSet<MarketSymbolRequest> MarketSymbolRequests => Set<MarketSymbolRequest>();

    public DbSet<WhiteboardRow> Whiteboards => Set<WhiteboardRow>();
    public DbSet<WhiteboardOperation> WhiteboardOperations => Set<WhiteboardOperation>();
    public DbSet<WhiteboardShare> WhiteboardShares => Set<WhiteboardShare>();
    public DbSet<WhiteboardLibrary> WhiteboardLibraries => Set<WhiteboardLibrary>();

    protected override void OnModelCreating(ModelBuilder model)
    {
        model.ApplyConfigurationsFromAssembly(typeof(FinanceDb).Assembly);
        model.ApplyConfigurationsFromAssembly(typeof(AppUser).Assembly);
        model.ApplyConfigurationsFromAssembly(typeof(MarketSample).Assembly);
        model.ApplyConfigurationsFromAssembly(typeof(WhiteboardRow).Assembly);
        model.Entity<MarketSymbolRequest>().HasOne<AppUser>().WithMany().HasForeignKey(x => x.UserId).OnDelete(DeleteBehavior.Cascade);
        DatabaseStorage.ApplySqliteModel(model, this);
    }
}
