using DameDast.Contracts;
using DameDast.PlatformPersistence;
using Microsoft.Extensions.DependencyInjection;

namespace DameDast.Modules.SarZaboon;

public static class ModuleRegistration
{
    public const string Key = "sarzaboon";
    public const string Schema = "sarzaboon";

    public static IServiceCollection AddSarZaboonModule(this IServiceCollection services, Func<IServiceProvider, string> connection)
    {
        services.AddSingleton(new ApplicationDefinition(Key, "SarZaboon", "سرزبون",
            "Language learning", "یادگیری زبان", "learning", "/sarzaboon", "purple", 3,
            ["languageVocabulary", "languageLessons", "flashcards", "languageEssays", "learning", "languageProgress"]));
        services.RegisterWorkspace<SarZaboonDbContext, SarZaboonWidgets>(connection, Schema, Key);
        services.RegisterRecords<SarZaboonDbContext>(Key, ["languageVocabulary", "languageEssay", "languageLesson", "languageReview", "languageGoal", "developmentEntry", "learningSection"]);
        return services;
    }
}
