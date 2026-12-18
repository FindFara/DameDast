using Microsoft.EntityFrameworkCore.Migrations;

namespace DameDast.PlatformPersistence;

public abstract class WorkspaceMigration(string schema) : Migration
{
    protected override void Up(MigrationBuilder migration)
    {
        migration.EnsureSchema(schema);
        migration.CreateTable("Records", schema: schema, columns: table => new
        {
            UserId = table.Column<string>(maxLength: 256, nullable: false),
            Id = table.Column<Guid>(nullable: false),
            Kind = table.Column<string>(maxLength: 64, nullable: false),
            Version = table.Column<long>(nullable: false),
            Deleted = table.Column<bool>(nullable: false),
            SortOrder = table.Column<long>(nullable: false),
            Data = table.Column<string>(type: "jsonb", nullable: false)
        }, constraints: table => table.PrimaryKey("PK_Records", x => new { x.UserId, x.Id }));
        migration.CreateIndex("IX_Records_UserId_Kind_Deleted", "Records", ["UserId", "Kind", "Deleted"], schema: schema);

        migration.CreateTable("Workspaces", schema: schema, columns: table => new
        {
            Id = table.Column<Guid>(nullable: false),
            UserId = table.Column<string>(maxLength: 256, nullable: false),
            Revision = table.Column<long>(nullable: false),
            CreatedAt = table.Column<DateTimeOffset>(nullable: false),
            UpdatedAt = table.Column<DateTimeOffset>(nullable: false)
        }, constraints: table => table.PrimaryKey("PK_Workspaces", x => x.Id));
        migration.CreateIndex("IX_Workspaces_UserId", "Workspaces", "UserId", schema: schema, unique: true);
        migration.CreateTable("WidgetInstances", schema: schema, columns: table => new
        {
            Id = table.Column<Guid>(nullable: false),
            WorkspaceId = table.Column<Guid>(nullable: false),
            WidgetKey = table.Column<string>(maxLength: 100, nullable: false),
            PositionX = table.Column<int>(nullable: false),
            PositionY = table.Column<int>(nullable: false),
            Width = table.Column<int>(nullable: false),
            Height = table.Column<int>(nullable: false),
            ConfigurationJson = table.Column<string>(type: "jsonb", nullable: true),
            CreatedAt = table.Column<DateTimeOffset>(nullable: false),
            UpdatedAt = table.Column<DateTimeOffset>(nullable: false)
        }, constraints: table =>
        {
            table.PrimaryKey("PK_WidgetInstances", x => new { x.WorkspaceId, x.Id });
            table.ForeignKey("FK_WidgetInstances_Workspaces_WorkspaceId", x => x.WorkspaceId,
                "Workspaces", "Id", principalSchema: schema, onDelete: ReferentialAction.Cascade);
        });
    }

    protected override void Down(MigrationBuilder migration) =>
        throw new NotSupportedException("Restore the database backup for a rollback that preserves layouts.");
}
