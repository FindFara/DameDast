using System.Text.Json;
using DameDast.WorkspaceEngine;
using Microsoft.EntityFrameworkCore;

namespace DameDast.PlatformPersistence;

public sealed class WorkspaceStore<TContext>(IDbContextFactory<TContext> factory, WidgetRegistry registry, TimeProvider clock, string moduleKey, ILegacyLayoutSource? legacy) : IWorkspaceStore
    where TContext : ProductDbContext
{
    public string ModuleKey { get; } = moduleKey;

    public async Task<WorkspaceLayout> GetAsync(string userId, CancellationToken ct)
    {
        await using var db = await factory.CreateDbContextAsync(ct);
        var existing = await Read(db, userId, ct);
        if (existing is not null) return ToLayout(existing);

        var now = clock.GetUtcNow();
        var row = new WorkspaceRow { Id = Guid.NewGuid(), UserId = userId, CreatedAt = now, UpdatedAt = now };
        var defaults = legacy is null ? registry.CreateDefault(ModuleKey) :
            registry.ImportOrDefault(ModuleKey, await legacy.GetWidgetsAsync(userId, ModuleKey, ct));
        row.Widgets.AddRange(defaults.Select(item => ToRow(row.Id, item, now, now)));
        db.Workspaces.Add(row);
        try
        {
            await db.SaveChangesAsync(ct);
            return ToLayout(row);
        }
        catch (DbUpdateException error) when (DatabaseStorage.IsSqliteUnique(error) || error.InnerException is Npgsql.PostgresException { SqlState: Npgsql.PostgresErrorCodes.UniqueViolation })
        {
            // A concurrent first visit already committed the user's layout.
            db.ChangeTracker.Clear();
            return ToLayout(await Read(db, userId, ct) ?? throw new InvalidOperationException("Workspace creation failed.", error));
        }
    }

    public async Task<WorkspaceLayout?> ReplaceAsync(string userId, long revision, IReadOnlyList<WidgetPlacement> widgets, CancellationToken ct)
    {
        registry.Validate(ModuleKey, widgets);
        await GetAsync(userId, ct);
        await using var db = await factory.CreateDbContextAsync(ct);
        await using var tx = await db.Database.BeginTransactionAsync(ct);
        var existing = await Read(db, userId, ct) ?? throw new InvalidOperationException("Missing workspace.");
        if (existing.Revision != revision) return null;
        var now = clock.GetUtcNow();
        var changed = await db.Workspaces.Where(x => x.Id == existing.Id && x.Revision == revision)
            .ExecuteUpdateAsync(setters => setters.SetProperty(x => x.Revision, revision + 1).SetProperty(x => x.UpdatedAt, now), ct);
        if (changed == 0) return null;

        var old = existing.Widgets.ToDictionary(x => x.Id);
        var effective = ToLayout(existing).Widgets.ToDictionary(x => x.Id);
        if (widgets.Any(x => effective.TryGetValue(x.Id, out var previous) &&
            (previous.Width != x.Width || previous.Height != x.Height)))
            throw new LayoutValidationException("Choose a widget size when adding it; existing widgets can only be moved or removed.");
        if (widgets.Any(x => old.TryGetValue(x.Id, out var row) && row.WidgetKey != x.WidgetKey))
            throw new LayoutValidationException("A widget instance cannot change its type.");
        await db.WidgetInstances.Where(x => x.WorkspaceId == existing.Id).ExecuteDeleteAsync(ct);
        db.WidgetInstances.AddRange(widgets.Select(item =>
            ToRow(existing.Id, item, old.TryGetValue(item.Id, out var row) ? row.CreatedAt : now, now)));
        await db.SaveChangesAsync(ct);
        await tx.CommitAsync(ct);
        return new(existing.Id, revision + 1, widgets);
    }

    private static Task<WorkspaceRow?> Read(TContext db, string userId, CancellationToken ct) =>
        db.Workspaces.AsNoTracking().Include(x => x.Widgets).SingleOrDefaultAsync(x => x.UserId == userId, ct);

    private WorkspaceLayout ToLayout(WorkspaceRow row) => new(row.Id, row.Revision, registry.Fit(ModuleKey, row.Widgets
        .OrderBy(x => x.PositionY).ThenBy(x => x.PositionX)
        .Select(x => new WidgetPlacement(x.Id, x.WidgetKey, x.PositionX, x.PositionY, x.Width, x.Height,
            x.ConfigurationJson is null ? null : JsonSerializer.Deserialize<JsonElement>(x.ConfigurationJson))).ToArray()));

    private static WidgetRow ToRow(Guid workspaceId, WidgetPlacement item, DateTimeOffset created, DateTimeOffset now) =>
        new() { Id = item.Id, WorkspaceId = workspaceId, WidgetKey = item.WidgetKey, PositionX = item.PositionX,
            PositionY = item.PositionY, Width = item.Width, Height = item.Height,
            ConfigurationJson = item.Configuration?.GetRawText(), CreatedAt = created, UpdatedAt = now };
}
