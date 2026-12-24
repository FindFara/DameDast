using DameDast.Contracts;
using DameDast.Infrastructure.Persistence;
using DameDast.Modules.DastPor;
using DameDast.Modules.Identity;
using DameDast.Modules.SarOSamoon;
using DameDast.Modules.SarZaboon;
using DameDast.Modules.Workspace;
using DameDast.PlatformPersistence;
using DameDast.WorkspaceEngine;

namespace DameDast.Web;

internal static class PlatformRegistration
{
    internal static IServiceCollection AddPlatform(this IServiceCollection services)
    {
        static string Connection(IServiceProvider provider)
        {
            var configuration = provider.GetRequiredService<IConfiguration>();
            return DatabaseStorage.IsSqlite(configuration) ? DatabaseStorage.SqliteConnectionString(configuration)
                : PostgreSqlConfiguration.ReadConnectionString(configuration);
        }
        return services.AddSingleton<ApplicationRegistry>()
            .AddSingleton<WidgetRegistry>()
            .AddIdentityModule(Connection)
            .AddWorkspaceModule(Connection)
            .AddDastPorModule(Connection)
            .AddSarOSamoonModule(Connection)
            .AddSarZaboonModule(Connection)
            .AddModularRecordSync();
    }

    internal static async Task MigratePlatformAsync(this IServiceProvider services, CancellationToken ct)
    {
        foreach (var database in services.GetServices<IModuleDatabase>())
            await database.MigrateAsync(ct);
        await services.ImportLegacyRecordsAsync(ct);
    }
}
