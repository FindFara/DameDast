using DameDast.WorkspaceEngine;

namespace DameDast.Modules.SarZaboon;

public sealed class SarZaboonWidgets() : ProductWidgets(ModuleRegistration.Key)
{
    public override IReadOnlyList<string> DefaultWidgets => Defaults("learning-progress", "flashcards", "study-calendar", "daily-words", "grammar", "translator");

    public override IReadOnlyDictionary<string, (int X, int Y)> DefaultPositions { get; } =
        new Dictionary<string, (int X, int Y)>
        {
            ["sarzaboon.learning-progress"] = (10, 0),
            ["sarzaboon.flashcards"] = (5, 0),
            ["sarzaboon.study-calendar"] = (0, 0),
            ["sarzaboon.daily-words"] = (0, 2),
            ["sarzaboon.grammar"] = (9, 2),
            ["sarzaboon.translator"] = (0, 6),
        };

    public override IReadOnlyList<WidgetDefinition> GetWidgets() =>
    [
        Define("translator", "Translator", "Translator", "language", width: 9, height: 3),
        Define("daily-words", "Daily words", "Vocabulary recorded for today", "languageVocabulary", width: 9, height: 4),
        Define("flashcards", "Flashcards", "Flashcards", "languageVocabulary", width: 5, height: 2),
        Define("review", "Vocabulary review", "Vocabulary review", "languageVocabulary"),
        Define("grammar", "Grammar", "Grammar", "languageLessons", width: 6, height: 7),
        Define("learning-progress", "Learning progress", "Learning progress", "learning", width: 5, height: 2),
        Define("study-calendar", "Study calendar", "Study calendar", "calendar", width: 5, height: 2)
    ];
}
