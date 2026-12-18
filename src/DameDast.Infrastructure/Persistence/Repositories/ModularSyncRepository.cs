using System.Data;
using System.Text.Json;
using DameDast.Application.Features.FinanceRecords.Models;
using DameDast.Application.Interfaces.FinanceRecords;
using DameDast.Common;
using DameDast.Contracts;
using DameDast.Domain;
using DameDast.PlatformPersistence;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Storage;

namespace DameDast.Infrastructure.Persistence.Repositories;

internal sealed class ModularSyncRepository(IDbContextFactory<FinanceDb> factory, CompatibilityRecordStore storage, TimeProvider clock, IApplicationAccess access) : IFinanceRepository
{
    public async Task<Snapshot> ReadAsync(string userId, CancellationToken ct)
    {
        await using var db = await factory.CreateDbContextAsync(ct);
        await using var tx = await db.Database.BeginTransactionAsync(IsolationLevel.RepeatableRead, ct);
        var revision = await db.Ledgers.Where(x => x.UserId == userId).Select(x => x.Revision).SingleOrDefaultAsync(ct);
        var rows = await storage.ReadAsync(userId, tx.GetDbTransaction(), ct);
        await tx.CommitAsync(ct);
        var enabled = await access.EnabledAsync(userId, ct);
        return new Snapshot(revision, Visible(rows, enabled));
    }

    public Task<Snapshot> ApplyAsync(string userId, IReadOnlyList<Mutation> changes, CancellationToken ct) =>
        DatabaseWriteRetry.ExecuteAsync(() => ApplyOnceAsync(userId, changes, ct), ct);

    private async Task<Snapshot> ApplyOnceAsync(string userId, IReadOnlyList<Mutation> changes, CancellationToken ct)
    {
        await using var db = await factory.CreateDbContextAsync(ct);
        var enabled = await access.EnabledAsync(userId, ct);
        if (changes.Any(x => !enabled.Contains(storage.Owner(x.Kind)))) throw new ApplicationDisabledException();
        await using var tx = await db.Database.BeginTransactionAsync(IsolationLevel.RepeatableRead, ct);
        var ledger = await db.Ledgers.SingleOrDefaultAsync(x => x.UserId == userId, ct);
        if (ledger is null)
        {
            ledger = new LedgerRow { UserId = userId, UpdatedAt = clock.UtcNow() };
            db.Ledgers.Add(ledger);
        }

        var rows = await storage.ReadAsync(userId, tx.GetDbTransaction(), ct);
        var records = rows.ToDictionary(x => x.Id, CompatibilityRecordStore.ToDomain);
        var nextOrder = rows.Count == 0 ? 0 : rows[^1].SortOrder + 1;
        var operationIds = changes.Select(x => x.OperationId).ToArray();
        var receipts = await db.Receipts.Where(x => x.UserId == userId && operationIds.Contains(x.OperationId))
            .ToDictionaryAsync(x => x.OperationId, ct);
        var updatedRows = new Dictionary<Guid, StoredRecord>();
        var applied = false;
        foreach (var change in changes)
        {
            var payload = JsonSerializer.Serialize(change, FinanceRules.Json);
            if (receipts.TryGetValue(change.OperationId, out var previous))
            {
                if (previous.Payload != payload) throw new FinanceException("An operation ID was reused with different data.");
                continue;
            }

            if (!change.Delete && change.Kind == "note")
            {
                records.TryGetValue(change.Id, out var note);
                NoteRules.ValidateTransition(note is null ? null : FinanceRules.Read<PersonalNote>(note.Data),
                    FinanceRules.Read<PersonalNote>(change.Data), clock.UtcNow());
            }
            foreach (var updated in FinanceRules.ApplyWithEffects(records.Values.ToList(), change))
            {
                records.Remove(updated.Id);
                records.Add(updated.Id, updated);
                updatedRows[updated.Id] = CompatibilityRecordStore.FromDomain(userId, updated, nextOrder++);
            }
            var receipt = new Receipt { UserId = userId, OperationId = change.OperationId, Payload = payload };
            db.Receipts.Add(receipt);
            receipts.Add(change.OperationId, receipt);
            applied = true;
        }

        if (applied)
        {
            ledger.Revision++;
            ledger.UpdatedAt = clock.UtcNow();
        }

        await db.SaveChangesAsync(ct);
        await storage.WriteAsync(updatedRows.Values, tx.GetDbTransaction(), ct);
        await tx.CommitAsync(ct);
        return new Snapshot(ledger.Revision, Visible(rows.Where(x => !updatedRows.ContainsKey(x.Id))
            .Concat(updatedRows.Values.OrderBy(x => x.SortOrder)), enabled));
    }
    private List<FinanceRecord> Visible(IEnumerable<StoredRecord> rows, IReadOnlySet<string> enabled) =>
        rows.Where(x => enabled.Contains(storage.Owner(x.Kind))).Select(CompatibilityRecordStore.ToDomain).ToList();
}
