namespace DameDast.Domain;

public sealed record Goal(string Name, decimal Target, decimal Saved, DateOnly? Deadline, bool Pinned = false);

public sealed record PersonalGoal(string Title, string Notes, int Progress, DateOnly? Deadline);
