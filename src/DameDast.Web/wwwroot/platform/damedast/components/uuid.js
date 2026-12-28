import { escapeHtml as esc } from "../../../finance.js";
import { bilingual } from "../../shared/text.js";
import { developerButton } from "./shared/developer-shell.js";
export default function render(c={}) {
 const title=c.widgetConfiguration?.title || bilingual('UUID generator','سازندهٔ UUID');
 return `<section class="desk-developer-tool desk-uuid-tool" data-programming-widget="uuid" data-dev-id="${esc(c.widgetId || '')}" aria-label="${esc(title)}"><h3>${esc(title)}</h3><div class="uuid-controls"><div class="uuid-output-field" dir="ltr"><button type="button" class="uuid-copy" data-dev-action="copy" disabled aria-label="${bilingual('Copy UUID','کپی UUID')}" title="${bilingual('Copy UUID','کپی UUID')}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="8" y="8" width="12" height="13" rx="2"/><path d="M15 8V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h3"/></svg></button><input type="text" data-dev-output dir="ltr" lang="en" readonly spellcheck="false" aria-label="UUID" placeholder="UUID"></div><div class="developer-actions">${developerButton('uuid','Generate','ساخت UUID')}</div></div><span data-dev-status role="status" aria-live="polite"></span></section>`;
}
