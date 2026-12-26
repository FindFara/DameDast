using DameDast.WorkspaceEngine;

namespace DameDast.Modules.SarZaboon;

public sealed class SarZaboonWidgets() : ProductWidgets(ModuleRegistration.Key)
{
    public override IReadOnlyList<string> DefaultWidgets => Defaults("daily-words", "flashcards", "review", "grammar", "learning-progress", "study-calendar");

    public override IReadOnlyList<WidgetDefinition> GetWidgets() =>
    [
        Define("translator", "Translator", "Translator", "language", width: 3, height: 3),
        Define("daily-words", "Daily words", "Vocabulary recorded for today", "languageVocabulary", width: 8),
        Define("flashcards", "Flashcards", "Flashcards", "languageVocabulary"),
        Define("review", "Vocabulary review", "Vocabulary review", "languageVocabulary"),
        Define("grammar", "Grammar", "Grammar", "languageLessons"),
        Define("learning-progress", "Learning progress", "Learning progress", "learning"),
        Define("study-calendar", "Study calendar", "Study calendar", "calendar")
    ];
}
