# Network widget

Add `Network` (`شبکه`) from the general workspace widget picker. The 3×4 card has its own renderer and stylesheet under `platform/damedast/components/network.*` and uses the workspace light/dark palette. It shows public IP, country, network organization, HTTP latency to Cloudflare, refresh, copy, and a browser connection estimate when that API is available.

`platform/damedast/network-data.js` requests identity directly from the browser using `https://ipapi.co/json/`, with `https://api64.ipify.org?format=json` as an IP-only fallback. This measures the browser's public exit address, including a VPN/proxy exit when present. Credentials and referrer are omitted. No account data, IP history or precise location is persisted. Provider fields may be unavailable if their API is blocked or rate-limited.

Latency is the median of three uncached HTTP header round trips to `https://speed.cloudflare.com/__down?bytes=0`. It includes browser/network/HTTP overhead; it is not ICMP ping, bandwidth, packet loss or wireless signal strength. Signal-style bars summarize HTTP latency only. This feature makes no upload or bulk download speed test requests.

`platform/damedast/network.js` shares a request cycle among visible instances, refreshes latency at most once per 30 seconds, and caches identity in memory for five minutes. Manual refresh and network changes fetch fresh identity. Previews never fetch. Hidden documents skip refresh; removed widgets stop the timer. Requests have timeouts and are aborted when connectivity changes or widgets detach. Offline and provider failures have explicit states; clipboard denial leaves the IP selectable.

The CSP `connect-src` allows only the three required service origins in addition to existing allowed origins. The service worker caches widget code/styles, not remote network information. No backend IP lookup is used, so deployment-server addresses cannot be mistaken for browser addresses.

Validation: `node --experimental-vm-modules --test tests/network-widget.test.mjs` (mocked network and DOM; no external traffic).

Provider documentation:

- https://ipapi.co/api/#complete-location-1
- https://www.ipify.org/
- https://github.com/cloudflare/speedtest/blob/main/README.md (zero-byte latency requests)
