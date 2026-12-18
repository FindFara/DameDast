using DameDast.PlatformPersistence;
using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.EntityFrameworkCore.Migrations;

namespace DameDast.Modules.SarOSamoon;

[DbContext(typeof(SarOSamoonDbContext))]
[Migration("20261220000100_CreateWorkspace")]
public sealed class CreateWorkspace : WorkspaceMigration
{
    public CreateWorkspace() : base(ModuleRegistration.Schema) { }
}
