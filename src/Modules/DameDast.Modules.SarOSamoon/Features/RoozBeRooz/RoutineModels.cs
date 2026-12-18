using System.Text.Json.Serialization;

namespace DameDast.Modules.SarOSamoon.Features.RoozBeRooz;

[JsonConverter(typeof(JsonStringEnumConverter<RoutineTracking>))]
public enum RoutineTracking { Boolean, Numeric, Duration, Time, Text, Rating }

[JsonConverter(typeof(JsonStringEnumConverter<RoutineFrequency>))]
public enum RoutineFrequency { Daily, Weekly, SelectedWeekdays, EveryNDays, CustomGoal }

[JsonConverter(typeof(JsonStringEnumConverter<RoutineState>))]
public enum RoutineState { Recorded, Skipped, Missed }

public sealed record RoutineSettings(string Title, string? Description, string? Icon, string? Color, string? Category,
    RoutineTracking TrackingType, decimal? TargetValue, string? Unit, RoutineFrequency Frequency, int[]? Weekdays,
    int? Interval, int? WeeklyTarget, DateOnly StartDate, DateOnly? EndDate, string TimeZone, TimeOnly? Reminder);

public sealed record RoutineCheckIn(RoutineState State, decimal? Value, TimeOnly? Time, string? Text);
public sealed record RoutineDay(DateOnly Date, string Status, decimal? Value, TimeOnly? Time, string? Text, decimal? Target);
public sealed record RoutineProgress(Guid Id, RoutineSettings Settings, bool IsArchived, DateOnly Today, RoutineDay Selected,
    decimal TodayProgress, RoutinePeriod Week, RoutinePeriod Month, int CurrentStreak, int LongestStreak, IReadOnlyList<RoutineDay> Days);
public sealed record RoutinePeriod(int Completed, int Scheduled, decimal CompletionRate);

internal sealed class Routine
{
    public Guid Id { get; init; }
    public required string UserId { get; init; }
    public string SettingsJson { get; set; } = "";
    public bool IsArchived { get; set; }
}

internal sealed class RoutineLog
{
    public Guid RoutineId { get; init; }
    public DateOnly Date { get; init; }
    public RoutineState State { get; set; }
    public decimal? Value { get; set; }
    public TimeOnly? Time { get; set; }
    public string? Text { get; set; }
    public decimal? Target { get; set; }
    public bool Completed { get; set; }
}

public sealed class RoutineValidationException(string message) : Exception(message);
