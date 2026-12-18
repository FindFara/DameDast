# Development and deployment

## Develop locally

Install the .NET 10 SDK and Docker with the Compose plugin. Start PostgreSQL from the repository root:

```sh
docker compose -f compose.postgres.yaml up -d --wait
```

Set the connection string in your shell.

```sh
export ConnectionStrings__Finance='Host=localhost;Port=5432;Database=damedast;Username=damedast;Password=damedast-local'
```

```powershell
$env:ConnectionStrings__Finance = 'Host=localhost;Port=5432;Database=damedast;Username=damedast;Password=damedast-local'
```

Then run:

```sh
dotnet run --project src/DameDast.Web -- --environment Development --urls http://localhost:5000
```

Open [localhost:5000](http://localhost:5000). Guest mode works without Google OAuth. To enable sample records, set `Features__DemoData=true` before starting the app and open `/?demo=1`.

## Run the checks

Keep the development PostgreSQL container running. The .NET integration tests create isolated databases. If you use another PostgreSQL server, point `DAMEDAST_TEST_POSTGRES` at a disposable test instance with a role that can create databases.

```sh
dotnet build DameDast.slnx -c Release
dotnet test DameDast.slnx -c Release --no-build
npm ci
npm test
```

Use Node.js 24.15 or newer in the 24.x line for the JavaScript checks. The production app serves the frontend directly from ASP.NET Core.

## Self-host

Copy `.env.example` to `.env`. Set `DOMAIN` to your hostname and `POSTGRES_PASSWORD` to a unique deployment password. Point DNS at the server and open ports 80 and 443 for Caddy.

```sh
docker compose up -d --build
```

The root `docker-compose.yml` runs the application, PostgreSQL, and Caddy. Only Caddy publishes ports. Back up PostgreSQL and the application's persistent key volume. See the [PostgreSQL guide](POSTGRESQL-fa.md) for migration and backup details.

With the example hostname, open `https://localhost`. Caddy uses a local certificate authority for localhost. Use the local development setup above if you prefer plain HTTP.

For Google sign-in, create a web OAuth client with the authorized callback `https://YOUR-DOMAIN/signin-google`. Set `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` in the deployment environment. For local use, add `http://localhost:5000/signin-google` and store the values with `dotnet user-secrets` under `Authentication:Google:ClientId` and `Authentication:Google:ClientSecret`. Set `PUSH_SUBJECT` to a contact URI if you enable Web Push.

For hosting outside Compose, configure `ReverseProxy__KnownProxy` when you control the proxy address. Enable `ReverseProxy__TrustAllProxies` only behind an edge that replaces incoming forwarding headers and is the application's sole ingress.


## Product smoke tests

With the Host running, install the locked JavaScript dependencies and run the platform test. The browser test can use an installed Chromium binary via `DAMEDAST_CHROMIUM`. To use Playwright's browser, install Chromium with `npx playwright install chromium`.

```sh
npm ci
DAMEDAST_UI_URL=http://127.0.0.1:5000 npm run test:platform
```
