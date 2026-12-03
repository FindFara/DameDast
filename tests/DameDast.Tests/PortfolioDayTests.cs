using Microsoft.EntityFrameworkCore;
using DameDast.Infrastructure.Persistence.Repositories;
using System.Text.Json;
using DameDast.Domain;
using Xunit;
namespace DameDast.Tests;
public sealed class PortfolioDayTests
{
    private static Mutation Change(PortfolioDay data, Guid? id = null, long version = 0) => new(Guid.NewGuid(), id ?? Guid.NewGuid(), "portfolioDay", version, false, JsonSerializer.SerializeToElement(data, FinanceRules.Json));
    [Fact]
    public async Task PortfolioDaysPersistInPostgreSqlAndStayIsolatedByAccount()
    {
        await using var database = new PostgreSqlTestDatabase();
        await using (var db = database.CreateDbContext()) await db.Database.MigrateAsync();
        var store = new FinanceRepository(database, TimeProvider.System);
        var change = Change(new PortfolioDay(new DateOnly(2026, 12, 2), "123.45", true));
        await store.ApplyAsync("portfolio-alice", [change], CancellationToken.None);
        var reopened = new FinanceRepository(database, TimeProvider.System);
        var saved = Assert.Single((await reopened.ReadAsync("portfolio-alice", CancellationToken.None)).Records);
        Assert.Equal("123.45", FinanceRules.Read<PortfolioDay>(saved.Data).ValueToman);
        await reopened.ApplyAsync("portfolio-alice", [Change(new PortfolioDay(new DateOnly(2026, 12, 2), "999", true), saved.Id)], CancellationToken.None);
        Assert.Equal("123.45", FinanceRules.Read<PortfolioDay>(Assert.Single((await reopened.ReadAsync("portfolio-alice", CancellationToken.None)).Records).Data).ValueToman);
        Assert.Empty((await reopened.ReadAsync("portfolio-bob", CancellationToken.None)).Records);
    }

    [Fact]
    public void StoredPortfolioDaysFinalizeOnceAndCannotBeRewritten()
    {
        var day = new PortfolioDay(new DateOnly(2026, 12, 2), "123.45", false);
        var first = FinanceRules.Apply([], Change(day));
        var updated = FinanceRules.Apply([first], Change(day with { ValueToman = "130" }, first.Id, first.Version));
        var final = FinanceRules.Apply([updated], Change(day with { ValueToman = "130", Finalized = true }, updated.Id, updated.Version));
        Assert.Throws<FinanceException>(() => FinanceRules.Apply([final], Change(day with { ValueToman = "999" }, final.Id, final.Version)));
        Assert.Equal(final, FinanceRules.Apply([final], Change(day with { ValueToman = "999" }, final.Id)));
        Assert.Throws<FinanceException>(() => FinanceRules.Apply([final], Change(day)));
    }
    [Fact]
    public void PortfolioDayRejectsInvalidMoneyAndChangingItsDate()
    {
        var day = new PortfolioDay(new DateOnly(2026, 12, 2), "1", false);
        foreach (var value in new[] { "-1", "1.001", "NaN", "1000000000000000001" })
            Assert.Throws<FinanceException>(() => FinanceRules.Apply([], Change(day with { ValueToman = value })));
        var saved = FinanceRules.Apply([], Change(day));
        Assert.Throws<FinanceException>(() => FinanceRules.Apply([saved], Change(day with { Date = day.Date.AddDays(1) }, saved.Id, saved.Version)));
    }
}
