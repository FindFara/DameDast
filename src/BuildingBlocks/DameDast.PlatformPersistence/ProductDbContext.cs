using DameDast.PlatformPersistence;
using Microsoft.EntityFrameworkCore;

namespace DameDast.PlatformPersistence;

public abstract class ProductDbContext(DbContextOptions options) : DbContext(options)
{
    protected abstract string Schema { get; }
    internal DbSet<StoredRecord> Records => Set<StoredRecord>();
    internal DbSet<WorkspaceRow> Workspaces => Set<WorkspaceRow>();
    internal DbSet<WidgetRow> WidgetInstances => Set<WidgetRow>();

    protected override void OnModelCreating(ModelBuilder model)
    {
        model.HasDefaultSchema(Schema);
        model.Entity<StoredRecord>(entity =>
        {
            entity.ToTable("Records");
            entity.HasKey(x => new { x.UserId, x.Id });
            entity.Property(x => x.UserId).HasMaxLength(256);
            entity.Property(x => x.Kind).HasMaxLength(64);
            entity.Property(x => x.Data).HasColumnType("jsonb");
            entity.HasIndex(x => new { x.UserId, x.Kind, x.Deleted });
        });
        model.Entity<WorkspaceRow>(entity =>
        {
            entity.ToTable("Workspaces");
            entity.HasKey(x => x.Id);
            entity.HasIndex(x => x.UserId).IsUnique();
            entity.Property(x => x.UserId).HasMaxLength(256);
            entity.Property(x => x.Revision).IsConcurrencyToken();
            entity.HasMany(x => x.Widgets).WithOne().HasForeignKey(x => x.WorkspaceId);
        });
        model.Entity<WidgetRow>(entity =>
        {
            entity.ToTable("WidgetInstances");
            entity.HasKey(x => new { x.WorkspaceId, x.Id });
            entity.Property(x => x.WidgetKey).HasMaxLength(100);
            entity.Property(x => x.ConfigurationJson).HasColumnType("jsonb");
        });
        DatabaseStorage.ApplySqliteModel(model, this, Schema);
    }
}

internal sealed class WorkspaceRow
{
    public Guid Id { get; init; }
    public required string UserId { get; init; }
    public long Revision { get; set; }
    public DateTimeOffset CreatedAt { get; init; }
    public DateTimeOffset UpdatedAt { get; set; }
    public List<WidgetRow> Widgets { get; } = [];
}

internal sealed class WidgetRow
{
    public Guid Id { get; init; }
    public Guid WorkspaceId { get; init; }
    public required string WidgetKey { get; init; }
    public int PositionX { get; init; }
    public int PositionY { get; init; }
    public int Width { get; init; }
    public int Height { get; init; }
    public string? ConfigurationJson { get; init; }
    public DateTimeOffset CreatedAt { get; init; }
    public DateTimeOffset UpdatedAt { get; init; }
}
