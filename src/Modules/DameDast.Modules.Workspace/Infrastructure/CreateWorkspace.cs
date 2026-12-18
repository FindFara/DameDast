using DameDast.PlatformPersistence;
using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.EntityFrameworkCore.Migrations;

namespace DameDast.Modules.Workspace;

[DbContext(typeof(WorkspaceDbContext))]
[Migration("20261220000100_CreateWorkspace")]
public sealed class CreateWorkspace : WorkspaceMigration
{
    public CreateWorkspace() : base(ModuleRegistration.Schema) { }
}
