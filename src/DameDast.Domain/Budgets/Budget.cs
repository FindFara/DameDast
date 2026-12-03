namespace DameDast.Domain;

public sealed record Budget(string Category, decimal Limit, string? Month = null, string Calendar = "gregory", bool Fixed = false);
