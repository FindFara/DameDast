$ErrorActionPreference = 'Stop'
Push-Location (Split-Path $PSScriptRoot -Parent)
try {
    # Create an isolated fixture and working copy; keep every previous database.
    $sampleDirectory = Join-Path (Get-Location).Path ('.local/sqlite-sample-' + [Guid]::NewGuid().ToString('N'))
    New-Item -ItemType Directory -Path $sampleDirectory | Out-Null
    $seedFile = Join-Path $sampleDirectory 'seed.db'
    $workingFile = Join-Path $sampleDirectory 'working.db'
    npm run sample:sqlite -- $seedFile
    if ($LASTEXITCODE -ne 0) { throw 'Could not generate the SQLite sample. The app was not started.' }
    Write-Host "SQLite working copy: $workingFile"
    dotnet run --project src/DameDast.Web --launch-profile LocalSqliteSample -- `
        "--Storage:SqliteSeedFile=$seedFile" `
        "--Storage:DataDirectory=$sampleDirectory" `
        "--ConnectionStrings:LocalSqlite=Data Source=$workingFile"
    if ($LASTEXITCODE -ne 0) { throw 'The SQLite sample app exited with an error.' }
}
finally { Pop-Location }
