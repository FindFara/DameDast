import { escapeHtml as esc } from "../../../finance.js";
import { bilingual } from "../../shared/text.js";
const paths={refresh:'<path d="M20 7v5h-5M4 17v-5h5"/><path d="M6 7a7 7 0 0 1 11-2l3 3M4 16l3 3a7 7 0 0 0 11-2"/>',copy:'<rect x="8" y="8" width="12" height="13" rx="2"/><path d="M15 8V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h3"/>'};
const icon=type=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[type]}</svg>`;
export default function renderNetwork(c={}) {
 const title=c.widgetConfiguration?.title || bilingual("Network","شبکه");
 return `<section class="desk-network" data-network-widget aria-label="${esc(title)}" aria-busy="false">
  <header class="network-header"><h3>${esc(title)}</h3><button type="button" data-network-refresh aria-label="${bilingual("Refresh network","تازه‌سازی شبکه")}" title="${bilingual("Refresh network","تازه‌سازی شبکه")}">${icon('refresh')}</button></header>
  <div class="network-provider"><span class="network-flag" data-network-flag aria-hidden="true">◎</span><div><b data-network-country dir="auto">—</b><span data-network-provider dir="auto">—</span></div></div>
  <div class="network-address"><span class="network-label">${bilingual("Public IP address","آدرس IP عمومی")}</span><div><bdi data-network-ip dir="ltr">—</bdi><button type="button" data-network-copy disabled aria-label="${bilingual("Copy IP address","کپی آدرس IP")}" title="${bilingual("Copy IP address","کپی آدرس IP")}">${icon('copy')}</button></div></div>
  <div class="network-latency"><span class="network-label" title="${bilingual("Round-trip HTTP latency to Cloudflare, not an ICMP ping","زمان رفت‌وبرگشت HTTP به Cloudflare؛ پینگ ICMP نیست")}">${bilingual("HTTP ping · Cloudflare","پینگ HTTP · Cloudflare")}</span><div><span class="network-reading"><b data-network-latency dir="ltr">—</b><small>${bilingual("ms","میلی‌ثانیه")}</small></span><span class="network-quality" data-network-quality="unknown"><span class="network-bars" aria-hidden="true"><i></i><i></i><i></i><i></i></span><span data-network-quality-text>—</span></span></div></div>
  <footer class="network-footer"><span data-network-connection></span><span data-network-status role="status" aria-live="polite"></span></footer>
 </section>`;
}
