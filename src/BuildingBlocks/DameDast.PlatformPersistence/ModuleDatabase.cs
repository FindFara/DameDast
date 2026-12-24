using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using DameDast.WorkspaceEngine;

namespace DameDast.PlatformPersistence;

public interface IModuleDatabase
{
    Task MigrateAsync(CancellationToken ct);
}

internal sealed class ModuleDatabase<T>(IDbContextFactory<T> factory) : IModuleDatabase where T : DbContext
{
    public async Task MigrateAsync(CancellationToken ct)
    {
        await using var db = await factory.CreateDbContextAsync(ct);
        await DatabaseStorage.InitializeAsync(db, ct);
    }
}

public static class ModuleDatabase
{
    public static void RegisterDatabase<T>(this IServiceCollection services, Func<IServiceProvider, string> connection, string schema) where T : DbContext
    {
        services.AddDbContextFactory<T>((provider, options) =>
        {
            if (DatabaseStorage.IsSqlite(provider.GetRequiredService<Microsoft.Extensions.Configuration.IConfiguration>()))
                options.UseSqlite(connection(provider));
            else
                options.UseNpgsql(new Npgsql.NpgsqlConnectionStringBuilder(connection(provider)) { SearchPath = schema + ",public" }.ConnectionString,
                    postgres => postgres.MigrationsHistoryTable("__EFMigrationsHistory", schema));
        });
        services.AddSingleton<IModuleDatabase, ModuleDatabase<T>>();
    }

    public static void RegisterWorkspace<T, TWidgets>(this IServiceCollection services, Func<IServiceProvider, string> connection, string schema, string module)
        where T : ProductDbContext where TWidgets : class, IWidgetProvider
    {
        services.RegisterDatabase<T>(connection, schema);
        services.AddSingleton<IWidgetProvider, TWidgets>();
        services.AddSingleton<IWorkspaceStore>(p => new WorkspaceStore<T>(p.GetRequiredService<IDbContextFactory<T>>(),
            p.GetRequiredService<WidgetRegistry>(), p.GetRequiredService<TimeProvider>(), module, p.GetService<ILegacyLayoutSource>()));
    }
}
