# Deploying the modular upgrade

1. Stop the prior application instance, including background writers, during cutover. Take a PostgreSQL backup and retain the existing `data/keys` volume to preserve cookie compatibility.
2. Restore the backup to a separate test database. Set `ConnectionStrings__Finance` to that database. Run the new Host once and confirm it starts successfully.
3. Verify sample users, record IDs, revisions and counts in the new schemas. Verify layout initialization, a test write and an application disable/enable cycle.
4. Use the same procedure against the deployment database in the maintenance window. Keep the prior backup until the new release has been verified. A rollback to old code requires restoring the matching database backup, since old binaries use the original write paths.
5. For older SQLite deployments, run the existing `DameDast.DatabaseMigration` importer against an empty PostgreSQL database before the first modular Host startup.

The Host applies legacy EF migrations first, followed by each module's migrations and a single transactional import into the module stores. The importer takes a database lock, retains the legacy source and records its completion in `workspace."LegacyImports"`. A retry after rollback of the import starts with the original source. After completion, subsequent starts skip it. The import assumes the original database has stopped accepting legacy writes.

```sh
docker compose build
docker compose up -d
```

For local verification with .NET 10, set the connection string as shown in [DEVELOPMENT.md](DEVELOPMENT.md), then run these commands against a disposable database.

```sh
dotnet build DameDast.slnx
dotnet run --project src/DameDast.Web -- --environment Development
```

To inspect the SQL for an individual context after restoring dependencies and installing `dotnet-ef`, use the matching `--context` and module project.

```sh
dotnet ef migrations script --idempotent --context DastPorDbContext \
  --project src/Modules/DameDast.Modules.DastPor --startup-project src/DameDast.Web
```

The Host is the supported upgrade entry point because the schema-move steps rely on the legacy tables already being present.
