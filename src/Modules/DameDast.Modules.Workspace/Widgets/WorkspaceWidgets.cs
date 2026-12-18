using DameDast.WorkspaceEngine;

namespace DameDast.Modules.Workspace;

public sealed class WorkspaceWidgets() : ProductWidgets(ModuleRegistration.Key)
{
    public override IReadOnlyList<string> DefaultWidgets => Defaults("clock", "calendar", "quick-links", "bookmarks", "search");

    public override IReadOnlyList<WidgetDefinition> GetWidgets() =>
    [
        Define("clock", "Clock", "Clock", "overview"),
        Define("calendar", "Calendar", "Calendar", "calendar"),
        Define("quick-links", "Quick links", "Quick links", "bookmarks"),
        Define("bookmarks", "Bookmarks", "Bookmarks", "bookmarks"),
        Define("search", "Search", "Search", "search")
    ];
}
