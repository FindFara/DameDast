using System.Security.Cryptography;
using System.Text;
using DameDast.PlatformPersistence;
using Microsoft.EntityFrameworkCore;
using Xunit;

namespace DameDast.Tests;

public sealed class SqliteSchemaFingerprintTests
{
    [Theory]
    [InlineData("\n")]
    [InlineData("\r\n")]
    public async Task LegacyFingerprintFromEitherOperatingSystemRetainsData(string lineEnding)
    {
        var path = Path.Combine(Path.GetTempPath(), "damedast-fingerprint-" + Guid.NewGuid().ToString("N") + ".db");
        try
        {
            await using var db = Create(path);
            await DatabaseStorage.InitializeAsync(db, CancellationToken.None);
            db.Rows.Add(new TestRow { Id = 1, Value = "Keep this record" });
            await db.SaveChangesAsync();
            var script = db.Database.GenerateCreateScript();
            var legacy = Fingerprint(script.ReplaceLineEndings(lineEnding));
            await db.Database.ExecuteSqlInterpolatedAsync($"""
                UPDATE "__DameDastLocalSchemas" SET "Fingerprint" = {legacy} WHERE "Name" = {db.GetType().FullName!}
                """);

            await DatabaseStorage.InitializeAsync(db, CancellationToken.None);
            await using var reopened = Create(path);
            Assert.Equal("Keep this record", (await reopened.Rows.SingleAsync()).Value);
            var saved = await reopened.Database.SqlQueryRaw<string>(
                """SELECT "Fingerprint" AS "Value" FROM "__DameDastLocalSchemas"""
            ).SingleAsync();
            Assert.Equal(Fingerprint(script.ReplaceLineEndings("\n")), saved);
        }
        finally { DeleteDatabase(path); }
    }

    [Fact]
    public async Task DifferentSchemaFingerprintStillStopsWithoutDeletingData()
    {
        var path = Path.Combine(Path.GetTempPath(), "damedast-fingerprint-" + Guid.NewGuid().ToString("N") + ".db");
        try
        {
            await using var db = Create(path);
            await DatabaseStorage.InitializeAsync(db, CancellationToken.None);
            db.Rows.Add(new TestRow { Id = 1, Value = "Still saved" });
            await db.SaveChangesAsync();
            var incompatible = Fingerprint(db.Database.GenerateCreateScript() + "-- A different model");
            await db.Database.ExecuteSqlInterpolatedAsync($"""
                UPDATE "__DameDastLocalSchemas" SET "Fingerprint" = {incompatible}
                """);

            await Assert.ThrowsAsync<InvalidOperationException>(() => DatabaseStorage.InitializeAsync(db, CancellationToken.None));
            await using var reopened = Create(path);
            Assert.Equal("Still saved", (await reopened.Rows.SingleAsync()).Value);
            Assert.Equal(incompatible, await reopened.Database.SqlQueryRaw<string>(
                """SELECT "Fingerprint" AS "Value" FROM "__DameDastLocalSchemas"""
            ).SingleAsync());
        }
        finally { DeleteDatabase(path); }
    }

    private static FingerprintContext Create(string path) => new(new DbContextOptionsBuilder<FingerprintContext>()
        .UseSqlite($"Data Source={path};Pooling=False").Options);
    private static string Fingerprint(string script) => Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(script)));
    private static void DeleteDatabase(string path)
    {
        foreach (var suffix in new[] { "", "-wal", "-shm" }) File.Delete(path + suffix);
    }
    private sealed class FingerprintContext(DbContextOptions<FingerprintContext> options) : DbContext(options)
    {
        public DbSet<TestRow> Rows => Set<TestRow>();
        protected override void OnModelCreating(ModelBuilder modelBuilder) => modelBuilder.Entity<TestRow>().ToTable("FingerprintTestRows");
    }
    private sealed class TestRow
    {
        public int Id { get; set; }
        public string Value { get; set; } = "";
    }
}
