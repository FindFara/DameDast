namespace DameDast.Contracts;

public sealed record ApplicationDefinition(
    string Key, string DisplayName, string PersianName, string Description, string PersianDescription,
    string Icon, string Route, string Theme, int SortOrder, IReadOnlyList<string> Pages);

public sealed class ApplicationRegistry(IEnumerable<ApplicationDefinition> definitions)
{
    public IReadOnlyList<ApplicationDefinition> All { get; } = definitions.OrderBy(x => x.SortOrder).ToArray();
    public ApplicationDefinition? Find(string key) => All.FirstOrDefault(x => x.Key == key);
}

public interface IApplicationAccess
{
    Task<IReadOnlySet<string>> EnabledAsync(string userId, CancellationToken ct);
    Task SetEnabledAsync(string userId, string product, bool enabled, CancellationToken ct);
}

public sealed class ApplicationDisabledException() : Exception("This application is inactive.");

public interface IUserNames
{
    Task<IReadOnlyDictionary<string, string>> ReadAsync(string[] userIds, CancellationToken ct);
}
