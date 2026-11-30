using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.EntityFrameworkCore.Migrations;

namespace DameDast.Infrastructure.Migrations;

[DbContext(typeof(FinanceDb))]
[Migration("20261130000100_MarketSymbolRequests")]
public sealed partial class MarketSymbolRequests : Migration
{
    protected override void Up(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.CreateTable("MarketSymbolRequests", columns: table => new
        {
            Id = table.Column<Guid>(type: "uuid", nullable: false),
            UserId = table.Column<string>(type: "character varying(256)", maxLength: 256, nullable: false),
            Symbol = table.Column<string>(type: "character varying(120)", maxLength: 120, nullable: false),
            NormalizedSymbol = table.Column<string>(type: "character varying(120)", maxLength: 120, nullable: false),
            Category = table.Column<string>(type: "character varying(16)", maxLength: 16, nullable: false),
            Details = table.Column<string>(type: "character varying(1000)", maxLength: 1000, nullable: false),
            CreatedAt = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false)
        }, constraints: table =>
        {
            table.PrimaryKey("PK_MarketSymbolRequests", x => x.Id);
            table.ForeignKey("FK_MarketSymbolRequests_Users_UserId", x => x.UserId, "Users", "Id", onDelete: ReferentialAction.Cascade);
        });
        migrationBuilder.CreateIndex("IX_MarketSymbolRequests_UserId_NormalizedSymbol", "MarketSymbolRequests", new[] { "UserId", "NormalizedSymbol" }, unique: true);
        migrationBuilder.CreateIndex("IX_MarketSymbolRequests_CreatedAt_Id", "MarketSymbolRequests", new[] { "CreatedAt", "Id" });
    }

    protected override void Down(MigrationBuilder migrationBuilder) => migrationBuilder.DropTable("MarketSymbolRequests");
}
