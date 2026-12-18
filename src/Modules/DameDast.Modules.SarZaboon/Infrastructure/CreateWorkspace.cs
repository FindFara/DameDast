using DameDast.PlatformPersistence;
using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.EntityFrameworkCore.Migrations;

namespace DameDast.Modules.SarZaboon;

[DbContext(typeof(SarZaboonDbContext))]
[Migration("20261220000100_CreateWorkspace")]
public sealed class CreateWorkspace : WorkspaceMigration
{
    public CreateWorkspace() : base(ModuleRegistration.Schema) { }
}
