using DameDast.PlatformPersistence;
using Microsoft.EntityFrameworkCore;

namespace DameDast.Modules.Workspace;

public sealed class WorkspaceDbContext(DbContextOptions<WorkspaceDbContext> options) : ProductDbContext(options)
{
    protected override string Schema => ModuleRegistration.Schema;
}
