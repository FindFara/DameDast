import { escapeHtml as esc } from "../../finance.js";
import { t } from "../../i18n.js";

export const empty = (label = "No records yet.") => `<p class="widget-empty">${t(label)}</p>`;
export const action = (label, key) => `<button class="platform-button" data-product-action="${key}">${esc(label)}</button>`;
export const link = (label, page) => `<a class="platform-button" href="#${page}">${esc(label)}</a>`;
export const list = (items, title = item => item.data.title || item.data.name) => items.length
  ? `<ul class="widget-list">${items.slice(0, 4).map(item => `<li dir="auto">${esc(title(item))}</li>`).join("")}</ul>`
  : empty();

export function amount(value, visible) {
  return `<strong class="widget-value" dir="ltr">${visible ? esc(value) : "••••"}</strong> <small>${t("toman")}</small>`;
}
