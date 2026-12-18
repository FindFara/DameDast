using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.EntityFrameworkCore.Migrations;

namespace DameDast.Modules.SarOSamoon;

[DbContext(typeof(SarOSamoonDbContext))]
[Migration("20261220000300_MoveLegacyWhiteboards")]
public sealed class MoveLegacyWhiteboards : Migration
{
    private static readonly string[] Tables = ["Whiteboards", "WhiteboardOperations", "WhiteboardShares", "WhiteboardLibraries"];

    protected override void Up(MigrationBuilder migration)
    {
        foreach (var table in Tables)
            migration.Sql($"""
                ALTER TABLE public."{table}" SET SCHEMA sarosamoon;
                CREATE VIEW public."{table}" AS SELECT * FROM sarosamoon."{table}";
                """);
    }

    protected override void Down(MigrationBuilder migration) =>
        throw new NotSupportedException("Restore a backup to roll back whiteboard storage.");
}
