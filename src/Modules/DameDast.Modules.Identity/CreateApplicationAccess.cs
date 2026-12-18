using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.EntityFrameworkCore.Migrations;

namespace DameDast.Modules.Identity;

[DbContext(typeof(IdentityDbContext))]
[Migration("20261220000100_CreateApplicationAccess")]
public sealed class CreateApplicationAccess : Migration
{
    protected override void Up(MigrationBuilder migration)
    {
        migration.EnsureSchema(ModuleRegistration.Schema);
        migration.CreateTable("DisabledApplications", schema: ModuleRegistration.Schema, columns: table => new
        {
            UserId = table.Column<string>(maxLength: 256, nullable: false),
            Product = table.Column<string>(maxLength: 32, nullable: false)
        }, constraints: table => table.PrimaryKey("PK_DisabledApplications", x => new { x.UserId, x.Product }));
    }

    protected override void Down(MigrationBuilder migration) =>
        throw new NotSupportedException("Restore the database backup for a rollback that preserves application preferences.");
}
