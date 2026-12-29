import { escapeHtml as esc } from "../../../../finance.js";
import { bilingual } from "../../../shared/text.js";
export const developerButton=(action,en,fa,attributes="")=>`<button type="button" data-dev-action="${action}" ${attributes}>${bilingual(en,fa)}</button>`;
export function developerSource(label,placeholder='') {return `<label class="developer-source">${label}<textarea data-dev-source dir="ltr" lang="en" spellcheck="false" maxlength="200000" placeholder="${esc(placeholder)}"></textarea></label>`;}
export function developerShell(type,title,c,body,showHeading=true) {
 const name=c.widgetConfiguration?.title || title;
 return `<section class="desk-developer-tool" data-programming-widget="${type}" data-dev-id="${esc(c.widgetId || '')}" aria-label="${esc(name)}">${showHeading ? `<h3>${esc(name)}</h3>` : ''}${body}<label class="developer-output">${bilingual('Output','خروجی')}<textarea data-dev-output dir="ltr" lang="en" readonly spellcheck="false"></textarea></label><div class="developer-result-bar">${developerButton('copy','Copy output','کپی خروجی','disabled')}<span data-dev-status role="status" aria-live="polite"></span></div></section>`;
}
