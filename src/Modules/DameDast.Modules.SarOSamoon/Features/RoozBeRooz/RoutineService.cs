using System.Text.Json;
using Microsoft.EntityFrameworkCore;

namespace DameDast.Modules.SarOSamoon.Features.RoozBeRooz;

public sealed class RoutineService(IDbContextFactory<SarOSamoonDbContext> factory, TimeProvider clock)
{
    private static readonly JsonSerializerOptions Json = new(JsonSerializerDefaults.Web);

    public async Task<IReadOnlyList<RoutineProgress>> ListAsync(string userId, DateOnly? date, bool archived, bool persianCalendar, CancellationToken ct)
    {
        if (date is { Year: < 2000 or > 2100 }) throw new RoutineValidationException("Choose a date between 2000 and 2100.");
        await using var db = await factory.CreateDbContextAsync(ct);
        var routines = await db.Routines.AsNoTracking().Where(x => x.UserId == userId && x.IsArchived == archived).OrderBy(x => x.Id).ToListAsync(ct);
        var ids = routines.Select(x => x.Id).ToArray();
        var logs = (await db.RoutineLogs.AsNoTracking().Where(x => ids.Contains(x.RoutineId)).ToListAsync(ct)).ToLookup(x => x.RoutineId);
        return routines.Select(r => ToProgress(r, logs[r.Id], date, clock.GetUtcNow(), persianCalendar)).ToArray();
    }

    public async Task<Guid?> SaveAsync(string userId, Guid? id, RoutineSettings settings, CancellationToken ct)
    {
        RoutineSchedule.Validate(settings);
        await using var db = await factory.CreateDbContextAsync(ct);
        await using var tx = await db.Database.BeginTransactionAsync(ct);
        var routine = id is null ? new Routine { Id = Guid.NewGuid(), UserId = userId }
            : await FindForWriteAsync(db, userId, id.Value, ct);
        if (routine is null) return null;
        if (id is null)
        {
            if (await db.Routines.CountAsync(x => x.UserId == userId, ct) >= 200)
                throw new RoutineValidationException("A profile can contain up to 200 routines.");
            db.Routines.Add(routine);
        }
        else if (await db.RoutineLogs.AnyAsync(x => x.RoutineId == id, ct))
        {
            var previous = Settings(routine);
            if (previous.TrackingType != settings.TrackingType || previous.StartDate != settings.StartDate)
                throw new RoutineValidationException("The tracking type and start date are fixed after the first check-in.");
        }
        routine.SettingsJson = JsonSerializer.Serialize(settings, Json);
        await db.SaveChangesAsync(ct);
        await tx.CommitAsync(ct);
        return routine.Id;
    }

    public async Task<bool> ArchiveAsync(string userId, Guid id, bool archived, CancellationToken ct)
    {
        await using var db = await factory.CreateDbContextAsync(ct);
        return await db.Routines.Where(x => x.UserId == userId && x.Id == id)
            .ExecuteUpdateAsync(setters => setters.SetProperty(x => x.IsArchived, archived), ct) != 0;
    }

    public async Task<bool> LogAsync(string userId, Guid id, DateOnly date, RoutineCheckIn checkIn, CancellationToken ct)
    {
        await using var db = await factory.CreateDbContextAsync(ct);
        await using var tx = await db.Database.BeginTransactionAsync(ct);
        if (await FindForWriteAsync(db, userId, id, ct) is not { } routine) return false;
        var settings = Settings(routine);
        if (routine.IsArchived || date > RoutineSchedule.Today(settings, clock.GetUtcNow()) || !RoutineSchedule.IsScheduled(settings, date))
            throw new RoutineValidationException("Choose a past or current scheduled day for an active routine.");
        var log = await db.RoutineLogs.FindAsync([id, date], ct);
        if (log is null)
        {
            log = new RoutineLog { RoutineId = id, Date = date };
            db.RoutineLogs.Add(log);
        }
        RoutineSchedule.Record(settings, log, checkIn);
        await db.SaveChangesAsync(ct);
        await tx.CommitAsync(ct);
        return true;
    }

    private static async Task<Routine?> FindForWriteAsync(SarOSamoonDbContext db, string userId, Guid id, CancellationToken ct)
    {
        if (db.Database.IsSqlite())
            return await db.Routines.SingleOrDefaultAsync(x => x.UserId == userId && x.Id == id, ct);
        var rows = await db.Routines.FromSqlInterpolated($"""
            SELECT * FROM sarosamoon."Routines" WHERE "UserId" = {userId} AND "Id" = {id} FOR UPDATE
            """).ToListAsync(ct);
        return rows.SingleOrDefault();
    }

    internal static RoutineSettings Settings(Routine routine) => JsonSerializer.Deserialize<RoutineSettings>(routine.SettingsJson, Json)!;

    private static RoutineProgress ToProgress(Routine routine, IEnumerable<RoutineLog> logs, DateOnly? selected, DateTimeOffset now, bool persianCalendar)
    {
        var settings = Settings(routine);
        var today = RoutineSchedule.Today(settings, now);
        var date = selected ?? today;
        var byDate = logs.ToDictionary(x => x.Date);
        var history = byDate.ToDictionary(x => x.Key, x => Status(x.Value));
        var streak = RoutineSchedule.Streak(settings, today, history);
        var end = date > today ? today : date;
        var weekStart = date.AddDays(-((int)date.DayOfWeek + 1) % 7);
        var monthDay = persianCalendar ? new System.Globalization.PersianCalendar().GetDayOfMonth(date.ToDateTime(TimeOnly.MinValue)) : date.Day;
        var monthStart = date.AddDays(1 - monthDay);
        var from = date.AddDays(-34);
        var days = Enumerable.Range(0, 35).Select(offset => Day(from.AddDays(offset))).ToArray();
        var daily = Day(date);
        var progress = daily.Status == "completed" ? 1 : daily.Target > 0 && daily.Value is { } value ? Math.Clamp(value / daily.Target.Value, 0, 1) : 0;
        return new(routine.Id, settings, routine.IsArchived, today, daily, progress,
            Period(weekStart, end, settings.Frequency == RoutineFrequency.CustomGoal ? settings.WeeklyTarget : null),
            Period(monthStart, end, null), streak.Current, streak.Longest, days);

        RoutineDay Day(DateOnly day)
        {
            var log = byDate.GetValueOrDefault(day);
            var status = log is not null ? Status(log) : RoutineSchedule.IsScheduled(settings, day) ? "unlogged" : "unscheduled";
            return new(day, status, log?.Value, log?.Time, log?.Text, log?.Target ?? settings.TargetValue);
        }

        RoutinePeriod Period(DateOnly start, DateOnly stop, int? target)
        {
            var scheduled = 0;
            var completed = 0;
            for (var day = start; day <= stop; day = day.AddDays(1))
            {
                var status = Day(day).Status;
                if (status is "unscheduled" or "skipped") continue;
                scheduled++;
                if (status == "completed") completed++;
            }
            if (target is { } quota) scheduled = Math.Min(quota, scheduled);
            return new(completed, scheduled, scheduled == 0 ? 0 : Math.Min(1, (decimal)completed / scheduled));
        }
    }

    private static string Status(RoutineLog log) => log.State switch
    {
        RoutineState.Skipped => "skipped", RoutineState.Missed => "missed",
        _ => log.Completed ? "completed" : "incomplete"
    };
}
