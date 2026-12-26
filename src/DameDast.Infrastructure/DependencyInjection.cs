using DameDast.Modules.Identity;
using DameDast.PlatformPersistence;
using Microsoft.EntityFrameworkCore;
using DameDast.Infrastructure.Persistence;
using DameDast.Application.Interfaces.Whiteboards;
using DameDast.Application.Interfaces.Common;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.DependencyInjection.Extensions;
using DameDast.Application.Interfaces.FinanceRecords;
using DameDast.Application.Interfaces.Market;
using DameDast.Application.Interfaces.Reminders;
using DameDast.Application.Interfaces.Benchmarks;
using DameDast.Infrastructure.Background;
using DameDast.Infrastructure.Persistence.Repositories;
using DameDast.Infrastructure.Services.Benchmarks;
using DameDast.Infrastructure.Services.Market;
using DameDast.Infrastructure.Services.Push;

namespace DameDast.Infrastructure;

public static class DependencyInjection
{
    private const string MarketClient = "market";
    public static IServiceCollection AddInfrastructure(this IServiceCollection services, IConfiguration configuration)
    {
        Directory.CreateDirectory(Path.Combine(configuration["Storage:DataDirectory"] ?? "data", "keys"));
        services.TryAddSingleton(TimeProvider.System);
        services.AddDbContextFactory<FinanceDb>(options =>
        {
            if (DatabaseStorage.IsSqlite(configuration))
                options.UseSqlite(DatabaseStorage.SqliteConnectionString(configuration));
            else
                options.UseNpgsql(PostgreSqlConfiguration.ReadConnectionString(configuration));
        });
        services.AddSingleton<PageViewWorker>();
        services.AddSingleton<DameDast.Application.Interfaces.Administration.IPageViewRecorder>(p => p.GetRequiredService<PageViewWorker>());
        services.AddHostedService(p => p.GetRequiredService<PageViewWorker>());
        services.AddScoped<IFinanceRepository, FinanceRepository>();
        services.AddScoped<IDatabaseHealth, PostgreSqlHealth>();
        services.AddScoped<IWhiteboardRepository, WhiteboardRepository>();
        services.AddSingleton<IPushGateway, WebPushGateway>();
        services.AddHttpClient(MarketClient, client =>
        {
            client.Timeout = TimeSpan.FromSeconds(20);
            client.MaxResponseContentBufferSize = 6_000_000;
            client.DefaultRequestHeaders.UserAgent.ParseAdd("DameDast/1.0");
        });
        services.AddSingleton<IMarketService>(provider => new MarketService(provider.GetRequiredService<IHttpClientFactory>().CreateClient(MarketClient), provider.GetRequiredService<IMarketSampleRepository>(), provider.GetRequiredService<TimeProvider>()));
        services.AddSingleton<IBenchmarkService>(provider => new BenchmarkService(provider.GetRequiredService<IHttpClientFactory>().CreateClient(MarketClient), provider.GetRequiredService<TimeProvider>()));
        services.AddHostedService<ReminderWorker>();
        return services;
    }

    public static async Task InitializeInfrastructureAsync(this IServiceProvider services, CancellationToken cancellationToken)
    {
        await using var scope = services.CreateAsyncScope();
        var db = scope.ServiceProvider.GetRequiredService<FinanceDb>();
        await DatabaseStorage.InitializeAsync(db, cancellationToken);
    }

    public static async Task InitializeRuntimeServicesAsync(this IServiceProvider services, CancellationToken cancellationToken)
    {
        await using var scope = services.CreateAsyncScope();
        var config = scope.ServiceProvider.GetRequiredService<IConfiguration>();
        var identity = scope.ServiceProvider.GetRequiredService<IdentityDbContext>();
        if (identity.Database.IsSqlite())
        {
            await identity.ExecuteStoreSqlAsync($"""
                INSERT INTO "Roles" ("Name", "NormalizedName", "IsSystem") VALUES ({"Admin"}, {"ADMIN"}, {true}) ON CONFLICT DO NOTHING
                """, cancellationToken);
            await identity.ExecuteStoreSqlAsync($"""
                INSERT INTO "Roles" ("Name", "NormalizedName", "IsSystem") VALUES ({"User"}, {"USER"}, {true}) ON CONFLICT DO NOTHING
                """, cancellationToken);
        }
        await scope.ServiceProvider.GetRequiredService<AdministrationRepository<IdentityDbContext>>()
            .BootstrapAsync(config.GetSection("Administration:BootstrapAdminIds").Get<string[]>() ?? [], cancellationToken);
        await services.GetRequiredService<IPushGateway>().InitializeAsync(cancellationToken);
    }
}
