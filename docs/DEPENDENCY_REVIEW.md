# Dependency review

Date: 2026-12-21
Application snapshot reviewed: `6b1b4e94a4c460ef70dd79880c0b28afd75a9f88`
Baseline: `68a0686c3f0bc33dd75c79b3ffa29e1213374bc2`
Executed review: https://github.com/FindFara/DameDast/actions/runs/50757280867

## Result

- No third-party package names or versions were introduced or removed relative to the baseline: 17 unique direct NuGet package/version pairs and 7 direct npm development dependencies.
- The npm lockfile is identical to the baseline. Its 88 dependency entries resolve only to `https://registry.npmjs.org/` and all resolved entries carry integrity hashes.
- `npm audit --json` reported zero known vulnerabilities at every severity, including development dependencies.
- `npm audit signatures --json` completed successfully for the dependencies installed on the Linux runner: `invalid: []`, `missing: []`. The install reported 63 installed packages; other platform-specific optional packages were not installed on this runner.
- The NuGet vulnerability review included direct and transitive dependencies across the solution and reported no findings or query errors.
- `dotnet nuget verify --all` completed successfully for 113 restored `.nupkg` files.
- Package installation in the review job used `npm ci --ignore-scripts`. The only install-script flag in the npm lockfile belongs to `esbuild@0.28.2`, whose documented installation procedure downloads/checks its platform binary.
- NuGet uses the official `nuget.org` endpoint for packages and vulnerability information. No alternative NuGet feed is configured in this repository.

## Direct NuGet inventory

| Package | Version |
| --- | --- |
| Npgsql.EntityFrameworkCore.PostgreSQL | 10.0.0 |
| Microsoft.Extensions.Logging.Abstractions | 10.0.0 |
| MediatR | 12.5.0 |
| Microsoft.Extensions.DependencyInjection.Abstractions | 10.0.0 |
| Microsoft.Extensions.Http | 10.0.0 |
| Microsoft.Extensions.Hosting.Abstractions | 10.0.0 |
| System.Security.Cryptography.Pkcs | 10.0.15 |
| System.Security.Cryptography.Xml | 10.0.15 |
| WebPush | 1.0.13 |
| Microsoft.EntityFrameworkCore.Design | 10.0.0 |
| Microsoft.AspNetCore.Authentication.Google | 10.0.0 |
| Microsoft.NET.Test.Sdk | 17.14.1 |
| Microsoft.AspNetCore.Mvc.Testing | 10.0.0 |
| xunit | 2.9.3 |
| xunit.runner.visualstudio | 3.0.2 |
| Microsoft.Data.Sqlite | 10.0.0 |
| SQLitePCLRaw.bundle_e_sqlite3 | 2.1.14 |

## Scope and limits

This review checks dependency changes, configured package sources, known-vulnerability databases, package integrity/signatures and installation hooks. It is not a complete source-code or binary-behavior review of every upstream package, and a valid registry signature does not prove that a publisher's code is benign. The absence of known advisories is a point-in-time result, not a guarantee against unknown vulnerabilities or compromised maintainers.

The dedicated dependency-audit CI job retains strict restore behavior and checks advisory-query failures as well as findings. Local build exceptions for NU1900/NU1905 affect audit-service availability warnings only; actual vulnerability warnings remain errors and CI remains strict.

## Primary references

- npm audit and registry signatures: https://docs.npmjs.com/cli/v11/commands/npm-audit/
- NuGet dependency auditing: https://learn.microsoft.com/en-us/nuget/concepts/auditing-packages
- NuGet package listing: https://learn.microsoft.com/en-us/dotnet/core/tools/dotnet-package-list
- esbuild installation: https://esbuild.github.io/getting-started/
