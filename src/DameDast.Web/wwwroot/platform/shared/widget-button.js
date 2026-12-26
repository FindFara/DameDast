import { escapeHtml as esc } from "../../finance.js";
export const widgetButton = (label, action, symbol) => `<button type="button" class="platform-icon desk-icon-control" data-desk-action="${action}" aria-label="${esc(label)}" title="${esc(label)}">${symbol}</button>`;
