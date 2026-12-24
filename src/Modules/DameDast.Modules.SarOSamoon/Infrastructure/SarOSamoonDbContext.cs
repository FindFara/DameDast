using DameDast.Infrastructure;
using DameDast.Modules.SarOSamoon.Features.RoozBeRooz;
using DameDast.PlatformPersistence;
using Microsoft.EntityFrameworkCore;

namespace DameDast.Modules.SarOSamoon;

public sealed class SarOSamoonDbContext(DbContextOptions<SarOSamoonDbContext> options) : ProductDbContext(options)
{
    public DbSet<WhiteboardRow> Whiteboards => Set<WhiteboardRow>();
    public DbSet<WhiteboardOperation> WhiteboardOperations => Set<WhiteboardOperation>();
    public DbSet<WhiteboardShare> WhiteboardShares => Set<WhiteboardShare>();
    public DbSet<WhiteboardLibrary> WhiteboardLibraries => Set<WhiteboardLibrary>();
    internal DbSet<Routine> Routines => Set<Routine>();
    internal DbSet<RoutineLog> RoutineLogs => Set<RoutineLog>();

    protected override void OnModelCreating(ModelBuilder model)
    {
        base.OnModelCreating(model);
        model.ApplyConfigurationsFromAssembly(typeof(SarOSamoonDbContext).Assembly);
        model.Entity<Routine>(entity =>
        {
            entity.ToTable("Routines");
            entity.HasKey(x => x.Id);
            entity.HasIndex(x => x.UserId);
            entity.Property(x => x.UserId).HasMaxLength(256);
            entity.Property(x => x.SettingsJson).HasColumnType("jsonb");
        });
        model.Entity<RoutineLog>(entity =>
        {
            entity.ToTable("RoutineLogs");
            entity.HasKey(x => new { x.RoutineId, x.Date });
            entity.HasOne<Routine>().WithMany().HasForeignKey(x => x.RoutineId);
            entity.Property(x => x.Value).HasPrecision(18, 6);
            entity.Property(x => x.Target).HasPrecision(18, 6);
        });
        DatabaseStorage.ApplySqliteModel(model, this, Schema);
    }

    protected override string Schema => ModuleRegistration.Schema;
}
