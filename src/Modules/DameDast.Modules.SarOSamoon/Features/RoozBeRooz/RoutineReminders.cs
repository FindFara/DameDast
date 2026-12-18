using DameDast.Application.Interfaces.Reminders;
using DameDast.Contracts;
using Microsoft.EntityFrameworkCore;

namespace DameDast.Modules.SarOSamoon.Features.RoozBeRooz;

internal sealed class RoutineReminders(IDbContextFactory<SarOSamoonDbContext> factory, IApplicationAccess access) : IProductReminderSource
{
    public async Task<IReadOnlyList<ProductReminder>> DueAsync(string userId, DateTimeOffset now, CancellationToken ct)
    {
        if (!(await access.EnabledAsync(userId, ct)).Contains(ModuleRegistration.Key)) return [];
        await using var db = await factory.CreateDbContextAsync(ct);
        var routines = await db.Routines.AsNoTracking().Where(x => x.UserId == userId && !x.IsArchived).ToListAsync(ct);
        var due = routines.Select(routine => (routine.Id, Settings: RoutineService.Settings(routine)))
            .Where(item => item.Settings.Reminder.HasValue)
            .Select(item => (item.Id, item.Settings, Local: TimeZoneInfo.ConvertTime(now, TimeZoneInfo.FindSystemTimeZoneById(item.Settings.TimeZone))))
            .Select(item => (item.Id, item.Settings, Date: DateOnly.FromDateTime(item.Local.DateTime), Time: TimeOnly.FromDateTime(item.Local.DateTime)))
            .Where(item => RoutineSchedule.IsScheduled(item.Settings, item.Date) && item.Settings.Reminder <= item.Time)
            .ToArray();
        if (due.Length == 0) return [];
        var ids = due.Select(x => x.Id).ToArray();
        var dates = due.Select(x => x.Date).Distinct().ToArray();
        var recorded = (await db.RoutineLogs.Where(x => ids.Contains(x.RoutineId) && dates.Contains(x.Date))
            .Select(x => new { x.RoutineId, x.Date }).ToListAsync(ct)).Select(x => (x.RoutineId, x.Date)).ToHashSet();
        return due.Where(x => !recorded.Contains((x.Id, x.Date)))
            .Select(x => new ProductReminder(x.Id, x.Date.ToString("yyyy-MM-dd", System.Globalization.CultureInfo.InvariantCulture),
                "/sarosamoon#routines", "RoozBeRooz reminder", "یادآوری روزبه‌روز")).ToArray();
    }
}
