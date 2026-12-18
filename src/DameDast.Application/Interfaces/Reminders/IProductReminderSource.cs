namespace DameDast.Application.Interfaces.Reminders;

public sealed record ProductReminder(Guid Id, string Occurrence, string Route, string Title, string PersianTitle);

public interface IProductReminderSource
{
    Task<IReadOnlyList<ProductReminder>> DueAsync(string userId, DateTimeOffset now, CancellationToken ct);
}
