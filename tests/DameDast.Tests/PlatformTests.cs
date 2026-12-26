using Xunit;
using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using DameDast.Application.Features.FinanceRecords.Models;
using DameDast.Domain;
using DameDast.Infrastructure;
using DameDast.Infrastructure.Persistence.Repositories;
using DameDast.Modules.SarOSamoon.Features.RoozBeRooz;
using DameDast.WorkspaceEngine;
using Microsoft.EntityFrameworkCore;
using Npgsql;

namespace DameDast.Tests;

public sealed class PlatformTests
{
    [Fact]
    public void FinanceChartVariantsAreValidatedByTheRegistry()
    {
        var registry = new WidgetRegistry([new Modules.DastPor.DastPorWidgets()]);
        var item = new WidgetPlacement(Guid.NewGuid(), "dastpor.year-income", 0, 0, 6, 4,
            JsonSerializer.SerializeToElement(new { chartType = "area" }));
        registry.Validate("dastpor", [item]);
        registry.Validate("dastpor", [item with { Configuration = JsonSerializer.SerializeToElement(new { chartType = "pie" }) }]);
        foreach (var value in new object[] { "script", 1, true })
            Assert.Throws<LayoutValidationException>(() => registry.Validate("dastpor",
                [item with { Configuration = JsonSerializer.SerializeToElement(new { chartType = value }) }]));
    }

    [Fact]
    public void WideBoardPreservesUnplacedLegacyItemsAndAcceptsAdditionalColumns()
    {
        var registry = new WidgetRegistry([new Modules.Workspace.WorkspaceWidgets()]);
        foreach (var height in new[] { 2, 4, 6 })
            registry.Validate("damedast", [new WidgetPlacement(Guid.NewGuid(), "damedast.prices", 0, 0, 3, height, null)]);
        foreach (var key in new[] { "damedast.stopwatch", "damedast.timer" })
            registry.Validate("damedast", [new WidgetPlacement(Guid.NewGuid(), key, 0, 0, 2, 2, null)]);
        var oldTools = new WidgetPlacement(Guid.NewGuid(), "damedast.tools", 0, 0, 3, 6, null);
        var normalizedTools = registry.Fit("damedast", [oldTools]).Single();
        Assert.Equal(6, normalizedTools.Height);
        foreach (var size in new[] { (3,3), (3,6), (2,4), (2,6) })
            registry.Validate("damedast", [new WidgetPlacement(Guid.NewGuid(), "damedast.tools", 0, 0, size.Item1, size.Item2, null)]);
        var oldPrice = new WidgetPlacement(Guid.NewGuid(), "damedast.prices", 0, 0, 2, 4, null);
        Assert.Equal(3, registry.Fit("damedast",[oldPrice]).Single().Width);
        Assert.Equal(oldTools.Id, normalizedTools.Id);
        registry.Validate("damedast", [normalizedTools]);
        var tiles = Enumerable.Range(0,WidgetRegistry.MaximumWidgets).Select(i => new WidgetPlacement(Guid.NewGuid(),"damedast.bookmark",i%WidgetRegistry.Columns,i/WidgetRegistry.Columns,1,1,null)).ToArray();
        registry.Validate("damedast",tiles);
        registry.Validate("damedast", [tiles[0] with {PositionX=23}]);
        Assert.Throws<LayoutValidationException>(()=>registry.Validate("damedast",[tiles[0] with {PositionX=WidgetRegistry.Columns}]));
        Assert.Throws<LayoutValidationException>(()=>registry.Validate("damedast",[tiles[0] with {PositionY=10}]));
        var old = tiles[0] with {PositionX=100,PositionY=100};
        var fitted = registry.Fit("damedast",tiles.Append(old with {Id=Guid.NewGuid()}).ToArray());
        Assert.Equal(WidgetRegistry.MaximumWidgets+1,fitted.Count);
        Assert.Equal(-1,fitted[^1].PositionX);
        Assert.Equal(old.Configuration,fitted[^1].Configuration);
    }

    [Fact]
    public async Task RetiredDeskWidgetsDisappearFromExistingWorkspacesAndCannotBeAddedBack()
    {
        await using var app = new FinanceTests.TestApp();
        using var client = await Client(app, "retired-widgets");
        var initial = await ReadWorkspace(client, "damedast");
        var retired = new Modules.Workspace.WorkspaceWidgets().RetiredWidgets;
        Assert.Equal(5, retired.Count);
        Assert.DoesNotContain(initial.Widgets, item => retired.Contains(item.WidgetKey));

        var registry = new WidgetRegistry([new Modules.Workspace.WorkspaceWidgets()]);
        Assert.DoesNotContain(registry.GetWidgets("damedast"), item => retired.Contains(item.Key));
        var old = retired.Select(key => new WidgetPlacement(Guid.NewGuid(), key, 0, 0, 4, 4, null)).ToArray();
        // Simulate records persisted before retirement, including an unplaced instance.
        await using (var db = new NpgsqlConnection(app.Database.ConnectionString))
        {
            await db.OpenAsync();
            foreach (var item in old)
            {
                await using var command = new NpgsqlCommand("""
                    INSERT INTO workspace."WidgetInstances"
                        ("WorkspaceId","Id","WidgetKey","PositionX","PositionY","Width","Height","CreatedAt","UpdatedAt")
                    VALUES (@workspace,@id,@key,-1,-1,4,4,now(),now())
                    """, db);
                command.Parameters.AddWithValue("workspace", initial.Id);
                command.Parameters.AddWithValue("id", item.Id);
                command.Parameters.AddWithValue("key", item.WidgetKey);
                await command.ExecuteNonQueryAsync();
            }
        }

        var current = await ReadWorkspace(client, "damedast");
        Assert.Equal(initial.Widgets.Select(item => item.Id), current.Widgets.Select(item => item.Id));
        foreach (var item in old)
            Assert.Equal(HttpStatusCode.BadRequest, (await client.PutAsJsonAsync("/api/platform/damedast/workspace",
                new SaveLayout(current.Revision, [item]))).StatusCode);
        Assert.Equal(HttpStatusCode.OK, (await client.PutAsJsonAsync("/api/platform/damedast/workspace",
            new SaveLayout(current.Revision, current.Widgets))).StatusCode);
        Assert.Equal(current.Widgets.Select(item => item.Id), (await ReadWorkspace(client, "damedast")).Widgets.Select(item => item.Id));
    }

    [Fact]
    public void EngineRejectsForeignWidgetsOverlapsAndInvalidSettings()
    {
        var registry = new WidgetRegistry([
            new Modules.Workspace.WorkspaceWidgets(), new Modules.DastPor.DastPorWidgets(),
            new Modules.SarOSamoon.SarOSamoonWidgets(), new Modules.SarZaboon.SarZaboonWidgets()
        ]);
        var desk = registry.CreateDefault("damedast");
        registry.Validate("damedast", desk);
        Assert.Throws<LayoutValidationException>(() => registry.Validate("damedast", registry.CreateDefault("dastpor")));
        Assert.Throws<LayoutValidationException>(() => registry.Validate("damedast", [desk[0], desk[0] with { Id = Guid.NewGuid() }]));
        Assert.Throws<LayoutValidationException>(() => registry.Validate("damedast", [desk[0] with { Width = int.MaxValue }]));
        Assert.Throws<LayoutValidationException>(() => registry.Validate("damedast",
            [desk[0] with { Configuration = JsonSerializer.SerializeToElement(new { title = 7 }) }]));
        Assert.Throws<LayoutValidationException>(() => registry.Validate("damedast",
            [desk[0] with { Configuration = JsonSerializer.SerializeToElement(new { unrelated = true }) }]));
        Assert.DoesNotContain(typeof(WidgetRegistry).Assembly.GetReferencedAssemblies(), reference => reference.Name!.StartsWith("DameDast.Modules."));
        var module = typeof(Modules.SarOSamoon.SarOSamoonDbContext).Assembly;
        Assert.DoesNotContain(module.GetReferencedAssemblies(), reference => reference.Name!.StartsWith("DameDast.Modules."));
    }

    [Fact]
    public async Task WorkspaceSavesAreUserScopedVersionedAndEnforceActivation()
    {
        await using var app = new FinanceTests.TestApp();
        using var anonymous = app.CreateClient();
        Assert.Equal(HttpStatusCode.Unauthorized, (await anonymous.GetAsync("/api/platform/dastpor/workspace")).StatusCode);
        using var alice = await Client(app, "alice");
        using var bob = await Client(app, "bob");

        var initial = await Task.WhenAll(Enumerable.Range(0, 3).Select(_ => ReadWorkspace(alice, "dastpor")));
        Assert.Single(initial.Select(layout => layout.Id).Distinct());
        var other = await ReadWorkspace(bob, "dastpor");
        Assert.NotEqual(initial[0].Id, other.Id);
        var desk = await ReadWorkspace(alice, "damedast");
        var malicious = new SaveLayout(initial[0].Revision, [desk.Widgets[0]]);
        Assert.Equal(HttpStatusCode.BadRequest, (await alice.PutAsJsonAsync("/api/platform/dastpor/workspace", malicious)).StatusCode);

        var customized = initial[0].Widgets.Skip(1).ToArray();
        customized[0] = customized[0] with { Configuration = JsonSerializer.SerializeToElement(new { title = "Personal balance" }) };
        var update = new SaveLayout(initial[0].Revision, customized);
        Assert.Equal(HttpStatusCode.OK, (await alice.PutAsJsonAsync("/api/platform/dastpor/workspace", update)).StatusCode);
        Assert.Equal(HttpStatusCode.Conflict, (await alice.PutAsJsonAsync("/api/platform/dastpor/workspace", update)).StatusCode);
        var read = await ReadWorkspace(alice, "dastpor");
        Assert.Equal("Personal balance", read.Widgets.Single(x => x.Id == customized[0].Id).Configuration!.Value.GetProperty("title").GetString());
        Assert.Equal(other.Widgets.Select(x => x.Id), (await ReadWorkspace(bob, "dastpor")).Widgets.Select(x => x.Id));

        var wallet = Mutation("account", new Wallet("Personal", 100, "teal"));
        Assert.Equal(HttpStatusCode.OK, (await alice.PostAsJsonAsync("/api/sync", new SyncRequest([wallet]))).StatusCode);
        Assert.Equal(HttpStatusCode.NoContent, (await alice.PutAsJsonAsync("/api/platform/applications/dastpor", new { enabled = false })).StatusCode);
        Assert.Equal(HttpStatusCode.Forbidden, (await alice.GetAsync("/api/platform/dastpor/workspace")).StatusCode);
        Assert.Equal(HttpStatusCode.Forbidden, (await alice.GetAsync("/api/portfolio")).StatusCode);
        Assert.Empty((await alice.GetFromJsonAsync<Snapshot>("/api/finance"))!.Records);
        Assert.Equal(HttpStatusCode.Forbidden, (await alice.PostAsJsonAsync("/api/sync", new SyncRequest([wallet with { Id = Guid.NewGuid(), OperationId = Guid.NewGuid() }]))).StatusCode);
        Assert.Equal(HttpStatusCode.NoContent, (await alice.PutAsJsonAsync("/api/platform/applications/dastpor", new { enabled = true })).StatusCode);
        Assert.Contains((await alice.GetFromJsonAsync<Snapshot>("/api/finance"))!.Records, x => x.Id == wallet.Id);
        Assert.Equal(read.Id, (await ReadWorkspace(alice, "dastpor")).Id);
        Assert.Equal(HttpStatusCode.OK, (await alice.PostAsJsonAsync("/api/platform/dastpor/workspace/reset", new { revision = read.Revision })).StatusCode);
        Assert.Contains((await alice.GetFromJsonAsync<Snapshot>("/api/finance"))!.Records, x => x.Id == wallet.Id);
    }

    [Fact]
    public async Task WidgetSizeIsChosenOnCreationAndCannotBeChangedLater()
    {
        await using var app = new FinanceTests.TestApp();
        using var client = await Client(app, "size-choice");
        var initial = await ReadWorkspace(client, "damedast");
        // Use an otherwise empty layout so collision validation cannot mask the size rule.
        var item = new WidgetPlacement(Guid.NewGuid(), "damedast.bookmark", 0, 0, 2, 1,
            JsonSerializer.SerializeToElement(new { title = "Bookmark", url = "https://example.com/" }));
        Assert.Equal(HttpStatusCode.OK, (await client.PutAsJsonAsync("/api/platform/damedast/workspace", new SaveLayout(initial.Revision, [item]))).StatusCode);
        var created = await ReadWorkspace(client, "damedast");
        Assert.Equal(2, created.Widgets.Single().Width);
        Assert.Equal(HttpStatusCode.BadRequest, (await client.PutAsJsonAsync("/api/platform/damedast/workspace",
            new SaveLayout(created.Revision, [item with { Width = 3 }]))).StatusCode);
        var unchanged = await ReadWorkspace(client, "damedast");
        Assert.Equal(created.Revision, unchanged.Revision);
        Assert.Equal(2, unchanged.Widgets.Single().Width);
        Assert.Equal(HttpStatusCode.OK, (await client.PutAsJsonAsync("/api/platform/damedast/workspace",
            new SaveLayout(unchanged.Revision, [item with { PositionX = 23, PositionY = 3 }]))).StatusCode);
        var moved = await ReadWorkspace(client, "damedast");
        Assert.Equal(23, moved.Widgets.Single().PositionX);
        Assert.Equal(HttpStatusCode.OK, (await client.PutAsJsonAsync("/api/platform/damedast/workspace", new SaveLayout(moved.Revision, []))).StatusCode);
        Assert.Empty((await ReadWorkspace(client, "damedast")).Widgets);
    }

    [Fact]
    public async Task MigratesPreviousDatabasePreservingArchiveOrderIdsAndReceipts()
    {
        await using var app = new FinanceTests.TestApp();
        var note = Mutation("note", new { title = "Original note", body = "", color = "sage", tags = Array.Empty<string>(), pinned = false });
        var account = Mutation("account", new Wallet("Legacy", 100, "teal"));
        var deleted = account with { OperationId = Guid.NewGuid(), ExpectedVersion = 1, Delete = true };
        var clockId = Guid.NewGuid();
        var layout = Mutation("workbench", new WorkbenchLayout(3, 24, 12, null,
            [new WorkbenchWidget(clockId, "clock", 2, 0, 8, 4)]));
        await using (var old = app.Database.CreateDbContext())
        {
            await old.Database.MigrateAsync();
            var legacy = new FinanceRepository(app.Database, TimeProvider.System);
            await legacy.ApplyAsync("alice", [account, deleted, layout], default);
            // Historical JSON may predate current validation. The importer copies its stored representation.
            await old.Database.ExecuteSqlInterpolatedAsync($"""
                INSERT INTO "FinanceRecords" ("UserId","Id","Kind","Version","Deleted","SortOrder","Data")
                VALUES ('alice', {note.Id}, 'note', 3, false, 9, CAST({note.Data.GetRawText()} AS jsonb))
                """);
        }

        using var alice = await Client(app, "alice");
        var snapshot = (await alice.GetFromJsonAsync<Snapshot>("/api/finance"))!;
        Assert.Equal(new[] { account.Id, layout.Id, note.Id }, snapshot.Records.Select(x => x.Id));
        Assert.True(snapshot.Records[0].Deleted);
        Assert.Equal(2, snapshot.Records[0].Version);
        Assert.Equal(3, snapshot.Records[2].Version);
        var receiptRetry = await alice.PostAsJsonAsync("/api/sync", new SyncRequest([deleted]));
        Assert.Equal(snapshot.Revision, (await receiptRetry.Content.ReadFromJsonAsync<Snapshot>())!.Revision);
        Assert.Contains((await ReadWorkspace(alice, "damedast")).Widgets, x => x.Id == clockId && x.PositionX == 1);

        await using var db = new NpgsqlConnection(app.Database.ConnectionString);
        await db.OpenAsync();
        foreach (var schema in new[] { "identity", "workspace", "dastpor", "sarosamoon", "sarzaboon" })
        {
            await using var command = new NpgsqlCommand($"SELECT COUNT(*) FROM {schema}.\"__EFMigrationsHistory\"", db);
            Assert.True((long)(await command.ExecuteScalarAsync())! > 0);
        }
        await using var owned = new NpgsqlCommand("""
            SELECT (SELECT count(*) FROM dastpor."Records" WHERE "UserId"='alice' AND "Kind"='account'),
                   (SELECT count(*) FROM sarosamoon."Records" WHERE "UserId"='alice' AND "Kind"='note'),
                   (SELECT count(*) FROM workspace."Records" WHERE "UserId"='alice' AND "Kind"='workbench')
            """, db);
        await using var results = await owned.ExecuteReaderAsync();
        Assert.True(await results.ReadAsync());
        Assert.Equal(new long[] { 1, 1, 1 }, new long[] { results.GetInt64(0), results.GetInt64(1), results.GetInt64(2) });
    }

    [Fact]
    public void ScheduleAndStreakUseScheduledDaysAndTheRoutineTimeZone()
    {
        var routine = Settings(new DateOnly(2026, 12, 14)) with { Frequency = RoutineFrequency.SelectedWeekdays, Weekdays = [1, 3, 5] };
        var monday = routine.StartDate;
        Assert.True(RoutineSchedule.IsScheduled(routine, monday));
        Assert.False(RoutineSchedule.IsScheduled(routine, monday.AddDays(1)));
        var history = new Dictionary<DateOnly, string> { [monday] = "completed", [monday.AddDays(2)] = "completed", [monday.AddDays(4)] = "skipped" };
        Assert.Equal((2, 2), RoutineSchedule.Streak(routine, monday.AddDays(7), history));
        history[monday.AddDays(7)] = "missed";
        Assert.Equal((0, 2), RoutineSchedule.Streak(routine, monday.AddDays(7), history));
        Assert.Equal(monday.AddDays(1), RoutineSchedule.Today(routine, new DateTimeOffset(2026, 12, 14, 21, 0, 0, TimeSpan.Zero)));
        var interval = routine with { Frequency = RoutineFrequency.EveryNDays, Interval = 3, EndDate = monday.AddDays(5) };
        Assert.True(RoutineSchedule.IsScheduled(interval, monday.AddDays(3)));
        Assert.False(RoutineSchedule.IsScheduled(interval, monday.AddDays(6)));
    }

    [Fact]
    public async Task RoutineLogsAreOwnedAndHistoricalTargetsSurviveArchiveAndChanges()
    {
        await using var app = new FinanceTests.TestApp();
        using var alice = await Client(app, "alice");
        using var bob = await Client(app, "bob");
        const string endpoint = "/api/platform/sarosamoon/routines";
        var date = DateOnly.FromDateTime(DateTime.UtcNow.AddDays(-1));
        var settings = Settings(date);
        var create = await alice.PostAsJsonAsync(endpoint, settings);
        Assert.Equal(HttpStatusCode.OK, create.StatusCode);
        var id = (await create.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("id").GetGuid();
        var uri = $"{endpoint}/{id}/logs/{date:yyyy-MM-dd}";
        var value = new RoutineCheckIn(RoutineState.Recorded, 8, null, null);
        Assert.Equal(HttpStatusCode.NotFound, (await bob.PutAsJsonAsync(uri, value)).StatusCode);
        Assert.Equal(HttpStatusCode.NoContent, (await alice.PutAsJsonAsync(uri, value)).StatusCode);
        Assert.Equal(HttpStatusCode.NoContent, (await alice.PutAsJsonAsync($"{endpoint}/{id}", settings with { TargetValue = 10 })).StatusCode);
        var original = Assert.Single((await alice.GetFromJsonAsync<RoutineProgress[]>($"{endpoint}?date={date:yyyy-MM-dd}"))!);
        Assert.Equal("completed", original.Selected.Status);
        Assert.Equal(8, original.Selected.Target);
        Assert.Equal(HttpStatusCode.NoContent, (await alice.PutAsJsonAsync($"{endpoint}/{id}/archive", new { archived = true })).StatusCode);
        Assert.Empty((await alice.GetFromJsonAsync<RoutineProgress[]>(endpoint))!);
        Assert.Single((await alice.GetFromJsonAsync<RoutineProgress[]>($"{endpoint}?archived=true"))!);
        Assert.Equal(HttpStatusCode.NoContent, (await alice.PutAsJsonAsync($"{endpoint}/{id}/archive", new { archived = false })).StatusCode);
        Assert.Equal(1, Assert.Single((await alice.GetFromJsonAsync<RoutineProgress[]>(endpoint))!).LongestStreak);
    }

    private static RoutineSettings Settings(DateOnly start) => new("Water", null, null, "#087d77", null,
        RoutineTracking.Numeric, 8, "cups", RoutineFrequency.Daily, [], null, null, start, null, "Asia/Tehran", null);

    private static Mutation Mutation(string kind, object data) =>
        new(Guid.NewGuid(), Guid.NewGuid(), kind, 0, false, JsonSerializer.SerializeToElement(data, FinanceRules.Json));

    private static async Task<HttpClient> Client(FinanceTests.TestApp app, string user)
    {
        var client = app.CreateClient();
        client.DefaultRequestHeaders.Add("X-Test-User", user);
        var session = await client.GetFromJsonAsync<JsonElement>("/api/session");
        client.DefaultRequestHeaders.Add("X-CSRF-TOKEN", session.GetProperty("csrf").GetString());
        return client;
    }

    private static async Task<WorkspaceLayout> ReadWorkspace(HttpClient client, string key) =>
        (await client.GetFromJsonAsync<WorkspaceLayout>($"/api/platform/{key}/workspace"))!;
}
