using DameDast.Contracts;
using DameDast.PlatformPersistence;
using Microsoft.Extensions.DependencyInjection;

namespace DameDast.Modules.SarOSamoon;

public static class ModuleRegistration
{
    public const string Key = "sarosamoon";
    public const string Schema = "sarosamoon";

    public static IServiceCollection AddSarOSamoonModule(this IServiceCollection services, Func<IServiceProvider, string> connection)
    {
        services.AddSingleton(new ApplicationDefinition(Key, "DastBeKar", "دست‌به‌کار",
            "Plan and track your day", "برنامه‌ریزی و پیگیری روزمره", "tasks", "/sarosamoon", "blue", 2,
            ["tasks", "notes", "routines", "goals", "calendar", "organizer", "habits", "reminders", "projects"]));
        services.RegisterWorkspace<SarOSamoonDbContext, SarOSamoonWidgets>(connection, Schema, Key);
        services.RegisterRecords<SarOSamoonDbContext>(Key, ["note", "noteLabel", "task", "project", "habit", "habitLog", "reminder", "notificationRead", "calendarEvent", "personalGoal"]);
        services.AddSingleton<Features.RoozBeRooz.RoutineService>();
        services.AddSingleton<DameDast.Application.Interfaces.Reminders.IProductReminderSource, Features.RoozBeRooz.RoutineReminders>();
        return services;
    }
}
