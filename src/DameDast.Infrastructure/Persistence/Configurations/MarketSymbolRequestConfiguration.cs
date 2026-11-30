using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace DameDast.Infrastructure.Persistence.Configurations;

internal sealed class MarketSymbolRequestConfiguration : IEntityTypeConfiguration<MarketSymbolRequest>
{
    public void Configure(EntityTypeBuilder<MarketSymbolRequest> entity)
    {
        entity.ToTable("MarketSymbolRequests");
        entity.HasKey(x => x.Id);
        entity.Property(x => x.Id).ValueGeneratedNever();
        entity.Property(x => x.UserId).HasMaxLength(256);
        entity.Property(x => x.Symbol).HasMaxLength(120);
        entity.Property(x => x.NormalizedSymbol).HasMaxLength(120);
        entity.Property(x => x.Category).HasMaxLength(16);
        entity.Property(x => x.Details).HasMaxLength(1000);
        entity.HasIndex(x => new { x.UserId, x.NormalizedSymbol }).IsUnique();
        entity.HasIndex(x => new { x.CreatedAt, x.Id });
        entity.HasOne<AppUser>().WithMany().HasForeignKey(x => x.UserId).OnDelete(DeleteBehavior.Cascade);
    }
}
