using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.EntityFrameworkCore.Migrations;

namespace DameDast.Modules.SarOSamoon;

[DbContext(typeof(SarOSamoonDbContext))]
[Migration("20261220000200_CreateRoutines")]
public sealed class CreateRoutines : Migration
{
    protected override void Up(MigrationBuilder migration)
    {
        const string schema = ModuleRegistration.Schema;
        migration.CreateTable("Routines", schema: schema, columns: table => new
        {
            Id = table.Column<Guid>(nullable: false),
            UserId = table.Column<string>(maxLength: 256, nullable: false),
            SettingsJson = table.Column<string>(type: "jsonb", nullable: false),
            IsArchived = table.Column<bool>(nullable: false)
        }, constraints: table => table.PrimaryKey("PK_Routines", x => x.Id));
        migration.CreateIndex("IX_Routines_UserId", "Routines", "UserId", schema: schema);
        migration.CreateTable("RoutineLogs", schema: schema, columns: table => new
        {
            RoutineId = table.Column<Guid>(nullable: false),
            Date = table.Column<DateOnly>(nullable: false),
            State = table.Column<int>(nullable: false),
            Value = table.Column<decimal>(nullable: true, precision: 18, scale: 6),
            Time = table.Column<TimeOnly>(nullable: true),
            Text = table.Column<string>(nullable: true),
            Target = table.Column<decimal>(nullable: true, precision: 18, scale: 6),
            Completed = table.Column<bool>(nullable: false)
        }, constraints: table =>
        {
            table.PrimaryKey("PK_RoutineLogs", x => new { x.RoutineId, x.Date });
            table.ForeignKey("FK_RoutineLogs_Routines_RoutineId", x => x.RoutineId, "Routines", "Id",
                principalSchema: schema, onDelete: ReferentialAction.Cascade);
        });
    }

    protected override void Down(MigrationBuilder migration) =>
        throw new NotSupportedException("Restore a backup to roll back routine storage.");
}
