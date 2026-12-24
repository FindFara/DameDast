<div align="center">
  <img src="assets/logo.png" width="92" height="92" alt="DameDast logo">
  <h1>DameDast · دمِ دست</h1>
  <p>A bilingual workspace for personal finance and everyday planning.</p>
  <p>
    <a href="README-fa.md">فارسی</a> ·
    <a href="docs/DEVELOPMENT.md">Development guide</a> ·
    <a href="CONTRIBUTING.md">Contribute</a>
  </p>
  <a href="https://github.com/FindFara/DameDast/actions/workflows/ci.yml"><img alt="CI" src="https://github.com/FindFara/DameDast/actions/workflows/ci.yml/badge.svg?branch=main"></a>
</div>

## What you can do

- Track accounts, budgets, installments, and investments.
- Organize notes, tasks, routines, and language practice with a Persian calendar.
- Install the app as a PWA, start in guest mode, or configure Google sign-in to sync across devices.

## Run with a prepopulated SQLite database

With the .NET 10 SDK installed:

```sh
dotnet run --project src/DameDast.Web --launch-profile LocalSqliteSample
```

Open <http://localhost:5000/dastpor#profile> and sign in with `demo` / `DameDastDemo2026!`. The [sample database](examples/sqlite-demo/damedast-demo.db) is included in this repository; the profile creates a separate working copy. See the [sample guide](examples/sqlite-demo/README.md).

## Run with Docker

Copy `.env.example` to `.env` and set `POSTGRES_PASSWORD`. Then run:

```sh
docker compose up -d --build
```

Open the host set in `DOMAIN`. For local development, tests, and HTTPS setup, see the [development guide](docs/DEVELOPMENT.md).

| Path | What's inside |
| --- | --- |
| [`src/`](src/) | ASP.NET Core 10, browser frontend, and extension |
| [`tests/`](tests/) | .NET and JavaScript tests |
| [`docs/`](docs/) | Architecture, features, and deployment guides |
| [`assets/`](assets/) | README artwork |

[Report a bug or suggest a feature](https://github.com/FindFara/DameDast/issues/new/choose) · [Report a security issue privately](SECURITY.md)

## The four DameDast products

- DameDast (`/`) is the general desk for time, dates, links and browser tools.
- DastPor (`/dastpor`) brings together transactions, accounts, portfolios, installments and reporting.
- SarOSamoon (`/sarosamoon`) combines tasks, notes, calendar and RoozBeRooz routine tracking.
- SarZaboon (`/sarzaboon`) contains vocabulary, grammar, writing and flashcard review.

Open product routes on your running DameDast deployment. Use the application switcher to open and manage active products. Each product remembers its own widget layout.

See [Architecture](docs/ARCHITECTURE.md), [Modules](docs/MODULES.md), [Workspace engine](docs/WORKSPACE_ENGINE.md), [Widget development](docs/WIDGET_DEVELOPMENT.md), [Design system](docs/DESIGN_SYSTEM.md), [Database](docs/DATABASE.md) and [Migration guide](docs/MIGRATION_GUIDE.md) before upgrading an existing deployment.
