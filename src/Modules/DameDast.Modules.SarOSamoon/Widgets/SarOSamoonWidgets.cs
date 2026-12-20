using DameDast.WorkspaceEngine;

namespace DameDast.Modules.SarOSamoon;

public sealed class SarOSamoonWidgets() : ProductWidgets(ModuleRegistration.Key)
{
    public override IReadOnlyList<string> DefaultWidgets => Defaults("tasks", "today", "notes", "routines", "habits", "goals", "reminders", "daily-progress");

    public override IReadOnlyList<WidgetDefinition> GetWidgets() =>
    [
        Define("today", "Today", "Today’s tasks and due dates", "calendar", width: 6),
        Define("tasks", "Tasks", "Tasks", "tasks", width: 3, height: 6) with { MaximumSize = new(12, 24) },
        Define("notes", "Notes", "Notes", "notes", width: 3, height: 4) with { MaximumSize = new(12, 24) },
        Define("routines", "Routines", "Routines", "habits"),
        Define("habits", "Habits", "Habits", "habits"),
        Define("goals", "Goals", "Goals", "goals"),
        Define("reminders", "Reminders", "Reminders", "reminders"),
        Define("daily-progress", "Daily progress", "Daily progress", "tasks"),
        Define("routines.today", "Routine check-in", "Routine check-in", "habits"),
        Define("routines.progress", "Routine progress", "Routine progress", "habits"),
        Define("routines.streak", "Routine streak", "Routine streak", "habits")
    ];
}
