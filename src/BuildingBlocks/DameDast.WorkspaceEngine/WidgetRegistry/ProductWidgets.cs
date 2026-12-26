namespace DameDast.WorkspaceEngine;

public abstract class ProductWidgets(string moduleKey) : IWidgetProvider
{
    public string ModuleKey { get; } = moduleKey;
    public abstract IReadOnlyList<WidgetDefinition> GetWidgets();
    public abstract IReadOnlyList<string> DefaultWidgets { get; }
    public virtual IReadOnlyList<string> RetiredWidgets => [];
    public virtual IReadOnlyDictionary<string, (int X, int Y)> DefaultPositions { get; } = new Dictionary<string, (int X, int Y)>();

    protected WidgetDefinition Define(string key, string displayName, string description, string icon, int width = 4, int height = 2) =>
        new($"{ModuleKey}.{key}", ModuleKey, displayName, description, icon,
            new(width, height), new(3, 2), new(15, 10), new Dictionary<string, string> { ["title"] = "string" }, 1);

    protected string[] Defaults(params string[] ids) => ids.Select(id => $"{ModuleKey}.{id}").ToArray();
}
