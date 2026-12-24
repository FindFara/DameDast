using System.Text.Json;
using DameDast.Application;
using DameDast.Application.Interfaces.FinanceRecords;
using DameDast.Domain;
using DameDast.Infrastructure;
using DameDast.Infrastructure.Persistence;
using DameDast.Modules.Identity;
using DameDast.PlatformPersistence;
using DameDast.Web;
using DameDast.Web.Identity;
using DameDast.WorkspaceEngine;
using Microsoft.Data.Sqlite;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Storage;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Logging;

if (args.Length != 2)
{
    Console.Error.WriteLine("Usage: DameDast.SampleDatabase RECORDS.json OUTPUT.db");
    return 1;
}
var output = Path.GetFullPath(args[1]);
if (File.Exists(output))
{
    Console.Error.WriteLine("Output already exists. Keep or move the existing sample before rebuilding it.");
    return 1;
}
var records = JsonSerializer.Deserialize<List<FinanceRecord>>(await File.ReadAllTextAsync(args[0]), FinanceRules.Json)
    ?? throw new InvalidDataException("Sample records are missing.");
if (records.Count == 0 || records.Any(x => x.Deleted || x.Version != 1) || records.Select(x => x.Id).Distinct().Count() != records.Count)
    throw new InvalidDataException("Expected new, active sample records with unique IDs.");
Directory.CreateDirectory(Path.GetDirectoryName(output)!);
var buildDirectory = Path.Combine(Path.GetDirectoryName(output)!, ".build-" + Guid.NewGuid().ToString("N"));
Directory.CreateDirectory(buildDirectory);
try
{
    var database = Path.Combine(buildDirectory, "sample.db");
    var configuration = new ConfigurationBuilder().AddInMemoryCollection(new Dictionary<string, string?>
    {
        ["Storage:Provider"] = "Sqlite",
        ["Storage:DataDirectory"] = buildDirectory,
        ["ConnectionStrings:LocalSqlite"] = new SqliteConnectionStringBuilder { DataSource = database }.ToString()
    }).Build();
    var services = new ServiceCollection();
    services.AddSingleton<IConfiguration>(configuration);
    services.AddLogging(log => log.SetMinimumLevel(LogLevel.Warning));
    services.AddApplication().AddInfrastructure(configuration).AddPlatform();
    await using (var provider = services.BuildServiceProvider())
    {
        await provider.InitializeInfrastructureAsync(CancellationToken.None);
        await provider.MigratePlatformAsync(CancellationToken.None);
        await using var scope = provider.CreateAsyncScope();
        var identity = scope.ServiceProvider.GetRequiredService<IdentityDbContext>();
        const string userId = "sqlite-sample-user";
        identity.Roles.AddRange(new AppRole { Name = "User", NormalizedName = "USER", IsSystem = true },
            new AppRole { Name = "Admin", NormalizedName = "ADMIN", IsSystem = true });
        identity.Users.Add(new AppUser
        {
            Id = userId, Name = "حساب نمونه SQLite", LoginName = "demo", CreatedAt = DateTimeOffset.UtcNow,
            PasswordHash = new AccountPasswordHasher().Hash(userId, "DameDastDemo2026!"),
            Roles = [new AppUserRole { UserId = userId, RoleName = "User" }]
        });
        await identity.SaveChangesAsync();
        var db = scope.ServiceProvider.GetRequiredService<FinanceDb>();
        await using (var transaction = await db.Database.BeginTransactionAsync())
        {
            db.Ledgers.Add(new LedgerRow { UserId = userId, Revision = 1, UpdatedAt = DateTimeOffset.UtcNow });
            await db.SaveChangesAsync();
            var stores = scope.ServiceProvider.GetServices<IModuleRecordStore>().ToArray();
            var fallback = stores.Single(x => x.IsFallback);
            var rows = records.Select((record, index) => new StoredRecord(userId, record.Id, record.Kind, record.Version,
                false, index, record.Data.GetRawText()));
            foreach (var group in rows.GroupBy(row => stores.FirstOrDefault(store => store.Owns(row.Kind)) ?? fallback))
                await group.Key.WriteAsync(group.ToArray(), transaction.GetDbTransaction(), CancellationToken.None);
            await transaction.CommitAsync();
        }
        foreach (var workspace in scope.ServiceProvider.GetServices<IWorkspaceStore>())
            await workspace.GetAsync(userId, CancellationToken.None);
        var snapshot = await scope.ServiceProvider.GetRequiredService<IFinanceService>().ReadAsync(userId, CancellationToken.None);
        if (snapshot.Records.Count != records.Count) throw new InvalidDataException("Sample record verification failed.");
    }
    await using (var connection = new SqliteConnection(new SqliteConnectionStringBuilder { DataSource = database, Pooling = false }.ToString()))
    {
        await connection.OpenAsync();
        await using var command = connection.CreateCommand();
        command.CommandText = "PRAGMA wal_checkpoint(TRUNCATE); PRAGMA journal_mode=DELETE; VACUUM;";
        await command.ExecuteNonQueryAsync();
    }
    File.Move(database, output, overwrite: false);
    Console.WriteLine($"Created {output} with {records.Count} records and four module layouts. Login: demo / DameDastDemo2026!");
}
finally { Directory.Delete(buildDirectory, recursive: true); }

return 0;
