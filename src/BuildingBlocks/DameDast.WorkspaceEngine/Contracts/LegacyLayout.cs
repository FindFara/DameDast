namespace DameDast.WorkspaceEngine;

public interface ILegacyLayoutSource
{
    Task<IReadOnlyList<LegacyWidget>> GetWidgetsAsync(string userId, string product, CancellationToken ct);
}

public sealed record LegacyWidget(Guid Id, string WidgetKey, int PositionX, int PositionY, int Width, int Height);
