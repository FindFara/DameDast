using System.Net;
using System.Net.Http.Json;
using System.Security.Claims;
using System.Text.Encodings.Web;
using System.Text.Json;
using DameDast.Application.Features.Administration;
using DameDast.Application.Features.FinanceRecords.Models;
using DameDast.Application.Features.Market;
using DameDast.Application.Features.Market.Models;
using DameDast.Application.Features.Reminders.Models;
using DameDast.Application.Interfaces.Administration;
using DameDast.Application.Interfaces.FinanceRecords;
using DameDast.Application.Interfaces.Market;
using DameDast.Application.Interfaces.Reminders;
using DameDast.Application.Interfaces.Sessions;
using DameDast.Contracts;
using DameDast.Domain;
using DameDast.Infrastructure;
using DameDast.Modules.Identity;
using DameDast.Modules.SarOSamoon.Features.RoozBeRooz;
using DameDast.PlatformPersistence;
using DameDast.WorkspaceEngine;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;
using Xunit;

namespace DameDast.Tests;

public sealed class SqliteStorageTests
{
    private static readonly CancellationToken Ct = CancellationToken.None;
    private static Mutation Account(string name = "cash", Guid? id = null, long version = 0) =>
        new(Guid.NewGuid(), id ?? Guid.NewGuid(), "account", version, false,
            JsonSerializer.SerializeToElement(new Wallet(name, 123456789012m, "teal"), FinanceRules.Json));

    [Fact]
    public async Task HostStartsWithoutPostgresAndRestoresRecordsAndAllModuleLayouts()
    {
        using var data = new LocalDirectory();
        var change = Account();
        var layouts = new Dictionary<string, WorkspaceLayout>();
        await using (var app = new LocalApp(data.Path))
        {
            using var client = await Client(app);
            Assert.Equal(HttpStatusCode.OK, (await client.GetAsync("/health")).StatusCode);
            Assert.Equal(HttpStatusCode.OK, (await client.PostAsJsonAsync("/api/sync", new SyncRequest([change]))).StatusCode);
            foreach (var product in new[] { "damedast", "dastpor", "sarosamoon", "sarzaboon" })
            {
                var layout = (await client.GetFromJsonAsync<WorkspaceLayout>($"/api/platform/{product}/workspace"))!;
                Assert.All(layout.Widgets, widget => Assert.StartsWith(product + ".", widget.WidgetKey));
                var result = await client.PutAsJsonAsync($"/api/platform/{product}/workspace",
                    new SaveLayout(layout.Revision, layout.Widgets));
                Assert.Equal(HttpStatusCode.OK, result.StatusCode);
                layouts[product] = (await result.Content.ReadFromJsonAsync<WorkspaceLayout>())!;
            }
        }
        Assert.True(File.Exists(System.IO.Path.Combine(data.Path, "damedast-local.db")));
        await using (var app = new LocalApp(data.Path))
        {
            using var client = await Client(app);
            var snapshot = (await client.GetFromJsonAsync<Snapshot>("/api/finance"))!;
            var saved = Assert.Single(snapshot.Records.Where(x => x.Id == change.Id));
            Assert.Equal(123456789012m, FinanceRules.Read<Wallet>(saved.Data).OpeningBalance);
            foreach (var product in layouts.Keys)
            {
                var restored = (await client.GetFromJsonAsync<WorkspaceLayout>($"/api/platform/{product}/workspace"))!;
                Assert.Equal(layouts[product].Id, restored.Id);
                Assert.Equal(layouts[product].Revision, restored.Revision);
                Assert.Equal(layouts[product].Widgets.Select(x => x.Id), restored.Widgets.Select(x => x.Id));
            }
        }
    }

    [Fact]
    public async Task SyncRetainsAtomicityIdempotencyAndUserAndApplicationBoundaries()
    {
        using var data = new LocalDirectory();
        await using var app = new LocalApp(data.Path);
        using var client = await Client(app);
        using var scope = app.Services.CreateScope();
        var repository = scope.ServiceProvider.GetRequiredService<IFinanceRepository>();
        var original = Account();
        await repository.ApplyAsync("alice", [original], Ct);
        var edit = Account("updated", original.Id, 1);
        await repository.ApplyAsync("alice", [edit], Ct);
        await Assert.ThrowsAsync<ConflictException>(() =>
            repository.ApplyAsync("alice", [Account("must rollback"), edit with { OperationId = Guid.NewGuid() }], Ct));
        var state = await repository.ReadAsync("alice", Ct);
        Assert.Single(state.Records);
        Assert.Equal(2, state.Revision);
        Assert.Equal(2, state.Records[0].Version);
        Assert.Equal(state.Revision, (await repository.ApplyAsync("alice", [edit], Ct)).Revision);
        await Assert.ThrowsAsync<FinanceException>(() =>
            repository.ApplyAsync("alice", [edit with { Data = original.Data }], Ct));
        Assert.Empty((await repository.ReadAsync("bob", Ct)).Records);
        var access = scope.ServiceProvider.GetRequiredService<IApplicationAccess>();
        await access.SetEnabledAsync("alice", "dastpor", false, Ct);
        Assert.Empty((await repository.ReadAsync("alice", Ct)).Records);
        await Assert.ThrowsAsync<ApplicationDisabledException>(() => repository.ApplyAsync("alice", [Account()], Ct));
        await access.SetEnabledAsync("alice", "dastpor", true, Ct);
        Assert.Single((await repository.ReadAsync("alice", Ct)).Records);
    }

    [Fact]
    public async Task IdentityAdministrationMarketAndNotificationStoresSupportSqlite()
    {
        using var data = new LocalDirectory();
        await using var app = new LocalApp(data.Path);
        using var client = await Client(app);
        using var scope = app.Services.CreateScope();
        var services = scope.ServiceProvider;
        var directory = services.GetRequiredService<IAdministrationRepository>();
        var user = await directory.EnsureUserAsync(new("alice", "Alice", "alice@example.test"), Ct);
        Assert.Contains("User", user.Roles);
        await directory.EnsureUserAsync(new("bob", "Bob", null), Ct);
        Assert.True((await directory.UsersAsync(null, 1, Ct)).Total >= 3);
        var passwords = services.GetRequiredService<IAccountPasswordRepository>();
        Assert.True(await passwords.TrySetPasswordAsync("alice", "alice-test", "test-hash", Ct));
        Assert.False(await passwords.TrySetPasswordAsync("bob", "alice-test", "other-hash", Ct));
        Assert.Equal("alice", (await passwords.FindByLoginAsync("alice-test", Ct))!.Id);
        await directory.SaveRoleAsync(null, "Tester", "admin", Ct);
        await directory.SaveUserAsync(new("bob", "Bob", null, true, ["User", "Tester"]), false, "admin", Ct);
        Assert.Contains(await directory.RolesAsync(Ct), x => x.Name == "Tester" && x.UserCount == 1);
        var pageViews = services.GetRequiredService<IPageViewRepository>();
        var today = DateOnly.FromDateTime(DateTime.UtcNow);
        await pageViews.IncrementAsync("dastpor", today, 3, Ct);
        Assert.Equal(3, (await pageViews.ReportAsync(today, today, "dastpor", Ct)).TotalViews);
        var subscriptions = services.GetRequiredService<IPushSubscriptionRepository>();
        await subscriptions.UpsertAsync("alice", new("https://example.test/push", new("key", "auth")), Ct);
        Assert.Single(await subscriptions.ReadAllAsync(Ct));
        await subscriptions.RemoveAsync("bob", "https://example.test/push", Ct);
        Assert.Single(await subscriptions.ReadAllAsync(Ct));
        await subscriptions.RemoveAsync("alice", "https://example.test/push", Ct);
        Assert.Empty(await subscriptions.ReadAllAsync(Ct));
        var receipts = services.GetRequiredService<IReminderReceiptRepository>();
        await receipts.RecordAsync("one", DateTimeOffset.UtcNow, Ct);
        await receipts.RecordAsync("one", DateTimeOffset.UtcNow, Ct);
        Assert.True(await receipts.ExistsAsync("one", Ct));
        var samples = services.GetRequiredService<IMarketSampleRepository>();
        await samples.RecordAsync([new("TEST", "Test", 12.345678m, "USD", null, DateTimeOffset.UtcNow, "test")], Ct);
        Assert.Equal(12.345678m, Assert.Single(await samples.ReadAsync("TEST", 0, Ct)).Price);
        var requests = services.GetRequiredService<IMarketSymbolRequestRepository>();
        var request = new SymbolRequestInput("TEST-NEW", "other", "local test");
        var receipt = await requests.SubmitAsync("alice", request, Ct);
        Assert.Equal(receipt.Id, (await requests.SubmitAsync("alice", request, Ct)).Id);
        Assert.Contains((await requests.ReadAsync(1, Ct)).Items, x => x.Id == receipt.Id && x.UserName == "Alice");
    }

    [Fact]
    public async Task RoutineWritesAndLayoutConflictsWorkWithoutPostgresLocks()
    {
        using var data = new LocalDirectory();
        await using var app = new LocalApp(data.Path);
        using var client = await Client(app);
        using var scope = app.Services.CreateScope();
        var routines = scope.ServiceProvider.GetRequiredService<RoutineService>();
        var today = DateOnly.FromDateTime(DateTime.UtcNow);
        var settings = new RoutineSettings("Walk", null, null, null, null, RoutineTracking.Boolean,
            null, null, RoutineFrequency.Daily, null, null, null, today, null, "UTC", null);
        var id = (await routines.SaveAsync("alice", null, settings, Ct))!.Value;
        Assert.True(await routines.LogAsync("alice", id, today, new(RoutineState.Recorded, 1, null, null), Ct));
        Assert.Equal("completed", Assert.Single(await routines.ListAsync("alice", today, false, false, Ct)).Selected.Status);
        Assert.False(await routines.ArchiveAsync("bob", id, true, Ct));
        Assert.True(await routines.ArchiveAsync("alice", id, true, Ct));
        Assert.Single(await routines.ListAsync("alice", today, true, false, Ct));
        var store = scope.ServiceProvider.GetServices<IWorkspaceStore>().Single(x => x.ModuleKey == "dastpor");
        var layout = await store.GetAsync("alice", Ct);
        Assert.NotNull(await store.ReplaceAsync("alice", layout.Revision, layout.Widgets, Ct));
        Assert.Null(await store.ReplaceAsync("alice", layout.Revision, layout.Widgets, Ct));
    }

    [Fact]
    public async Task CompetingSyncWritersCannotOverwriteAStaleVersion()
    {
        using var data = new LocalDirectory();
        await using var app = new LocalApp(data.Path);
        using var client = await Client(app);
        var original = Account();
        using (var scope = app.Services.CreateScope())
            await scope.ServiceProvider.GetRequiredService<IFinanceRepository>().ApplyAsync("alice", [original], Ct);
        async Task<bool> Edit(string name)
        {
            using var scope = app.Services.CreateScope();
            try
            {
                await scope.ServiceProvider.GetRequiredService<IFinanceRepository>()
                    .ApplyAsync("alice", [Account(name, original.Id, 1)], Ct);
                return true;
            }
            catch (ConflictException) { return false; }
        }
        var results = await Task.WhenAll(Task.Run(() => Edit("one")), Task.Run(() => Edit("two")));
        Assert.Single(results.Where(x => x));
    }

    private static async Task<HttpClient> Client(LocalApp app)
    {
        var client = app.CreateClient(new WebApplicationFactoryClientOptions { AllowAutoRedirect = false });
        client.DefaultRequestHeaders.Add("X-Test-User", "alice");
        var session = await client.GetFromJsonAsync<JsonElement>("/api/session");
        client.DefaultRequestHeaders.Add("X-CSRF-TOKEN", session.GetProperty("csrf").GetString());
        return client;
    }

    private sealed class LocalDirectory : IDisposable
    {
        public string Path { get; } = System.IO.Path.Combine(System.IO.Path.GetTempPath(), "damedast-sqlite-" + Guid.NewGuid().ToString("N"));
        public void Dispose() { if (Directory.Exists(Path)) Directory.Delete(Path, true); }
    }

    private sealed class LocalApp(string directory) : WebApplicationFactory<DameDast.Host.HostMarker>
    {
        protected override void ConfigureWebHost(IWebHostBuilder builder)
        {
            builder.UseEnvironment("Development");
            builder.ConfigureAppConfiguration((_, config) => config.AddInMemoryCollection(new Dictionary<string, string?>
            {
                ["Storage:Provider"] = "Sqlite",
                ["Storage:DataDirectory"] = directory,
                ["ConnectionStrings:LocalSqlite"] = "Data Source=" + System.IO.Path.Combine(directory, "damedast-local.db"),
                ["ConnectionStrings:Finance"] = "PostgreSQL must not be used in this test",
                ["Administration:BootstrapAdminIds:0"] = "admin",
                ["Authentication:Google:ClientId"] = "",
                ["Authentication:Google:ClientSecret"] = ""
            }));
            builder.ConfigureServices(services => services.AddAuthentication(options =>
            {
                options.DefaultAuthenticateScheme = "LocalTest";
                options.DefaultChallengeScheme = "LocalTest";
            }).AddScheme<AuthenticationSchemeOptions, LocalAuth>("LocalTest", _ => { }));
        }
    }

    private sealed class LocalAuth(IOptionsMonitor<AuthenticationSchemeOptions> options, ILoggerFactory logger, UrlEncoder encoder)
        : AuthenticationHandler<AuthenticationSchemeOptions>(options, logger, encoder)
    {
        protected override Task<AuthenticateResult> HandleAuthenticateAsync()
        {
            var id = Request.Headers["X-Test-User"].ToString();
            if (string.IsNullOrWhiteSpace(id)) return Task.FromResult(AuthenticateResult.NoResult());
            return Task.FromResult(AuthenticateResult.Success(new AuthenticationTicket(
                new ClaimsPrincipal(new ClaimsIdentity([new Claim(ClaimTypes.NameIdentifier, id), new Claim(ClaimTypes.Name, id)], "LocalTest")),
                "LocalTest")));
        }
    }
}
