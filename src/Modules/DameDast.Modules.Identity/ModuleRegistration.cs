using DameDast.Application.Interfaces.Administration;
using DameDast.Application.Interfaces.Reminders;
using DameDast.Application.Interfaces.Sessions;
using DameDast.Infrastructure.Persistence.Repositories;
using DameDast.Contracts;
using DameDast.PlatformPersistence;
using Microsoft.Extensions.DependencyInjection;

namespace DameDast.Modules.Identity;

public static class ModuleRegistration
{
    public const string Schema = "identity";

    public static IServiceCollection AddIdentityModule(this IServiceCollection services, Func<IServiceProvider, string> connection)
    {
        services.RegisterDatabase<IdentityDbContext>(connection, Schema);
        services.AddSingleton<IApplicationAccess, ApplicationAccess>();
        services.AddSingleton<IUserNames, UserNames>();
        services.AddScoped<AdministrationRepository<IdentityDbContext>>();
        services.AddScoped<IAdministrationRepository>(p => p.GetRequiredService<AdministrationRepository<IdentityDbContext>>());
        services.AddSingleton<IPageViewRepository, PageViewRepository<IdentityDbContext>>();
        services.AddScoped<IAccountPasswordRepository, AccountPasswordRepository>();
        services.AddScoped<IPushSubscriptionRepository, PushSubscriptionRepository<IdentityDbContext>>();
        services.AddScoped<IReminderReceiptRepository, ReminderReceiptRepository<IdentityDbContext>>();
        return services;
    }
}
