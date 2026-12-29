import { escapeHtml as esc } from "../../../finance.js";
import { bilingual } from "../../shared/text.js";
import { workspaceIcon } from "../../shared/workspace-icons.js";
export default function renderNetwork(c={}) {
 const title=c.widgetConfiguration?.title || bilingual("Network","شبکه");
 return `<section class="desk-network" data-network-widget aria-label="${esc(title)}" aria-busy="false">
  <header class="network-header"><h3>${esc(title)}</h3><span class="network-online" data-network-online></span></header>
  <div class="network-body"><div class="network-provider"><span class="network-flag" data-network-flag aria-hidden="true">◎</span><div><strong data-network-provider dir="auto">—</strong><button type="button" class="network-ip-copy" data-network-copy disabled aria-label="${bilingual("Copy IP address","کپی آدرس IP")}"><bdi data-network-ip dir="ltr">—</bdi></button></div></div>
  <div class="network-latency" title="${bilingual("HTTP round-trip to Cloudflare","زمان رفت‌وبرگشت HTTP به Cloudflare")}"><span class="network-reading"><b data-network-latency dir="ltr">—</b><small>ms</small></span><span class="network-quality" data-network-quality="unknown"><span data-network-quality-text>—</span></span></div></div>
  <button type="button" class="network-refresh" data-network-refresh aria-label="${bilingual("Refresh network","تازه‌سازی شبکه")}" title="${bilingual("Refresh network","تازه‌سازی شبکه")}">${workspaceIcon('refresh')}</button>
  <span class="sr-only" data-network-country></span><span class="sr-only" data-network-connection></span><span class="sr-only" data-network-status role="status" aria-live="polite"></span>
 </section>`;
}
