using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.EntityFrameworkCore.Migrations;

namespace DameDast.Modules.DastPor;

[DbContext(typeof(DastPorDbContext))]
[Migration("20261220000200_MoveMarketData")]
public sealed class MoveMarketData : Migration
{
    protected override void Up(MigrationBuilder migration)
    {
        migration.Sql("""
            ALTER TABLE public."MarketSymbolRequests" DROP CONSTRAINT "FK_MarketSymbolRequests_Users_UserId";
            ALTER TABLE public."MarketSymbolRequests" SET SCHEMA dastpor;
            ALTER TABLE public."MarketSamples" SET SCHEMA dastpor;
            CREATE VIEW public."MarketSymbolRequests" AS SELECT * FROM dastpor."MarketSymbolRequests";
            CREATE VIEW public."MarketSamples" AS SELECT * FROM dastpor."MarketSamples";
            """);
    }

    protected override void Down(MigrationBuilder migration) =>
        throw new NotSupportedException("Restore a backup to roll back market storage.");
}
