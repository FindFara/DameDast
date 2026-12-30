using DameDast.WorkspaceEngine;

namespace DameDast.Modules.SarOSamoon;

public sealed class SarOSamoonWidgets() : ProductWidgets(ModuleRegistration.Key)
{
    public override IReadOnlyList<string> DefaultWidgets => Defaults("today", "daily-progress", "habits", "tasks", "notes", "goals");

    public override IReadOnlyDictionary<string, (int X, int Y)> DefaultPositions { get; } =
        new Dictionary<string, (int X, int Y)>
        {
            ["sarosamoon.today"] = (10, 0),
            ["sarosamoon.daily-progress"] = (5, 0),
            ["sarosamoon.habits"] = (0, 0),
            ["sarosamoon.tasks"] = (0, 2),
            ["sarosamoon.notes"] = (9, 2),
            ["sarosamoon.goals"] = (0, 6),
        };

    public override IReadOnlyList<WidgetDefinition> GetWidgets() =>
    [
        Define("today", "Today", "Today’s tasks and due dates", "calendar", width: 5, height: 2),
        Define("tasks", "Tasks", "Tasks", "tasks", width: 9, height: 4) with { MaximumSize = new(12, 24) },
        Define("notes", "Notes", "Notes", "notes", width: 6, height: 7) with { MaximumSize = new(12, 24) },
        Define("routines", "Routines", "Routines", "habits"),
        Define("habits", "Habits", "Habits", "habits", width: 5, height: 2),
        Define("goals", "Goals", "Goals", "goals", width: 9, height: 3),
        Define("reminders", "Reminders", "Reminders", "reminders"),
        Define("daily-progress", "Daily progress", "Daily progress", "tasks", width: 5, height: 2),
        Define("routines.today", "Routine check-in", "Routine check-in", "habits"),
        Define("routines.progress", "Routine progress", "Routine progress", "habits"),
        Define("routines.streak", "Routine streak", "Routine streak", "habits")
    ];
}
