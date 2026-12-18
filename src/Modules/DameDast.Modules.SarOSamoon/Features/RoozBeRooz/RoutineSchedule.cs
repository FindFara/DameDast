namespace DameDast.Modules.SarOSamoon.Features.RoozBeRooz;

public static class RoutineSchedule
{
    public static bool IsScheduled(RoutineSettings settings, DateOnly date)
    {
        if (date < settings.StartDate || date > settings.EndDate) return false;
        return settings.Frequency switch
        {
            RoutineFrequency.Daily => true,
            RoutineFrequency.Weekly => date.DayOfWeek == settings.StartDate.DayOfWeek,
            RoutineFrequency.SelectedWeekdays => settings.Weekdays?.Contains((int)date.DayOfWeek) == true,
            RoutineFrequency.EveryNDays => (date.DayNumber - settings.StartDate.DayNumber) % (settings.Interval ?? 1) == 0,
            RoutineFrequency.CustomGoal => settings.Weekdays is not { Length: > 0 } || settings.Weekdays.Contains((int)date.DayOfWeek),
            _ => false
        };
    }

    public static DateOnly Today(RoutineSettings settings, DateTimeOffset now) =>
        DateOnly.FromDateTime(TimeZoneInfo.ConvertTime(now, TimeZoneInfo.FindSystemTimeZoneById(settings.TimeZone)).DateTime);

    public static void Validate(RoutineSettings settings)
    {
        if (string.IsNullOrWhiteSpace(settings.Title) || settings.Title.Trim() != settings.Title || settings.Title.Length > 120 ||
            settings.Description?.Length > 2000 || settings.Category?.Length > 80 || settings.Unit?.Length > 24 ||
            settings.Icon?.Length > 16 || settings.Color is { } color && (color.Length != 7 || color[0] != '#' || color.AsSpan(1).IndexOfAnyExcept("0123456789abcdefABCDEF") >= 0) ||
            !Enum.IsDefined(settings.TrackingType) || !Enum.IsDefined(settings.Frequency) ||
            settings.StartDate.Year is < 2000 or > 2100 || settings.EndDate is { } end && (end < settings.StartDate || end.Year > 2100) ||
            settings.Weekdays is { } weekdays && (weekdays.Length > 7 || weekdays.Any(day => day is < 0 or > 6) || weekdays.Distinct().Count() != weekdays.Length) ||
            settings.Frequency == RoutineFrequency.SelectedWeekdays && settings.Weekdays is not { Length: > 0 } ||
            settings.Frequency == RoutineFrequency.EveryNDays && (settings.Interval is null or < 1 or > 365) ||
            settings.Frequency == RoutineFrequency.CustomGoal && (settings.WeeklyTarget is null or < 1 or > 7 || settings.Weekdays is { Length: > 0 } selected && settings.WeeklyTarget > selected.Length) ||
            settings.TrackingType is RoutineTracking.Numeric or RoutineTracking.Duration or RoutineTracking.Rating &&
                (settings.TargetValue is null or <= 0 or > 1_000_000 || decimal.Round(settings.TargetValue.Value, 6) != settings.TargetValue ||
                    settings.TrackingType == RoutineTracking.Rating && (settings.TargetValue > 5 || decimal.Truncate(settings.TargetValue.Value) != settings.TargetValue)))
            throw new RoutineValidationException("Check the routine title, tracking target and schedule.");
        try { _ = TimeZoneInfo.FindSystemTimeZoneById(settings.TimeZone); }
        catch (Exception error) when (error is ArgumentException or TimeZoneNotFoundException or InvalidTimeZoneException)
        { throw new RoutineValidationException("Select a valid time zone."); }
    }

    internal static void Record(RoutineSettings settings, RoutineLog log, RoutineCheckIn input)
    {
        if (!Enum.IsDefined(input.State)) throw new RoutineValidationException("Invalid check-in status.");
        var recorded = input.State == RoutineState.Recorded;
        if (recorded && !(settings.TrackingType switch
        {
            RoutineTracking.Boolean => input.Value is 0 or 1,
            RoutineTracking.Numeric or RoutineTracking.Duration => input.Value is >= 0 and <= 1_000_000 && decimal.Round(input.Value.Value, 6) == input.Value,
            RoutineTracking.Rating => input.Value is >= 1 and <= 5 && decimal.Truncate(input.Value.Value) == input.Value,
            RoutineTracking.Time => input.Time.HasValue,
            RoutineTracking.Text => !string.IsNullOrWhiteSpace(input.Text) && input.Text.Length <= 2000,
            _ => false
        })) throw new RoutineValidationException("Enter a value that matches the routine's tracking type.");

        log.State = input.State;
        log.Value = recorded && settings.TrackingType is not (RoutineTracking.Time or RoutineTracking.Text) ? input.Value : null;
        log.Time = recorded && settings.TrackingType == RoutineTracking.Time ? input.Time : null;
        log.Text = recorded && settings.TrackingType == RoutineTracking.Text ? input.Text!.Trim() : null;
        log.Target = settings.TrackingType == RoutineTracking.Boolean ? 1 : settings.TargetValue;
        log.Completed = recorded && (settings.TrackingType is RoutineTracking.Time or RoutineTracking.Text || input.Value >= log.Target);
    }

    public static (int Current, int Longest) Streak(RoutineSettings settings, DateOnly today, IReadOnlyDictionary<DateOnly, string> history)
    {
        var current = 0;
        var longest = 0;
        for (var date = settings.StartDate; date <= today; date = date.AddDays(1))
        {
            var status = history.GetValueOrDefault(date);
            if (status is null && (!IsScheduled(settings, date) || date == today) || status == "skipped") continue;
            if (status == "completed") current++;
            else current = 0;
            longest = Math.Max(longest, current);
        }
        return (current, longest);
    }
}
