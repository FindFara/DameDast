using System.Data;
using System.Runtime.CompilerServices;
using System.Security.Cryptography;
using System.Text;
using System.Text.RegularExpressions;
using Microsoft.Data.Sqlite;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata;
using Microsoft.EntityFrameworkCore.Storage;
using Microsoft.EntityFrameworkCore.Storage.ValueConversion;
using Microsoft.Extensions.Configuration;

namespace DameDast.PlatformPersistence;

// SQLite is an opt-in local test store. PostgreSQL keeps its own migrations and model.
public static class DatabaseStorage
{
    private const string OriginalTable = "DameDast:OriginalTable";
    private static readonly ValueConverter<DateTimeOffset, long> UtcTicks = new(
        value => value.UtcDateTime.Ticks, value => new DateTimeOffset(value, TimeSpan.Zero));

    public static bool IsSqlite(IConfiguration configuration)
    {
        var provider = configuration["Storage:Provider"] ?? "PostgreSql";
        if (provider.Equals("Sqlite", StringComparison.OrdinalIgnoreCase)) return true;
        if (provider.Equals("PostgreSql", StringComparison.OrdinalIgnoreCase)) return false;
        throw new InvalidOperationException("Storage:Provider must be Sqlite or PostgreSql.");
    }

    public static string SqliteConnectionString(IConfiguration configuration)
    {
        var configured = configuration.GetConnectionString("LocalSqlite");
        var connection = string.IsNullOrWhiteSpace(configured) ? new SqliteConnectionStringBuilder
        {
            DataSource = Path.Combine(configuration["Storage:DataDirectory"] ?? "data", "damedast-local.db")
        } : new SqliteConnectionStringBuilder(configured);
        if (string.IsNullOrWhiteSpace(connection.DataSource) || connection.DataSource == ":memory:" ||
            connection.Mode == SqliteOpenMode.Memory)
            throw new InvalidOperationException("LocalSqlite must name a database file.");
        connection.DataSource = Path.GetFullPath(connection.DataSource);
        Directory.CreateDirectory(Path.GetDirectoryName(connection.DataSource)!);
        connection.ForeignKeys = true;
        connection.Pooling = false;
        connection.DefaultTimeout = 15;
        return connection.ToString();
    }

    public static void ApplySqliteModel(ModelBuilder model, DbContext context, string? schema = null)
    {
        if (!context.Database.IsSqlite()) return;
        model.HasDefaultSchema(null);
        foreach (var entity in model.Model.GetEntityTypes())
        {
            if (entity.FindAnnotation(OriginalTable) is not null) continue;
            var table = entity.GetTableName()!;
            entity.SetAnnotation(OriginalTable, table);
            entity.SetSchema(null);
            // SQLite has one namespace: retain module boundaries through table/index prefixes.
            var prefix = (schema ?? "legacy") + "_";
            entity.SetTableName(prefix + table);
            foreach (var index in entity.GetIndexes())
                index.SetDatabaseName(prefix + index.GetDatabaseName());
            foreach (var property in entity.GetProperties())
            {
                if (property.ClrType == typeof(DateTimeOffset) || property.ClrType == typeof(DateTimeOffset?))
                    property.SetValueConverter(UtcTicks);
                if (property.GetColumnType() == "jsonb") property.SetColumnType("TEXT");
            }
        }
    }

    public static FormattableString StoreSql(this DbContext db, FormattableString sql)
    {
        if (!db.Database.IsSqlite()) return sql;
        var tables = db.Model.GetEntityTypes().Select(x => x.GetTableName()!).Distinct()
            .ToDictionary(table => table[(table.IndexOf('_') + 1)..], table => table, StringComparer.Ordinal);
        // Only identifiers in the trusted format string change; values remain parameters.
        var format = Regex.Replace(sql.Format, @"(?:[A-Za-z_][A-Za-z0-9_]*\.)?""([^""]+)""",
            match => tables.TryGetValue(match.Groups[1].Value, out var table) ? "\"" + table + "\"" : match.Value);
        var arguments = sql.GetArguments().Select(x => x is DateTimeOffset date ? (object)date.UtcDateTime.Ticks : x).ToArray();
        return FormattableStringFactory.Create(format, arguments);
    }

    public static Task<int> ExecuteStoreSqlAsync(this DbContext db, FormattableString sql, CancellationToken ct) =>
        db.Database.ExecuteSqlInterpolatedAsync(db.StoreSql(sql), ct);

    public static IsolationLevel SnapshotIsolation(this DbContext db) =>
        db.Database.IsSqlite() ? IsolationLevel.Serializable : IsolationLevel.RepeatableRead;

    public static bool IsSqliteUnique(Exception exception) =>
        exception is SqliteException { SqliteExtendedErrorCode: 1555 or 2067 } ||
        exception is DbUpdateException { InnerException: SqliteException { SqliteExtendedErrorCode: 1555 or 2067 } };

    public static bool IsSqliteBusy(Exception exception) =>
        exception is SqliteException { SqliteErrorCode: 5 or 6 } ||
        exception is DbUpdateException { InnerException: SqliteException { SqliteErrorCode: 5 or 6 } };

    public static async Task InitializeAsync(DbContext db, CancellationToken ct)
    {
        if (!db.Database.IsSqlite())
        {
            await db.Database.MigrateAsync(ct);
            return;
        }

        await db.Database.OpenConnectionAsync(ct);
        try
        {
            await db.Database.ExecuteSqlRawAsync("PRAGMA journal_mode=WAL;", ct);
            await using var transaction = await db.Database.BeginTransactionAsync(ct);
            await db.Database.ExecuteSqlRawAsync("""
                CREATE TABLE IF NOT EXISTS "__DameDastLocalSchemas" ("Name" TEXT PRIMARY KEY, "Fingerprint" TEXT NOT NULL);
                """, ct);
            var script = db.Database.GenerateCreateScript();
            // Fixtures can move between Windows and Linux. SQL formatting must not
            // make the same model look like an incompatible schema.
            var canonicalScript = script.ReplaceLineEndings("\n");
            var fingerprint = Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(canonicalScript)));
            await using var read = db.Database.GetDbConnection().CreateCommand();
            read.Transaction = transaction.GetDbTransaction();
            read.CommandText = """SELECT "Fingerprint" FROM "__DameDastLocalSchemas" WHERE "Name" = $name""";
            var parameter = read.CreateParameter();
            parameter.ParameterName = "$name";
            parameter.Value = db.GetType().FullName!;
            read.Parameters.Add(parameter);
            var existing = await read.ExecuteScalarAsync(ct);
            if (existing is string previous)
            {
                if (previous != fingerprint)
                {
                    // Accept the old Windows fingerprint only when the complete
                    // current script differs solely by its line endings.
                    var windowsFingerprint = Convert.ToHexString(SHA256.HashData(
                        Encoding.UTF8.GetBytes(canonicalScript.ReplaceLineEndings("\r\n"))));
                    if (previous != windowsFingerprint)
                        throw new InvalidOperationException($"The local SQLite test schema changed for {db.GetType().Name}. Keep a backup and select a new ConnectionStrings:LocalSqlite file. For LocalSqliteSample, rebuild the sample with the current code; PostgreSQL migrations are unaffected.");
                    await db.Database.ExecuteSqlInterpolatedAsync($"""
                        UPDATE "__DameDastLocalSchemas" SET "Fingerprint" = {fingerprint} WHERE "Name" = {db.GetType().FullName!}
                        """, ct);
                }
            }
            else
            {
                // Each context has its own tables in the same file and one atomic initialization.
                await db.Database.ExecuteSqlRawAsync(script, ct);
                await db.Database.ExecuteSqlInterpolatedAsync($"""
                    INSERT INTO "__DameDastLocalSchemas" ("Name", "Fingerprint") VALUES ({db.GetType().FullName!}, {fingerprint})
                    """, ct);
            }
            await transaction.CommitAsync(ct);
        }
        finally { await db.Database.CloseConnectionAsync(); }
    }
}

