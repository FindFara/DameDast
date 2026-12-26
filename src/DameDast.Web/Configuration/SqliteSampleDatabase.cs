using DameDast.PlatformPersistence;
using Microsoft.Data.Sqlite;

namespace DameDast.Web.Configuration;

public static class SqliteSampleDatabase
{
    public static void Prepare(IConfiguration configuration, IHostEnvironment environment)
    {
        var configured = configuration["Storage:SqliteSeedFile"];
        if (string.IsNullOrWhiteSpace(configured)) return;
        if (!environment.IsDevelopment() || !DatabaseStorage.IsSqlite(configuration))
            throw new InvalidOperationException("The sample database is available only for local SQLite development.");
        var source = Path.GetFullPath(configured, environment.ContentRootPath);
        var destination = new SqliteConnectionStringBuilder(DatabaseStorage.SqliteConnectionString(configuration)).DataSource;
        if (string.Equals(source, destination, OperatingSystem.IsWindows() ? StringComparison.OrdinalIgnoreCase : StringComparison.Ordinal))
            throw new InvalidOperationException("Use a separate working copy of the sample database.");
        if (File.Exists(destination)) return;
        if (!File.Exists(source)) throw new FileNotFoundException("The repository SQLite sample database was not found.", source);
        var temporary = destination + ".copy-" + Guid.NewGuid().ToString("N");
        try
        {
            File.Copy(source, temporary);
            try { File.Move(temporary, destination, overwrite: false); }
            catch (IOException) when (File.Exists(destination)) { /* Another launch already created the working copy. */ }
        }
        finally { File.Delete(temporary); }
    }
}
