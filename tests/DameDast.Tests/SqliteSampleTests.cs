using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using DameDast.Application.Features.FinanceRecords.Models;
using DameDast.Domain;
using DameDast.Web.Configuration;
using DameDast.WorkspaceEngine;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.FileProviders;
using Microsoft.Extensions.Hosting;
using Xunit;

namespace DameDast.Tests;

public sealed class SqliteSampleTests
{
    private static string Root
    {
        get
        {
            var directory = new DirectoryInfo(AppContext.BaseDirectory);
            while (directory is not null && !File.Exists(Path.Combine(directory.FullName, "DameDast.slnx"))) directory = directory.Parent;
            return directory?.FullName ?? throw new DirectoryNotFoundException("Repository root not found.");
        }
    }

    [Fact]
    public async Task CommittedSampleSupportsPasswordLoginAndRetainsEditsWithoutChangingOriginal()
    {
        var source = Path.Combine(Root, "examples", "sqlite-demo", "damedast-demo.db");
        var original = await File.ReadAllBytesAsync(source);
        var directory = Path.Combine(Root, ".local", "sample-test-" + Guid.NewGuid().ToString("N"));
        Directory.CreateDirectory(directory);
        var added = Guid.NewGuid();
        try
        {
            await using (var app = new SampleApp(directory, source))
            {
                using var client = app.CreateClient(new() { AllowAutoRedirect = false });
                Assert.Equal(HttpStatusCode.Unauthorized, (await client.GetAsync("/api/finance")).StatusCode);
                await Login(client);
                var session = await client.GetFromJsonAsync<JsonElement>("/api/session");
                Assert.True(session.GetProperty("authenticated").GetBoolean());
                Assert.False(session.GetProperty("demoEnabled").GetBoolean());
                Assert.False(session.GetProperty("isAdmin").GetBoolean());
                var snapshot = (await client.GetFromJsonAsync<Snapshot>("/api/finance"))!;
                Assert.Equal(3, snapshot.Records.Count(x => x.Kind == "account"));
                Assert.Contains(snapshot.Records, x => x.Kind == "transaction");
                Assert.Contains(snapshot.Records, x => x.Kind == "note");
                Assert.Contains(snapshot.Records, x => x.Kind == "languageVocabulary");
                Assert.Equal(5, snapshot.Records.Count(x => x.Kind == "externalSnapshot"));
                foreach (var product in new[] { "damedast", "dastpor", "sarosamoon", "sarzaboon" })
                    Assert.NotEmpty((await client.GetFromJsonAsync<WorkspaceLayout>($"/api/platform/{product}/workspace"))!.Widgets);
                var change = new Mutation(Guid.NewGuid(), added, "account", 0, false,
                    JsonSerializer.SerializeToElement(new Wallet("Saved working-copy edit", 42, "blue"), FinanceRules.Json));
                Assert.Equal(HttpStatusCode.OK, (await client.PostAsJsonAsync("/api/sync", new SyncRequest([change]))).StatusCode);
            }
            await using (var app = new SampleApp(directory, source))
            {
                using var client = app.CreateClient();
                await Login(client);
                Assert.Contains((await client.GetFromJsonAsync<Snapshot>("/api/finance"))!.Records, x => x.Id == added);
            }
            Assert.Equal(original, await File.ReadAllBytesAsync(source));
        }
        finally { Directory.Delete(directory, recursive: true); }
    }

    [Theory]
    [InlineData("Production", "Sqlite")]
    [InlineData("Development", "PostgreSql")]
    public void SampleCopyIsRestrictedToLocalSqliteDevelopment(string environment, string provider)
    {
        var configuration = new ConfigurationBuilder().AddInMemoryCollection(new Dictionary<string, string?>
        {
            ["Storage:Provider"] = provider, ["Storage:SqliteSeedFile"] = "sample.db"
        }).Build();
        Assert.Throws<InvalidOperationException>(() => SqliteSampleDatabase.Prepare(configuration, new TestEnvironment(environment)));
    }

    private static async Task Login(HttpClient client)
    {
        var session = await client.GetFromJsonAsync<JsonElement>("/api/session");
        client.DefaultRequestHeaders.Remove("X-CSRF-TOKEN");
        client.DefaultRequestHeaders.Add("X-CSRF-TOKEN", session.GetProperty("csrf").GetString());
        Assert.Equal(HttpStatusCode.NoContent, (await client.PostAsJsonAsync("/auth/password/login",
            new { username = "demo", password = "DameDastDemo2026!" })).StatusCode);
        session = await client.GetFromJsonAsync<JsonElement>("/api/session");
        client.DefaultRequestHeaders.Remove("X-CSRF-TOKEN");
        client.DefaultRequestHeaders.Add("X-CSRF-TOKEN", session.GetProperty("csrf").GetString());
    }

    private sealed class SampleApp(string directory, string source) : WebApplicationFactory<DameDast.Host.HostMarker>
    {
        protected override void ConfigureWebHost(IWebHostBuilder builder)
        {
            builder.UseEnvironment("Development");
            builder.ConfigureAppConfiguration((_, configuration) => configuration.AddInMemoryCollection(new Dictionary<string, string?>
            {
                ["Storage:Provider"] = "Sqlite", ["Storage:DataDirectory"] = directory,
                ["Storage:SqliteSeedFile"] = source,
                ["ConnectionStrings:LocalSqlite"] = "Data Source=" + Path.Combine(directory, "working.db"),
                ["Features:DemoData"] = "false",
                ["Authentication:Google:ClientId"] = "", ["Authentication:Google:ClientSecret"] = ""
            }));
        }
    }

    private sealed class TestEnvironment(string environment) : IHostEnvironment
    {
        public string EnvironmentName { get; set; } = environment;
        public string ApplicationName { get; set; } = "DameDast.Tests";
        public string ContentRootPath { get; set; } = Root;
        public IFileProvider ContentRootFileProvider { get; set; } = new NullFileProvider();
    }
}
