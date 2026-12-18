using DameDast.Contracts;
using DameDast.PlatformPersistence;
using Microsoft.Extensions.DependencyInjection;

namespace DameDast.Modules.Workspace;

public static class ModuleRegistration
{
    public const string Key = "damedast";
    public const string Schema = "workspace";

    public static IServiceCollection AddWorkspaceModule(this IServiceCollection services, Func<IServiceProvider, string> connection)
    {
        services.AddSingleton(new ApplicationDefinition(Key, "DameDast", "دم‌دست",
            "Personal desk", "میز کار شخصی", "workbench", "/", "slate", 0,
            ["workbench", "bookmarks"]));
        services.RegisterWorkspace<WorkspaceDbContext, WorkspaceWidgets>(connection, Schema, Key);
        services.RegisterRecords<WorkspaceDbContext>(Key, ["bookmark", "workbench", "workoutProgram", "weightEntry", "weightGoal"]);
        return services;
    }
}
