# Network widget

Add `Network` (`شبکه`) from the general workspace widget picker. The 3×4 card has its own renderer and stylesheet under `platform/damedast/components/network.*` and uses the workspace light/dark palette. It shows public IP, country, network organization, HTTP latency to Cloudflare, refresh, copy, and a browser connection estimate when that API is available.

## IPMYP identity source

`platform/damedast/network-data.js` requests `/api/platform/network/identity` from the application. `NetworkController` calls `https://api.ipmyp.ir/json/{ip}` and maps IPMYP's `query`, `countryCode`, `country`, `org`/`isp` and `city` fields. The upstream host is fixed, only parsed external IP addresses are accepted, and mismatched upstream addresses are rejected. This avoids the missing cross-origin response headers on IPMYP's public API.

By default, the controller uses `HttpContext.Connection.RemoteIpAddress` after the application's existing `UseForwardedHeaders` middleware. Configure trusted forwarding proxies correctly when deploying behind a reverse proxy; raw forwarded headers are never manually trusted by this controller. It does not use a server-side "my IP" request, which would return the deployment server's address.

A localhost or private LAN connection cannot identify the browser's public exit address. If the primary lookup fails, the browser may use `https://api64.ipify.org?format=json` to obtain its own public IP, then send that address to the same application endpoint for an IPMYP lookup. If the provider remains unavailable, the widget can still show the observed IP without inventing country or provider details. A VPN/proxy exit is shown when that is the observed public route.

Browser requests omit credentials and referrer. No account data is sent to IPMYP, no IP history is written to persistent storage, and no precise location is persisted. Successful server lookups are cached in memory per address for five minutes; upstream HTTP 429 responses trigger a one-minute backoff. The named HTTP client has a six-second timeout and a 64 KiB response buffer cap. Browser responses are `no-store`.

## Latency and lifecycle

Latency remains the median of three uncached HTTP header round trips to `https://speed.cloudflare.com/__down?bytes=0`. It includes browser/network/HTTP overhead; it is not ICMP ping, bandwidth, packet loss or wireless signal strength. Signal-style bars summarize HTTP latency only. This feature makes no upload or bulk download speed test requests.

`platform/damedast/network.js` shares a request cycle among visible instances, refreshes latency at most once per 30 seconds, and caches identity in browser memory for five minutes. Manual refresh and network changes fetch fresh identity. Previews never fetch. Hidden documents skip refresh; removed widgets stop the timer. Requests have timeouts and are aborted when connectivity changes or widgets detach. Offline and provider failures have explicit states; clipboard denial leaves the IP selectable.

Browser CSP permits ipify for the public-IP fallback and Cloudflare for latency, in addition to existing allowed origins. IPMYP requests run only on the backend. The service worker caches widget code/styles, not network information.

## Validation

- `node --experimental-vm-modules --test tests/network-widget.test.mjs`: mocked network and DOM behavior, IPMYP response mapping, localhost fallback, cancellation and Cloudflare latency.
- `dotnet test tests/DameDast.Tests --filter FullyQualifiedName~NetworkControllerTests`: matching/cached responses, private address handling, explicit public IP lookup, mismatched upstream addresses and rate-limit backoff.

Provider documentation:

- https://ipmyp.ir/docs/
- https://www.ipify.org/
- https://github.com/cloudflare/speedtest/blob/main/README.md (zero-byte latency requests)
