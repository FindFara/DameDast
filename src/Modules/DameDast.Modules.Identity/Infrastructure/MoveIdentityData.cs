using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.EntityFrameworkCore.Migrations;

namespace DameDast.Modules.Identity;

[DbContext(typeof(IdentityDbContext))]
[Migration("20261220000200_MoveIdentityData")]
public sealed class MoveIdentityData : Migration
{
    private static readonly string[] Tables = ["Users", "Roles", "UserRoles", "PageViews", "Subscriptions", "ReminderReceipts"];

    protected override void Up(MigrationBuilder migration)
    {
        foreach (var table in Tables)
            migration.Sql($"""
                ALTER TABLE public."{table}" SET SCHEMA identity;
                CREATE VIEW public."{table}" AS SELECT * FROM identity."{table}";
                """);
    }

    protected override void Down(MigrationBuilder migration) =>
        throw new NotSupportedException("Restore the database backup for a rollback that preserves identity.");
}
