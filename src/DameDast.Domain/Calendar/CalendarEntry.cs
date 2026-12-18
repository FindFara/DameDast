using System.Globalization;

namespace DameDast.Domain;

public sealed record CalendarEntry(string Title, string Description, DateOnly StartDate, DateOnly EndDate,
    bool AllDay = true, string? StartTime = null, string? EndTime = null, string Kind = "event", bool Done = false,
    string Color = "#72ab95", string Repeat = "none", DateOnly? RepeatUntil = null, string RepeatCalendar = "persian",
    IReadOnlyList<DateOnly>? CompletedDates = null, TaskDetails? Task = null);

public sealed record TaskDetails(string Priority, string Category, IReadOnlyList<string> Tags,
    IReadOnlyList<CalendarSubtask> Subtasks, bool Remind);
public sealed record CalendarSubtask(string Title, bool Done);

public static class CalendarRules
{
    public static bool IsStartOn(CalendarEntry entry, DateOnly date)
    {
        if (date < entry.StartDate || date > entry.RepeatUntil) return false;
        if (entry.Repeat == "none") return date == entry.StartDate;
        if (entry.Repeat == "daily") return true;
        if (entry.Repeat == "weekly") return date.DayOfWeek == entry.StartDate.DayOfWeek;
        Calendar calendar = entry.RepeatCalendar == "persian" ? new PersianCalendar() : new GregorianCalendar();
        var current = date.ToDateTime(TimeOnly.MinValue);
        var original = entry.StartDate.ToDateTime(TimeOnly.MinValue);
        var days = calendar.GetDaysInMonth(calendar.GetYear(current), calendar.GetMonth(current));
        return calendar.GetDayOfMonth(current) == Math.Min(calendar.GetDayOfMonth(original), days);
    }

    public static void Validate(CalendarEntry entry)
    {
        if (string.IsNullOrWhiteSpace(entry.Title) || entry.Title.Length > 120 || entry.Title != entry.Title.Trim()
            || entry.Description is null || entry.Description.Length > 4000
            || entry.StartDate.Year is < 2000 or > 2100 || entry.EndDate < entry.StartDate
            || entry.EndDate.DayNumber - entry.StartDate.DayNumber > 31 || entry.EndDate.Year > 2100
            || entry.Kind is not ("event" or "task") || entry.Repeat is not ("none" or "daily" or "weekly" or "monthly")
            || entry.RepeatCalendar is not ("persian" or "gregory")
            || entry.RepeatUntil is { } until && (until < entry.StartDate || until.Year > 2100)
            || entry.Color is null || entry.Color.Length != 7 || entry.Color[0] != '#' || entry.Color.AsSpan(1).IndexOfAnyExcept("0123456789abcdefABCDEF") >= 0
            || entry.CompletedDates is { } dates && (dates.Count > 500 || dates.Distinct().Count() != dates.Count || dates.Any(d => d < entry.StartDate || d.Year > 2100)))
            throw new FinanceException("Enter a valid calendar event.");
        if (entry.Task is { } task && (entry.Kind != "task" || task.Priority is not ("normal" or "high" or "low") ||
            task.Category is null || task.Category.Length > 80 || task.Tags is null || task.Tags.Count > 20 ||
            task.Tags.Any(tag => string.IsNullOrWhiteSpace(tag) || tag.Length > 40) ||
            task.Subtasks is null || task.Subtasks.Count > 30 ||
            task.Subtasks.Any(item => item is null || string.IsNullOrWhiteSpace(item.Title) || item.Title.Length > 120)))
            throw new FinanceException("Check the task priority, tags and subtasks.");
        if (!entry.AllDay && (!TimeOnly.TryParseExact(entry.StartTime, "HH:mm", CultureInfo.InvariantCulture, DateTimeStyles.None, out var start)
            || !TimeOnly.TryParseExact(entry.EndTime, "HH:mm", CultureInfo.InvariantCulture, DateTimeStyles.None, out var end)
            || entry.StartDate == entry.EndDate && end <= start))
            throw new FinanceException("End time must follow start time.");
    }
}
