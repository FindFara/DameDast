using DameDast.WorkspaceEngine;

namespace DameDast.Modules.Workspace;

public sealed class WorkspaceWidgets() : ProductWidgets(ModuleRegistration.Key)
{
    public override IReadOnlyList<string> DefaultWidgets =>
        Defaults("prices", "search", "clock", "calendar", "tools", "banking", "games");

    public override IReadOnlyDictionary<string, (int X, int Y)> DefaultPositions { get; } =
        new Dictionary<string, (int X, int Y)>
        {
            ["damedast.prices"] = (0, 0), ["damedast.search"] = (3, 0),
            ["damedast.clock"] = (12, 0), ["damedast.quick-links"] = (3, 1),
            ["damedast.calendar"] = (12, 3), ["damedast.tools"] = (9, 3),
            ["damedast.banking"] = (3, 6), 
            ["damedast.games"] = (3, 8)
        };

    public override IReadOnlyList<WidgetDefinition> GetWidgets() =>
    [
        Define("bookmark", "Bookmark", "Website shortcut", "bookmarks", width: 1, height: 1) with
            { MinimumSize = new(1,1), ConfigurationSchema = new Dictionary<string,string> { ["title"]="string", ["url"]="url" } },
        Define("calculator", "Calculator", "Calculator", "calculator", width: 4, height: 4),
        Define("key-generator", "Random key", "Random key", "key", width: 4, height: 3),
        Define("stopwatch", "Stopwatch", "Stopwatch", "clock", width: 2, height: 2) with
            { MinimumSize = new(2, 2) },
        Define("timer", "Timer", "Timer", "clock", width: 2, height: 2) with
            { MinimumSize = new(2, 2) },
        Define("clock", "Clock", "Time and weather", "overview", width: 3, height: 3),
        Define("gregorian-calendar", "Gregorian calendar", "Gregorian calendar", "calendar", width: 3, height: 3),
        Define("calendar", "Calendar", "Persian calendar", "calendar", width: 3, height: 3),
        Define("quick-links", "Quick links", "Quick links", "bookmarks", width: 6),
        Define("bookmarks", "Bookmarks", "Bookmarks", "bookmarks", width: 6),
        Define("search", "Search", "Search with Google", "search", width: 6, height: 1) with
            { MinimumSize = new(3, 1) },
        Define("tools", "Everyday tools", "Google services", "workbench", width: 3, height: 3) with
            { MinimumSize = new(2, 3), MaximumSize = new(15, 6) },
        Define("banking", "Banking shortcuts", "Banking shortcuts", "accounts", width: 6),
        Define("games", "Games", "Games", "workbench", width: 6),
        Define("translator", "Translator", "Translator", "language", width: 3, height: 3),
        Define("prices", "Prices", "Prices", "market", width: 3, height: 4) with
            { MinimumSize = new(3, 2), MaximumSize = new(3, 10) }
    ];
}
