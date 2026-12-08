// ---- Config -----------------------------------------------------------

const DNS_PROVIDERS = [
  { name: "Cloudflare", ip: "1.1.1.1", url: "https://1.1.1.1/dns-query?name=example.com&type=A" },
  { name: "Cloudflare", ip: "1.0.0.1", url: "https://1.0.0.1/dns-query?name=example.com&type=A" },
  { name: "Google", ip: "8.8.8.8", url: "https://dns.google/resolve?name=example.com&type=A" },
  { name: "Quad9", ip: "9.9.9.9", url: "https://dns.quad9.net/dns-query?name=example.com&type=A" },
  { name: "AdGuard", ip: "94.140.14.14", url: "https://dns.adguard-dns.com/resolve?name=example.com&type=A" },
];

const SPEED_TEST_URL = "https://speed.cloudflare.com/__down?bytes=1500000"; // ~1.5MB
const FETCH_TIMEOUT_MS = 4000;

// ---- Helpers ------------------------------------------------------------

function withTimeout(promise, ms) {
  return Promise.race([
    promise,
    new Promise((_, reject) => setTimeout(() => reject(new Error("timeout")), ms)),
  ]);
}

function latencyClass(ms) {
  if (ms < 60) return "latency-good";
  if (ms < 150) return "latency-warn";
  return "latency-bad";
}

function fmtMs(ms) {
  return `${Math.round(ms)} ms`;
}

// ---- Site speed check -----------------------------------------------------

async function checkSite() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  const siteTimeEl = document.getElementById("site-time");
  const siteStatusEl = document.getElementById("site-status");
  const siteUrlEl = document.getElementById("site-url");
  const siteHostEl = document.getElementById("site-host");

  if (!tab || !tab.url || !/^https?:\/\//.test(tab.url)) {
    siteUrlEl.textContent = "n/a";
    siteHostEl.textContent = "No active site";
    siteTimeEl.textContent = "—";
    siteStatusEl.textContent = "—";
    return;
  }

  const url = new URL(tab.url);
  siteUrlEl.textContent = url.hostname;
  siteHostEl.textContent = url.hostname;

  const start = performance.now();
  try {
    const res = await withTimeout(fetch(tab.url, { method: "GET", cache: "no-store" }), FETCH_TIMEOUT_MS);
    const elapsed = performance.now() - start;
    siteTimeEl.innerHTML = `<span class="${latencyClass(elapsed)}">${fmtMs(elapsed)}</span>`;
    siteStatusEl.textContent = res.status ? `${res.status} ${res.ok ? "OK" : ""}`.trim() : "reachable";
  } catch (e) {
    siteTimeEl.textContent = "failed";
    siteStatusEl.textContent = "unreachable";
  }
}

// ---- Network info (browser-reported + measured throughput) --------------

function showConnectionInfo() {
  const typeEl = document.getElementById("net-type");
  const downlinkEl = document.getElementById("net-downlink");
  const rttEl = document.getElementById("net-rtt");

  const conn = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
  if (!conn) {
    typeEl.textContent = "not available";
    downlinkEl.textContent = "not available";
    rttEl.textContent = "not available";
    return;
  }
  typeEl.textContent = conn.effectiveType ? conn.effectiveType.toUpperCase() : "unknown";
  downlinkEl.textContent = conn.downlink ? `~${conn.downlink} Mbps` : "unknown";
  rttEl.textContent = conn.rtt ? `${conn.rtt} ms` : "unknown";
}

async function measureThroughput() {
  const speedEl = document.getElementById("net-speed");
  const start = performance.now();
  try {
    const res = await withTimeout(fetch(`${SPEED_TEST_URL}&t=${Date.now()}`, { cache: "no-store" }), 8000);
    const blob = await res.blob();
    const elapsedSec = (performance.now() - start) / 1000;
    const bits = blob.size * 8;
    const mbps = bits / elapsedSec / 1_000_000;
    speedEl.innerHTML = `<span class="${mbps > 20 ? "latency-good" : mbps > 5 ? "latency-warn" : "latency-bad"}">${mbps.toFixed(1)} Mbps</span>`;
  } catch (e) {
    speedEl.textContent = "test failed";
  }
}

// ---- DNS resolver latency -------------------------------------------------

function renderDnsRows() {
  const body = document.getElementById("dns-body");
  body.innerHTML = "";
  DNS_PROVIDERS.forEach((p, i) => {
    const tr = document.createElement("tr");
    tr.id = `dns-row-${i}`;
    tr.innerHTML = `
      <td class="dns-name">${p.name}</td>
      <td class="dns-ip">${p.ip}</td>
      <td id="dns-latency-${i}"><span class="pending">testing…</span></td>
    `;
    body.appendChild(tr);
  });
}

async function testDnsProvider(provider, index) {
  const cell = document.getElementById(`dns-latency-${index}`);
  const start = performance.now();
  try {
    const res = await withTimeout(
      fetch(provider.url, { headers: { accept: "application/dns-json" }, cache: "no-store" }),
      FETCH_TIMEOUT_MS
    );
    if (!res.ok) throw new Error("bad status");
    const elapsed = performance.now() - start;
    cell.innerHTML = `<span class="${latencyClass(elapsed)}">${fmtMs(elapsed)}</span>`;
  } catch (e) {
    cell.innerHTML = `<span class="latency-bad">timeout</span>`;
  }
}

async function testAllDns() {
  renderDnsRows();
  await Promise.all(DNS_PROVIDERS.map((p, i) => testDnsProvider(p, i)));
}

// ---- Orchestration --------------------------------------------------------

function setLastUpdated() {
  const el = document.getElementById("last-updated");
  el.textContent = `Last checked ${new Date().toLocaleTimeString()}`;
}

async function runAllChecks() {
  document.getElementById("site-time").innerHTML = '<span class="pending">testing…</span>';
  document.getElementById("net-speed").innerHTML = '<span class="pending">testing…</span>';
  showConnectionInfo();
  await Promise.all([checkSite(), measureThroughput(), testAllDns()]);
  setLastUpdated();
}

document.addEventListener("DOMContentLoaded", runAllChecks);
document.getElementById("refresh-btn").addEventListener("click", runAllChecks);
