import { escapeHtml as esc } from "../../../../finance.js";
import { bilingual } from "../../../shared/text.js";
import { workspaceIcon } from "../../../shared/workspace-icons.js";
export function compactGenerator(type,title,c,{before='',after='',placeholder='',generateLabel}={}) {
 const name=c.widgetConfiguration?.title || title,statusId='generator-status-'+(c.widgetId || type);
 const buttonLabel=generateLabel || bilingual('Generate','تولید');
 return `<section class="desk-developer-tool desk-uuid-tool desk-generator-tool" data-programming-widget="${type}" data-dev-id="${esc(c.widgetId || '')}" aria-label="${esc(name)}"><div class="uuid-controls">${before}<div class="uuid-output-field" dir="ltr"><button type="button" class="uuid-copy" data-dev-action="copy" disabled aria-label="${bilingual('Copy output','کپی خروجی')}" title="${bilingual('Copy output','کپی خروجی')}">${workspaceIcon('copy')}<i class="fi fi-sr-copy" aria-hidden="true"></i></button><input type="text" data-dev-output dir="ltr" lang="en" readonly spellcheck="false" aria-label="${esc(title)}" aria-describedby="${esc(statusId)}" placeholder="${esc(placeholder)}"></div><div class="developer-actions"><button type="button" data-dev-action="${type}" aria-label="${esc(buttonLabel)}" title="${esc(buttonLabel)}">${type==='uuid' ? esc(buttonLabel) : workspaceIcon('refresh')}</button></div></div>${after}<span data-dev-status class="uuid-status" id="${esc(statusId)}" role="status" aria-live="polite"></span></section>`;
}
