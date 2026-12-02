using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.EntityFrameworkCore.Migrations;

namespace DameDast.Infrastructure.Migrations;

[DbContext(typeof(FinanceDb))]
[Migration("20261202000100_AccountPassword")]
public sealed class AccountPassword : Migration
{
    protected override void Up(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.AddColumn<string>("LoginName", "Users", maxLength: 48, nullable: true);
        migrationBuilder.AddColumn<string>("PasswordHash", "Users", nullable: true);
        migrationBuilder.CreateIndex("IX_Users_LoginName", "Users", "LoginName", unique: true);
    }

    protected override void Down(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.DropIndex("IX_Users_LoginName", "Users");
        migrationBuilder.DropColumn("LoginName", "Users");
        migrationBuilder.DropColumn("PasswordHash", "Users");
    }
}
