using DameDast.Application.Interfaces.FinanceRecords;
using DameDast.Application.Interfaces.Market;
using DameDast.Application.Interfaces.Reminders;
using DameDast.Application.Features.Reminders.Models;
using DameDast.Common;
using DameDast.Domain;

namespace DameDast.Application.Services;

public sealed class ReminderService(IFinanceRepository finance, IPushSubscriptionRepository subscriptions, IReminderReceiptRepository receipts, IPushGateway gateway, TimeProvider clock, IPersonalReminderService personal, IEnumerable<IProductReminderSource>? sources = null) : IReminderService
{
    public async Task SendDueAsync(CancellationToken cancellationToken)
    {
        if (!gateway.Configuration.Configured)
            return;
        var today = clock.TehranToday();
        foreach (var device in await subscriptions.ReadAllAsync(cancellationToken))
        {
            var snapshot = await finance.ReadAsync(device.UserId, cancellationToken);
            if (device.RemindersEnabled && !await SendPersonalAsync(device, snapshot.Records, cancellationToken)) continue;
            if (device.RemindersEnabled && !await SendProductAsync(device, cancellationToken)) continue;
            if (!device.InstallmentsEnabled) continue;
            if (clock.TehranNow().Hour is < 9 or >= 21) continue;
            var manualDue = snapshot.Records.Where(x => !x.Deleted && x.Kind == "installment").Select(x => FinanceRules.Read<Installment>(x.Data)).Any(x => InstallmentReminderRules.IsDue(x, today));
            if (!manualDue && !InstallmentReminderRules.HasImportedDue(snapshot.Records, today))
                continue;
            var receiptKey = $"{device.Id}:{today:yyyy-MM-dd}";
            if (await receipts.ExistsAsync(receiptKey, cancellationToken))
                continue;
            var result = await gateway.SendAsync(device, CreateMessage(device.Language, manualDue), cancellationToken);
            if (result == PushDeliveryResult.Delivered)
                await receipts.RecordAsync(receiptKey, clock.UtcNow(), cancellationToken);
            else if (result == PushDeliveryResult.Expired)
                await subscriptions.RemoveAsync(device.UserId, device.Endpoint, cancellationToken);
        }
    }

    private async Task<bool> SendPersonalAsync(PushDevice device, IReadOnlyList<FinanceRecord> records, CancellationToken cancellationToken)
    {
        var now = clock.UtcNow();
        var alerts = personal.Notifications(records, now)
            .Where(x => !x.Read && ((x.Kind is "reminder" or "note" or "task") && now - x.DueAt < TimeSpan.FromDays(1)
                || x.Kind == "locked" && clock.TehranNow().Hour is >= 9 and < 21)).Take(12);
        foreach (var alert in alerts)
        {
            var key = $"{device.Id}:personal:{alert.SourceId}:{alert.Occurrence}";
            if (await receipts.ExistsAsync(key, cancellationToken)) continue;
            var persian = device.Language == "fa";
            var locked = alert.Kind == "locked";
            var message = new PushMessage(persian ? "دمِ دست · یادآوری" : "DameDast · Reminder",
                locked ? (persian ? "موعد آزادسازی یک دارایی بلوکه‌شده رسیده است." : "A locked asset is due for release.")
                    : (persian ? "یک یادآور برای بررسی داری." : "You have a reminder to review."),
                device.Language, persian ? "rtl" : "ltr", alert.Url, "damdast-personal-" + alert.SourceId);
            var result = await gateway.SendAsync(device, message, cancellationToken);
            if (result == PushDeliveryResult.Delivered) await receipts.RecordAsync(key, clock.UtcNow(), cancellationToken);
            else if (result == PushDeliveryResult.Expired)
            {
                await subscriptions.RemoveAsync(device.UserId, device.Endpoint, cancellationToken);
                return false;
            }
        }
        return true;
    }

    private async Task<bool> SendProductAsync(PushDevice device, CancellationToken ct)
    {
        foreach (var source in sources ?? [])
            foreach (var alert in (await source.DueAsync(device.UserId, clock.UtcNow(), ct)).Take(12))
            {
                var key = $"{device.Id}:product:{alert.Id}:{alert.Occurrence}";
                if (await receipts.ExistsAsync(key, ct)) continue;
                var persian = device.Language == "fa";
                var message = new PushMessage(persian ? alert.PersianTitle : alert.Title,
                    persian ? "زمان ثبت فعالیت رسیده است." : "A routine is ready to check in.", device.Language,
                    persian ? "rtl" : "ltr", alert.Route, "damdast-personal-" + alert.Id);
                var result = await gateway.SendAsync(device, message, ct);
                if (result == PushDeliveryResult.Delivered) await receipts.RecordAsync(key, clock.UtcNow(), ct);
                else if (result == PushDeliveryResult.Expired)
                {
                    await subscriptions.RemoveAsync(device.UserId, device.Endpoint, ct);
                    return false;
                }
            }
        return true;
    }

    private static PushMessage CreateMessage(string language, bool manualDue)
    {
        var persian = language == "fa";
        return new(persian ? "دمِ دست · یادآوری قسط" : "DameDast · Installment reminder", persian ? "قسطی به سررسید رسیده یا نیاز به بررسی دارد." : "An installment is due or needs attention.", language, persian ? "rtl" : "ltr", manualDue ? "/#installments" : "/#connected", "damedast-installments");
    }
}
