using DameDast.Domain;
using DameDast.WorkspaceEngine;
using Microsoft.EntityFrameworkCore;

namespace DameDast.Infrastructure.Persistence.Repositories;

internal sealed class LegacyLayoutSource(IDbContextFactory<FinanceDb> factory) : ILegacyLayoutSource
{
    private static readonly IReadOnlyDictionary<string, string> Keys = new Dictionary<string, string>(StringComparer.Ordinal)
    {
        ["clock"] = "damedast.clock", ["plainCalendar"] = "damedast.calendar", ["search"] = "damedast.search",
        ["summary"] = "dastpor.net-worth", ["accounts"] = "dastpor.accounts", ["installments"] = "dastpor.installments",
        ["allocation"] = "dastpor.budget", ["assets"] = "dastpor.investments", ["goals"] = "dastpor.savings-goals",
        ["notes"] = "sarosamoon.notes", ["tasks"] = "sarosamoon.tasks", ["reminders"] = "sarosamoon.reminders"
    };

    public async Task<IReadOnlyList<LegacyWidget>> GetWidgetsAsync(string userId, string product, CancellationToken ct)
    {
        await using var db = await factory.CreateDbContextAsync(ct);
        var source = await db.FinanceRecords.AsNoTracking().Where(x => x.UserId == userId && x.Kind == "workbench" && !x.Deleted)
            .Select(x => x.Data).SingleOrDefaultAsync(ct);
        if (source is null) return [];
        var layout = System.Text.Json.JsonSerializer.Deserialize<WorkbenchLayout>(source, FinanceRules.Json);
        if (layout?.Widgets is not { } widgets) return [];
        var divisor = layout.Columns > 12 ? 2 : 1;
        return widgets.Where(w => Keys.TryGetValue(w.Type, out var key) && key.StartsWith(product + ".", StringComparison.Ordinal))
            .OrderBy(w => w.Y).ThenBy(w => w.X)
            .Select(w => new LegacyWidget(w.Id, Keys[w.Type], w.X / divisor, w.Y / divisor,
                Math.Max(1, w.Width / divisor), Math.Max(1, w.Height / divisor))).ToArray();
    }
}
