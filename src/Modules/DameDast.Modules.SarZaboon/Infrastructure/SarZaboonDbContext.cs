using DameDast.PlatformPersistence;
using Microsoft.EntityFrameworkCore;

namespace DameDast.Modules.SarZaboon;

public sealed class SarZaboonDbContext(DbContextOptions<SarZaboonDbContext> options) : ProductDbContext(options)
{
    protected override string Schema => ModuleRegistration.Schema;
}
