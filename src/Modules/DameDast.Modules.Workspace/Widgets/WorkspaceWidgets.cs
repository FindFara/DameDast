using DameDast.WorkspaceEngine;

namespace DameDast.Modules.Workspace;

public sealed class WorkspaceWidgets() : ProductWidgets(ModuleRegistration.Key)
{
    public override IReadOnlyList<string> DefaultWidgets =>
        Defaults("prices", "digital-clock", "calendar", "tools", "google-search");

    public override IReadOnlyList<string> RetiredWidgets =>
        Defaults("clock", "banking", "search", "games", "key-generator", "calculator", "json-formatter", "timestamp");

    public override IReadOnlyDictionary<string, (int X, int Y)> DefaultPositions { get; } =
        new Dictionary<string, (int X, int Y)>
        {
            ["damedast.prices"] = (0, 0), ["damedast.google-search"] = (0, 8),
            ["damedast.digital-clock"] = (12, 0), ["damedast.quick-links"] = (3, 1),
            ["damedast.calendar"] = (12, 3), ["damedast.tools"] = (9, 3)
        };

    public override IReadOnlyList<WidgetDefinition> GetWidgets() =>
    [
        Define("google-search", "Google search", "Search Google with Enter", "search", width: 4, height: 1) with
            { MinimumSize = new(4, 1), MaximumSize = new(8, 1) },
        Define("random-number", "Random number", "Generate an integer in a range", "dev-random", width: 5, height: 1) with
            { MinimumSize = new(4, 1), MaximumSize = new(5, 1) },
        Define("password", "Password generator", "Generate a password with character options", "dev-password", width: 5, height: 2) with
            { MinimumSize = new(4, 2), MaximumSize = new(5, 2) },
        Define("uuid", "UUID generator", "Generate random UUID v4 identifiers", "dev-uuid", width: 4, height: 1) with
            { MinimumSize = new(4, 1), MaximumSize = new(5, 1) },
        Define("jwt-decoder", "JWT decoder", "Read JWT header and payload", "dev-jwt", width: 4, height: 5) with
            { MinimumSize = new(3, 4), MaximumSize = new(8, 8) },
        Define("network", "Network", "Network connection", "network", width: 4, height: 2) with
            { MinimumSize = new(4, 2), MaximumSize = new(4, 2) },
        Define("bookmark", "Bookmark", "Website shortcut", "bookmarks", width: 1, height: 1) with
            { MinimumSize = new(1,1), ConfigurationSchema = new Dictionary<string,string> { ["title"]="string", ["url"]="url" } },
        Define("stopwatch", "Stopwatch", "Stopwatch", "clock", width: 2, height: 2) with
            { MinimumSize = new(2, 2) },
        Define("timer", "Timer", "Timer", "clock", width: 2, height: 2) with
            { MinimumSize = new(2, 2) },
        Define("analog-clock", "Analog clock", "Analog clock", "clock", width: 3, height: 3) with
            { MinimumSize = new(2, 2), MaximumSize = new(6, 6) },
        Define("digital-clock", "Clock", "Clock", "clock", width: 3, height: 2) with
            { MinimumSize = new(2, 1), MaximumSize = new(8, 4) },
        Define("tall-clock", "Digital clock with seconds", "Digital clock with seconds", "clock", width: 3, height: 2) with
            { MinimumSize = new(3, 1), MaximumSize = new(8, 4) },
        Define("flip-clock", "Flip clock", "Flip clock", "clock", width: 4, height: 2) with
            { MinimumSize = new(3, 2), MaximumSize = new(10, 5) },
        Define("dot-clock", "Dot matrix clock", "Dot matrix clock", "clock", width: 4, height: 2) with
            { MinimumSize = new(3, 1), MaximumSize = new(10, 5) },
        Define("day-calendar", "Persian day calendar", "Persian day calendar", "calendar", width: 2, height: 2) with
            { MinimumSize = new(2, 2), MaximumSize = new(6, 6) },
        Define("gregorian-day-calendar", "Gregorian day calendar", "Gregorian day calendar", "calendar", width: 2, height: 2) with
            { MinimumSize = new(2, 2), MaximumSize = new(6, 6) },
        Define("gregorian-calendar", "Gregorian calendar", "Gregorian calendar", "calendar", width: 3, height: 3),
        Define("calendar", "Calendar", "Persian calendar", "calendar", width: 3, height: 3),
        Define("quick-links", "Quick links", "Quick links", "bookmarks", width: 6),
        Define("bookmarks", "Bookmarks", "Bookmarks", "bookmarks", width: 6),
        Define("tools", "Everyday tools", "Google services", "workbench", width: 3, height: 3) with
            { MinimumSize = new(2, 3), MaximumSize = new(15, 6) },
        Define("translator", "Translator", "Translator", "language", width: 3, height: 3),
        Define("prices", "Prices", "Prices", "market", width: 3, height: 4) with
            { MinimumSize = new(3, 2), MaximumSize = new(3, 10) }
    ];
}



