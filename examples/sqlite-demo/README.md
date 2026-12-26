# Prepopulated SQLite sample

`damedast-demo.db` is a complete, synthetic SQLite database for local testing. It contains a local account, financial records, imported portfolio snapshots, notes, calendar tasks, projects, habits, language practice and default widget layouts for all four products.

From the repository root, with the .NET 10 SDK installed:

```sh
dotnet run --project src/DameDast.Web --launch-profile LocalSqliteSample
```

Open <http://localhost:5000/dastpor#profile> and sign in using:

- Username: `demo`
- Password: `DameDastDemo2026!`

Then open `/dastpor`, `/sarosamoon` or `/sarzaboon`. The sample account's records are loaded from SQLite after sign-in. Use the normal URLs without `?demo=1`.

On the first launch, the profile copies the committed database to `src/DameDast.Web/data/sqlite-sample/damedast-local.db`. Later launches keep that working copy and its edits. Stop the app and move the working copy aside if you want to start again from the committed sample. The original `LocalSqlite` profile keeps its separate database.

The account is a normal, non-admin test user using the application's password authentication. These published credentials and the sample file are for local testing only; the sample-copy option is restricted to Development with SQLite.

## Rebuild the fixture

The sample dates reflect when the file was generated. To generate a fresh file with dates relative to today, install Node.js 24 and the .NET 10 SDK, then run:

```sh
npm run sample:sqlite -- /absolute/path/to/new-sample.db
```

The generator refuses to replace an existing file. It uses the repository's `makeDemo()` and `demoPortfolio()` sample builders and the application's current database models, password hasher and module stores. It creates a new database without importing existing accounts, server keys, sessions or local data. Replace the committed sample only after checking the new file.

## If startup reports "The local SQLite test schema changed"

Update the code first. Schema fingerprints now normalize Windows and Linux line endings and accept existing fingerprints from either system, without removing records or ignoring real model changes.

If the sample was built with a genuinely older model, stop the app and run this from the repository root in PowerShell:

```powershell
.\scripts\run-fresh-sqlite-sample.ps1
```

This needs Node.js 24 and the .NET 10 SDK. It generates a new fixture with the current model, then launches `LocalSqliteSample` with an isolated working copy. It prints that copy's path and keeps all previous databases. The login remains `demo` / `DameDastDemo2026!`. Each invocation creates a separate sample; use the printed paths as configuration overrides to reopen that particular copy later.

