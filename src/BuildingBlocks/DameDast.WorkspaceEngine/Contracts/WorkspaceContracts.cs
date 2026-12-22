using System.Text.Json;

namespace DameDast.WorkspaceEngine;

public sealed record WidgetSize(int Width, int Height);
public sealed record WidgetDefinition(
    string Key, string ModuleKey, string DisplayName, string Description, string Icon,
    WidgetSize DefaultSize, WidgetSize MinimumSize, WidgetSize MaximumSize,
    IReadOnlyDictionary<string, string> ConfigurationSchema, int Version);

public sealed record WidgetPlacement(Guid Id, string WidgetKey, int PositionX, int PositionY, int Width, int Height, JsonElement? Configuration);
public sealed record WorkspaceLayout(Guid Id, long Revision, IReadOnlyList<WidgetPlacement> Widgets);
public sealed record SaveLayout(long Revision, IReadOnlyList<WidgetPlacement>? Widgets);

public interface IWidgetProvider
{
    string ModuleKey { get; }
    IReadOnlyList<WidgetDefinition> GetWidgets();
    IReadOnlyList<string> DefaultWidgets { get; }
    IReadOnlyList<string> RetiredWidgets => [];
}

public interface IWorkspaceStore
{
    string ModuleKey { get; }
    Task<WorkspaceLayout> GetAsync(string userId, CancellationToken ct);
    Task<WorkspaceLayout?> ReplaceAsync(string userId, long revision, IReadOnlyList<WidgetPlacement> widgets, CancellationToken ct);
}
