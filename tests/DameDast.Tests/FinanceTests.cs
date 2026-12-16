using System.Net;
using System.Net.Http.Json;
using System.Security.Claims;
using System.Text.Encodings.Web;
using System.Text.Json;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Authentication.Cookies;
using Microsoft.AspNetCore.DataProtection;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.DependencyInjection.Extensions;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;
using DameDast.Application.Features.FinanceRecords.Models;
using DameDast.Domain;
using DameDast.Infrastructure;
using DameDast.Infrastructure.Persistence.Repositories;
using DameDast.Infrastructure.Services.Market;
using DameDast.Infrastructure.Services.Benchmarks;
using DameDast.Web.Configuration;
using Xunit;

namespace DameDast.Tests;

public sealed class FinanceTests
{
    private static Mutation Upsert(string kind, object data, Guid? id = null, long version = 0) => new(Guid.NewGuid(), id ?? Guid.NewGuid(), kind, version, false, JsonSerializer.SerializeToElement(data, FinanceRules.Json));
    private static Mutation Account(string name = "account") => Upsert("account", new Wallet(name, 10000, "teal"));
    [Fact]
    public void TransfersBetweenAccountsAreDisabled()
    {
        var create = Account();
        var record = FinanceRules.Apply([], create);
        var change = Upsert("transaction", new Movement(record.Id, record.Id, "transfer", 50, "Other", new DateOnly(2026, 11, 15), ""));
        Assert.Throws<FinanceException>(() => FinanceRules.Apply([record], change));
        change = change with
        {
            Data = JsonSerializer.SerializeToElement(new Movement(record.Id, Guid.NewGuid(), "transfer", 50, "Other", new DateOnly(2026, 11, 15), ""), FinanceRules.Json)
        };
        Assert.Throws<FinanceException>(() => FinanceRules.Apply([record], change));
    }

    [Fact]
    public void TransferBetweenTwoValidAccountsIsRejected()
    {
        var source = FinanceRules.Apply([], Account("source"));
        var destination = FinanceRules.Apply([source], Account("destination"));
        var change = Upsert("transaction", new Movement(source.Id, destination.Id, "transfer",
            50, "Other", new DateOnly(2026, 11, 15), ""));
        Assert.Throws<FinanceException>(() => FinanceRules.Apply([source, destination], change));
    }

    [Fact]
    public void MoneyMustBePositiveWholeTomans()
    {
        var create = Account();
        var account = FinanceRules.Apply([], create);
        foreach (var amount in new[]
        {
            -1m,
            0m,
            1.5m,
            1_000_000_000_001m
        }

        )
            Assert.Throws<FinanceException>(() => FinanceRules.Apply([account], Upsert("transaction", new Movement(account.Id, null, "expense", amount, "Food & drinks", new DateOnly(2026, 11, 15), ""))));
    }

    [Fact]
    public void AccountWithTransactionsCannotBeDeleted()
    {
        var account = FinanceRules.Apply([], Account());
        var tx = FinanceRules.Apply([account], Upsert("transaction", new Movement(account.Id, null, "expense", 100, "Food & drinks", new DateOnly(2026, 11, 15), "")));
        Assert.Throws<FinanceException>(() => FinanceRules.Apply([account, tx], new Mutation(Guid.NewGuid(), account.Id, "account", 1, true, default)));
    }

    [Fact]
    public async Task RetriedOperationIsAppliedOnceAndUsersAreIsolated()
    {
        await using var database = new PostgreSqlTestDatabase();
        {
            var factory = database;
            await using (var db = database.CreateDbContext())
                await db.Database.MigrateAsync();
            var store = new FinanceRepository(factory, TimeProvider.System);
            var change = Account();
            var first = await store.ApplyAsync("alice", [change], CancellationToken.None);
            var second = await store.ApplyAsync("alice", [change], CancellationToken.None);
            Assert.Equal(first.Revision, second.Revision);
            Assert.Single(second.Records);
            Assert.Empty((await store.ReadAsync("bob", CancellationToken.None)).Records);
            await Assert.ThrowsAsync<FinanceException>(() => store.ApplyAsync("alice", [change with { Data = JsonSerializer.SerializeToElement(new Wallet("different", 10, "blue"), FinanceRules.Json) }], CancellationToken.None));
        }
    }

    [Fact]
    public async Task StaleVersionIsRejectedAndBatchIsAtomic()
    {
        await using var database = new PostgreSqlTestDatabase();
        {
            var factory = database;
            await using (var db = database.CreateDbContext())
                await db.Database.MigrateAsync();
            var store = new FinanceRepository(factory, TimeProvider.System);
            var original = Account();
            await store.ApplyAsync("alice", [original], CancellationToken.None);
            var edit = Upsert("account", new Wallet("new", 20000, "blue"), original.Id, 1);
            await store.ApplyAsync("alice", [edit], CancellationToken.None);
            await Assert.ThrowsAsync<ConflictException>(() => store.ApplyAsync("alice", [Account("must rollback"), edit with { OperationId = Guid.NewGuid() }], CancellationToken.None));
            var state = await store.ReadAsync("alice", CancellationToken.None);
            Assert.Single(state.Records);
            Assert.Equal(2, state.Records[0].Version);
        }
    }

    [Fact]
    public async Task ConcurrentWritersCannotSilentlyOverwriteSameRecord()
    {
        await using var database = new PostgreSqlTestDatabase();
        {
            var factory = database;
            await using (var db = database.CreateDbContext())
                await db.Database.MigrateAsync();
            var store = new FinanceRepository(factory, TimeProvider.System);
            var original = Account();
            await store.ApplyAsync("alice", [original], CancellationToken.None);
            async Task<bool> Edit(string name)
            {
                try
                {
                    await store.ApplyAsync("alice", [Upsert("account", new Wallet(name, 10, "teal"), original.Id, 1)], CancellationToken.None);
                    return true;
                }
                catch (ConflictException)
                {
                    return false;
                }
            }

            var results = await Task.WhenAll(Task.Run(() => Edit("device1")), Task.Run(() => Edit("device2")));
            Assert.Single(results, x => x);
            Assert.Equal(2, (await store.ReadAsync("alice", CancellationToken.None)).Records[0].Version);
        }
    }

    [Fact]
    public async Task ApiRequiresAuthenticationAndCsrfAndReturnsConflict()
    {
        await using var app = new TestApp();
        using var client = app.CreateClient(new WebApplicationFactoryClientOptions { AllowAutoRedirect = false });
        Assert.Equal(HttpStatusCode.Unauthorized, (await client.GetAsync("/api/finance", CancellationToken.None)).StatusCode);
        client.DefaultRequestHeaders.Add("X-Test-User", "alice");
        var change = Account();
        var request = new SyncRequest([change]);
        Assert.Equal(HttpStatusCode.BadRequest, (await client.PostAsJsonAsync("/api/sync", request, CancellationToken.None)).StatusCode);
        var session = await client.GetFromJsonAsync<JsonElement>("/api/session", CancellationToken.None);
        client.DefaultRequestHeaders.Add("X-CSRF-TOKEN", session.GetProperty("csrf").GetString());
        var result = await client.PostAsJsonAsync("/api/sync", request, CancellationToken.None);
        Assert.Equal(HttpStatusCode.OK, result.StatusCode);
        result = await client.PostAsJsonAsync("/api/sync", new SyncRequest([change with { OperationId = Guid.NewGuid() }]), CancellationToken.None);
        Assert.Equal(HttpStatusCode.Conflict, result.StatusCode);
        client.DefaultRequestHeaders.Remove("X-Test-User");
        client.DefaultRequestHeaders.Add("X-Test-User", "bob");
        var data = await client.GetFromJsonAsync<Snapshot>("/api/finance", CancellationToken.None);
        Assert.Empty(data!.Records);
    }

    [Fact]
    public async Task FinancialRestoreIsAuthenticatedAtomicAndRetainsExistingRecords()
    {
        await using var app = new TestApp();
        using var client = app.CreateClient(new WebApplicationFactoryClientOptions { AllowAutoRedirect = false });
        const string endpoint = "/api/finance/restore";
        var wallet = FinanceRules.Apply([], Account("imported"));
        var installmentId = Guid.NewGuid();
        var paymentId = Guid.NewGuid();
        var date = new DateOnly(2026, 11, 15);
        var installment = new FinanceRecord(installmentId, "installment", 3, false,
            JsonSerializer.SerializeToElement(new Installment("Paid installment", 100, date, true, 3,
                Payment: new(paymentId, wallet.Id, date, "Other")), FinanceRules.Json));
        var expense = new FinanceRecord(paymentId, "transaction", 3, false,
            JsonSerializer.SerializeToElement(new Movement(wallet.Id, null, "expense", 100, "Other", date, "Paid installment",
                InstallmentId: installmentId), FinanceRules.Json));
        var backup = new FinanceRestoreRequest([expense, installment, wallet]);

        Assert.Equal(HttpStatusCode.Unauthorized, (await client.PostAsJsonAsync(endpoint, backup)).StatusCode);
        client.DefaultRequestHeaders.Add("X-Test-User", "alice");
        Assert.Equal(HttpStatusCode.BadRequest, (await client.PostAsJsonAsync(endpoint, backup)).StatusCode);
        var session = await client.GetFromJsonAsync<JsonElement>("/api/session");
        client.DefaultRequestHeaders.Add("X-CSRF-TOKEN", session.GetProperty("csrf").GetString());

        var prior = Account("existing");
        Assert.Equal(HttpStatusCode.OK, (await client.PostAsJsonAsync("/api/sync", new SyncRequest([prior]))).StatusCode);
        var response = await client.PostAsJsonAsync(endpoint, backup);
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var restored = (await response.Content.ReadFromJsonAsync<Snapshot>())!;
        Assert.Equal(4, restored.Records.Count);
        Assert.Equal(installmentId, FinanceRules.Read<Movement>(Assert.Single(restored.Records, record => record.Id == paymentId).Data).InstallmentId);

        var retry = await client.PostAsJsonAsync(endpoint, backup);
        Assert.Equal(restored.Revision, (await retry.Content.ReadFromJsonAsync<Snapshot>())!.Revision);

        var extra = FinanceRules.Apply([], Account("must roll back"));
        var broken = expense with
        {
            Id = Guid.NewGuid(), Data = JsonSerializer.SerializeToElement(new Movement(Guid.NewGuid(), null, "expense", 10, "Other", date, ""), FinanceRules.Json)
        };
        Assert.Equal(HttpStatusCode.BadRequest, (await client.PostAsJsonAsync(endpoint, new FinanceRestoreRequest([extra, broken]))).StatusCode);
        Assert.Equal(4, (await client.GetFromJsonAsync<Snapshot>("/api/finance"))!.Records.Count);

        var delete = new Mutation(Guid.NewGuid(), prior.Id, "account", 1, true, JsonSerializer.SerializeToElement<object?>(null));
        Assert.Equal(HttpStatusCode.OK, (await client.PostAsJsonAsync("/api/sync", new SyncRequest([delete]))).StatusCode);
        response = await client.PostAsJsonAsync(endpoint, new FinanceRestoreRequest([FinanceRules.Apply([], prior)]));
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var recovered = Assert.Single((await response.Content.ReadFromJsonAsync<Snapshot>())!.Records, record => record.Id == prior.Id);
        Assert.False(recovered.Deleted);
        Assert.Equal(3, recovered.Version);
    }

    internal sealed class TestApp(Action<IServiceCollection>? configure = null) : WebApplicationFactory<Program>
    {
        private readonly PostgreSqlTestDatabase database = new();
        private readonly string dataDirectory = Path.Combine(Path.GetTempPath(), "damdast-tests-" + Guid.NewGuid().ToString("N"));
        protected override void ConfigureWebHost(IWebHostBuilder builder)
        {
            builder.UseEnvironment("Development");
            builder.ConfigureAppConfiguration((_, config) => config.AddInMemoryCollection(new Dictionary<string, string?> { { "ConnectionStrings:Finance", database.ConnectionString }, { "Storage:DataDirectory", dataDirectory } }));
            builder.ConfigureServices(services =>
            {
                // Isolate fixtures from developer OAuth credentials and authentication schemes.
                services.RemoveAll<IConfigureOptions<AuthenticationOptions>>();
                services.RemoveAll<GoogleAuthenticationSettings>();
                services.AddSingleton(GoogleAuthenticationSettings.Read(new ConfigurationBuilder().Build()).Settings);
                services.AddAuthentication(CookieAuthenticationDefaults.AuthenticationScheme).AddCookie(CookieAuthenticationDefaults.AuthenticationScheme);
                var keys = new DirectoryInfo(Path.Combine(dataDirectory, "keys"));
                keys.Create();
                services.AddDataProtection().PersistKeysToFileSystem(keys).SetApplicationName("DameDast");
                services.AddAuthentication(o =>
                {
                    o.DefaultAuthenticateScheme = "Test";
                    o.DefaultChallengeScheme = "Test";
                }).AddScheme<AuthenticationSchemeOptions, TestAuth>("Test", _ =>
                {
                });
                configure?.Invoke(services);
            });
        }

        public override async ValueTask DisposeAsync()
        {
            await base.DisposeAsync();
            await database.DisposeAsync();
            if (Directory.Exists(dataDirectory))
                Directory.Delete(dataDirectory, true);
        }
    }

    private sealed class TestAuth(IOptionsMonitor<AuthenticationSchemeOptions> options, ILoggerFactory logger, UrlEncoder encoder) : AuthenticationHandler<AuthenticationSchemeOptions>(options, logger, encoder)
    {
        protected override Task<AuthenticateResult> HandleAuthenticateAsync()
        {
            var id = Request.Headers["X-Test-User"].ToString();
            if (string.IsNullOrEmpty(id))
                return Task.FromResult(AuthenticateResult.NoResult());
            return Task.FromResult(AuthenticateResult.Success(new AuthenticationTicket(new ClaimsPrincipal(new ClaimsIdentity([new Claim(ClaimTypes.NameIdentifier, id), new Claim(ClaimTypes.Name, id)], "Test")), "Test")));
        }
    }
}
