# DameDast architecture

A single ASP.NET Core Host composes five module projects and serves the existing PWA, browser extension distribution, and product frontend. The PostgreSQL connection configuration is shared. Each product owns its workspace, records, and migrations in its own schema.

```mermaid
flowchart TD
    C[Browser, PWA, extension] --> H[DameDast.Host]
    H --> I[Shared Identity]
    H --> W[DameDast]
    H --> D[DastPor]
    H --> P[SarOSamoon]
    H --> L[SarZaboon]
    H --> S[Legacy sync compatibility]
    W & D & P & L --> E[Workspace Engine]
    S --> B[Module record contracts]
    B --> W & D & P & L
    I --> PG[(One PostgreSQL database)]
    W & D & P & L --> PG
```

| Path | Responsibility |
| --- | --- |
| `src/DameDast.Web/DameDast.Host.csproj` | Host composition, HTTP middleware, authentication setup, static assets |
| `src/BuildingBlocks/DameDast.Contracts` | Application registration and identity lookup contracts |
| `src/BuildingBlocks/DameDast.WorkspaceEngine` | Product-scoped widget definitions, default layouts and validation |
| `src/BuildingBlocks/DameDast.PlatformPersistence` | Shared EF mapping and transaction support for workspace and legacy record storage |
| `src/Modules` | Identity, Workspace, DastPor, SarOSamoon and SarZaboon |
| `src/DameDast.Web/wwwroot/platform` | Shared product shell and separate product UI modules |
| `src/DameDast.Application`, `DameDast.Domain`, `DameDast.Infrastructure` | Existing use cases, validation and compatibility for the public sync API |
| `tests` | .NET, PostgreSQL, JavaScript and browser tests |

The Host references the modules. Module projects reference contracts and shared infrastructure and do not reference peer module projects. The Workspace Engine is independent of ASP.NET Core, EF, and the product projects. Modules use the authenticated user key. The market administration list uses the `IUserNames` contract to resolve display names.

The existing sync protocol sends a mixed batch with a shared user revision and operation IDs. A compatibility adapter reads and writes module record stores through their contract, within one PostgreSQL transaction. The common revision and receipts preserve retry, ordering, atomicity and support for old clients. Active product filtering happens at the server. Legacy application and domain services run from their existing paths during this transition.

The registry carries the canonical route, theme and navigation for each product. Add a new internal module by registering its application definition, scoped widgets, database and endpoints in the Host. Future domain or subdomain routing can select product metadata at the edge while retaining these contracts.
