import { escapeHtml as esc } from "../../finance.js";
import { locale, t } from "../../i18n.js";
import { solarText } from "../../calendar.js";
import { bilingual } from "../shared/text.js";
import { action, empty, link } from "../shared/widgets.js";

export function deskWidgets(key, c) {
  const links = c.records.filter(record => record.kind === "bookmark");
  switch (key) {
    case "clock":
      return `<strong class="widget-value" data-platform-clock>${new Intl.DateTimeFormat(locale(), { timeStyle: "short" }).format(new Date())}</strong>`;
    case "calendar":
      return `<strong class="widget-value">${solarText(c.today)}</strong><p>${new Intl.DateTimeFormat(locale(), { calendar: "gregory", dateStyle: "full" }).format(new Date())}</p>`;
    case "quick-links":
    case "bookmarks": {
      const shown = key === "quick-links" ? links.filter(item => item.data.tags?.includes("quick")) : links;
      return `${shown.length ? `<ul class="widget-list">${shown.slice(0, 4).map(({ data }) =>
        `<li><a href="${esc(data.url)}" target="_blank" rel="noopener noreferrer" dir="auto">${esc(data.title)}</a></li>`).join("")}</ul>`
        : empty(key === "quick-links" ? bilingual("Tag a bookmark “quick” to place it here.", "برای نمایش اینجا، برچسب quick را به پیوند اضافه کنید.") : "No records yet.")}
        ${key === "bookmarks" ? link(t("Saved links"), "bookmarks") : action(t("Save link"), "bookmark")}`;
    }
    case "search":
      return `<form class="platform-search" data-platform-search><input name="query" type="search" aria-label="${bilingual("Search saved links", "جست‌وجوی پیوندها")}" placeholder="${bilingual("Search saved links", "جست‌وجوی پیوندها")}"><button class="platform-button">${t("Search")}</button></form>`;
    default: return "";
  }
}
