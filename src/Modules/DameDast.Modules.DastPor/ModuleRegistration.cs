using DameDast.Application.Interfaces.Market;
using DameDast.Infrastructure.Persistence.Repositories;
using DameDast.Contracts;
using DameDast.PlatformPersistence;
using Microsoft.Extensions.DependencyInjection;

namespace DameDast.Modules.DastPor;

public static class ModuleRegistration
{
    public const string Key = "dastpor";
    public const string Schema = "dastpor";

    public static IServiceCollection AddDastPorModule(this IServiceCollection services, Func<IServiceProvider, string> connection)
    {
        services.AddSingleton(new ApplicationDefinition(Key, "DastPor", "دست‌پر",
            "Personal finance and investments", "مدیریت مالی و سرمایه‌گذاری", "accounts", "/dastpor", "green", 1,
            ["transactions", "accounts", "assets", "installments", "budgets", "reports", "savings", "market", "suggestions"]));
        services.RegisterWorkspace<DastPorDbContext, DastPorWidgets>(connection, Schema, Key);
        services.RegisterRecords<DastPorDbContext>(Key, [], fallback: true);
        services.AddSingleton<IMarketSampleRepository, MarketSampleRepository<DastPorDbContext>>();
        services.AddScoped<IMarketSymbolRequestRepository, MarketSymbolRequestRepository>();
        return services;
    }
}
