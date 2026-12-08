<h1 align="center">UserNetwork</h1>

<p align="center">
  <img src="UserNetwork.png" alt="UserNetwork icon" width="180" />
</p>

Click the toolbar icon. See your site, your connection, and 5 DNS resolvers race, all in one popup.

---

## ◆ What it checks

**01 · this_site**
Active tab's host, HTTP status, response time.

**02 · your_network**
Connection type, estimated downlink and round-trip time (`navigator.connection`), plus a real measured download speed against a public speed-test endpoint.

**03 · dns_resolvers**
Live latency to 5 public DNS resolvers, measured via DNS-over-HTTPS:

| Provider | IP |
|---|---|
| Cloudflare | `1.1.1.1` |
| Cloudflare | `1.0.0.1` |
| Google | `8.8.8.8` |
| Quad9 | `9.9.9.9` |
| AdGuard | `94.140.14.14` |

Everything re-runs on open, or on demand with the ⟳ button.

---

## ◆ Install

No Web Store listing yet, load it unpacked:

1. Clone or download this repo
2. Open `chrome://extensions`
3. Toggle **Developer mode** (top right)
4. Click **Load unpacked**, select this folder
5. Pin the icon and click it

## ◆ How the checks actually work

- **DNS latency** browsers can't query a raw UDP DNS server directly, so each provider is hit through its DNS-over-HTTPS JSON endpoint (`Accept: application/dns-json`) and timed. A resolver that blocks browser DoH shows `timeout` instead of a fabricated number.
- **Connection info** `navigator.connection` is Chromium-only. Shows `not available` elsewhere.
- **Download speed** fetches a ~1.5MB file from Cloudflare's public speed endpoint and times the transfer. Real throughput, not an estimate.
- **Site response time** a fresh, uncached `fetch()` to the active tab's URL, timed client-side.

## ◆ Stack

Manifest V3. Vanilla JS, HTML, CSS. No frameworks, no build step, no dependencies.

## ◆ Permissions

| Permission | Why |
|---|---|
| `activeTab`, `tabs` | Read the active tab's URL for the site check |
| `host_permissions` (DoH endpoints, `<all_urls>`) | Cross-origin fetch to DNS/speed endpoints and the active site, bypassing page CORS since these are extension-privileged requests |

Nothing is tracked, stored, or sent anywhere except the direct requests listed above.

---

## ◆ License

# [MIT](https://github.com/k9ddo/UserNetwork/blob/main/LICENSE)
