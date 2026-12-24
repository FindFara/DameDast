using DameDast.PlatformPersistence;
using DameDast.Infrastructure;
using Microsoft.EntityFrameworkCore;

namespace DameDast.Modules.Identity;

public sealed class IdentityDbContext(DbContextOptions<IdentityDbContext> options) : DbContext(options)
{
    public DbSet<AppUser> Users => Set<AppUser>();
    public DbSet<AppRole> Roles => Set<AppRole>();
    public DbSet<AppUserRole> UserRoles => Set<AppUserRole>();
    public DbSet<PageViewDaily> PageViews => Set<PageViewDaily>();
    public DbSet<DeviceSubscription> Subscriptions => Set<DeviceSubscription>();
    public DbSet<ReminderReceipt> ReminderReceipts => Set<ReminderReceipt>();
    internal DbSet<DisabledApplication> DisabledApplications => Set<DisabledApplication>();

    protected override void OnModelCreating(ModelBuilder model)
    {
        model.HasDefaultSchema(ModuleRegistration.Schema);
        model.ApplyConfigurationsFromAssembly(typeof(IdentityDbContext).Assembly);
        model.Entity<DisabledApplication>(entity =>
        {
            entity.ToTable("DisabledApplications");
            entity.HasKey(x => new { x.UserId, x.Product });
            entity.Property(x => x.UserId).HasMaxLength(256);
            entity.Property(x => x.Product).HasMaxLength(32);
        });
        DatabaseStorage.ApplySqliteModel(model, this, ModuleRegistration.Schema);
    }
}

internal sealed record DisabledApplication(string UserId, string Product);
