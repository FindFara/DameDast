# PostgreSQL storage

| Schema | Context | Owned data |
| --- | --- | --- |
| `identity` | `IdentityDbContext` | Users, roles, password hashes, analytics, push subscriptions and delivery receipts, application activation preferences |
| `workspace` | `WorkspaceDbContext` | DameDast workspace, widget instances, general records including bookmarks |
| `dastpor` | `DastPorDbContext` | DastPor workspace, widget instances, financial records and market tables |
| `sarosamoon` | `SarOSamoonDbContext` | SarOSamoon workspace, widget instances, productivity records, routines and daily check-ins, historical canvas exports |
| `sarzaboon` | `SarZaboonDbContext` | SarZaboon workspace, widget instances, language and learning records |
| `public` | Legacy `FinanceDb` | Initial migrations, sync ledger and exact idempotency receipts, archived original record rows and compatibility views |

Every module has its own `__EFMigrationsHistory`. Product workspaces have a unique user key, a revision for optimistic concurrency and a same-schema relationship to widget instances. Routine check-ins have a unique routine/date key. Identity keys are opaque user IDs. The product models have no navigation to identity entities.

The modular data import preserves record IDs, user IDs, versions, ordering, deletion markers and JSON. The original source rows are kept as a migration archive. Identity, market and whiteboard tables move by `SET SCHEMA`, preserving their rows and local keys. Compatibility views preserve known access to legacy table names for read and diagnostics. The market request's cross-module foreign key is removed after validating ownership through the authenticated identity contract.

Financial amounts in the existing API remain denominated in toman. Domain money values use `decimal`. Portfolio values preserve their recorded precision. The workspace account and cash flow totals use exact integer arithmetic in the browser.
