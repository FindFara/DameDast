using DameDast.PlatformPersistence;
using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.EntityFrameworkCore.Migrations;

namespace DameDast.Modules.DastPor;

[DbContext(typeof(DastPorDbContext))]
[Migration("20261220000100_CreateWorkspace")]
public sealed class CreateWorkspace : WorkspaceMigration
{
    public CreateWorkspace() : base(ModuleRegistration.Schema) { }
}
