import { escapeHtml as esc, today } from "../../finance.js";
import { locale, localizedNumber, t } from "../../i18n.js";
import { monthBounds, monthLabel, monthOf, shiftMonth, validMonth } from "../../calendar.js";
import { shiftDay, weekday } from "../../planner.js";
import { bilingual } from "../shared/text.js";
import { action, empty, link } from "../shared/widgets.js";

const timeZone = "Asia/Tehran";
const weekdayStart = "2024-06-01"; // Saturday

function clockWidget() {
  return `<div class="desk-clock-widget" data-desk-clock>
    <div class="desk-clock-face" aria-hidden="true"><i></i><b></b><small></small></div>
    <div class="desk-clock-reading"><time class="widget-value" data-platform-clock dir="ltr"></time><span data-desk-clock-date></span></div>
  </div>`;
}

export function refreshDeskClocks(root, now = new Date()) {
  const clocks = root.querySelectorAll("[data-desk-clock]");
  if (!clocks.length) return;
  const digital = new Intl.DateTimeFormat(locale(), { timeStyle: "short", timeZone }).format(now);
  const date = new Intl.DateTimeFormat(locale(), { weekday: "long", day: "numeric", month: "long", timeZone }).format(now);
  const parts = new Intl.DateTimeFormat("en-GB", { timeZone, hour: "numeric", minute: "numeric", hourCycle: "h23" }).formatToParts(now);
  const hour = Number(parts.find(part => part.type === "hour").value);
  const minute = Number(parts.find(part => part.type === "minute").value);
  for (const clock of clocks) {
    clock.style.setProperty("--hour-angle", `${hour * 30 + minute / 2}deg`);
    clock.style.setProperty("--minute-angle", `${minute * 6}deg`);
    const value = clock.querySelector("[data-platform-clock]");
    if (value.textContent !== digital) value.textContent = digital;
    const caption = clock.querySelector("[data-desk-clock-date]");
    if (caption.textContent !== date) caption.textContent = date;
  }
}

function calendarMarkup(month, currentDay) {
  const { start, end } = monthBounds(month);
  const first = (weekday(start) + 1) % 7;
  const days = [];
  for (let day = start, number = 1; day < end; day = shiftDay(day, 1), number++) {
    days.push(`<time datetime="${day}" ${day === currentDay ? 'aria-current="date"' : ""}>${localizedNumber(number)}</time>`);
  }
  const shortDay = new Intl.DateTimeFormat(locale(), { weekday: "narrow", timeZone: "UTC" });
  const labels = Array.from({ length: 7 }, (_, index) => shortDay.format(new Date(shiftDay(weekdayStart, index) + "T12:00Z")));
  const control = (step, glyph, label) => `<button type="button" class="platform-icon" data-desk-month="${step}" aria-label="${label}">${glyph}</button>`;
  return `<div class="desk-calendar-heading">${control(-1, "‹", bilingual("Previous month", "ماه قبل"))}
    <strong>${monthLabel(month)}</strong>${control(1, "›", bilingual("Next month", "ماه بعد"))}</div>
    <div class="desk-calendar-days" aria-label="${monthLabel(month)}">
      ${labels.map(label => `<span class="desk-weekday">${esc(label)}</span>`).join("")}
      ${Array.from({ length: first }, () => '<span aria-hidden="true"></span>').join("")}${days.join("")}
    </div>`;
}

export function shiftDeskCalendar(button) {
  const calendar = button.closest("[data-desk-calendar]");
  if (!calendar) return;
  const month = shiftMonth(calendar.dataset.deskCalendar, Number(button.dataset.deskMonth));
  if (!validMonth(month) || !validMonth(shiftMonth(month, 1))) return;
  calendar.dataset.deskCalendar = month;
  calendar.innerHTML = calendarMarkup(month, today());
  calendar.querySelector(`[data-desk-month="${button.dataset.deskMonth}"]`)?.focus();
}

function bookmarkTile({ data }) {
  let url;
  try { url = new URL(data.url); } catch { return ""; }
  if (!["http:", "https:"].includes(url.protocol)) return "";
  const mark = Array.from(data.title.trim() || url.hostname)[0].toLocaleUpperCase(locale());
  return `<li><a href="${esc(url.href)}" target="_blank" rel="noopener noreferrer">
    <i aria-hidden="true">${esc(mark)}</i><span><strong dir="auto">${esc(data.title)}</strong><small dir="ltr">${esc(url.hostname)}</small></span>
  </a></li>`;
}

export function deskWidgets(key, c) {
  switch (key) {
    case "clock": return clockWidget();
    case "calendar": {
      const month = monthOf(c.today);
      return `<div class="desk-calendar-widget" data-desk-calendar="${month}">${calendarMarkup(month, c.today)}</div>`;
    }
    case "quick-links":
    case "bookmarks": {
      const links = c.records.filter(record => record.kind === "bookmark" &&
        (key === "bookmarks" || record.data.tags?.includes("quick")));
      const items = links.slice(0, 4).map(bookmarkTile).join("");
      return `${items ? `<ul class="desk-link-tiles">${items}</ul>`
        : empty(key === "quick-links" ? bilingual("Tag a bookmark “quick” to place it here.", "برای نمایش اینجا، برچسب quick را به پیوند اضافه کنید.") : "No records yet.")}
        ${key === "bookmarks" ? link(t("Saved links"), "bookmarks") : action(t("Save link"), "bookmark")}`;
    }
    case "search":
      return `<form class="platform-search desk-search-widget" data-platform-search><input name="query" type="search" aria-label="${bilingual("Search saved links", "جست‌وجوی پیوندها")}" placeholder="${bilingual("Search saved links", "جست‌وجوی پیوندها")}"><button class="platform-button">${t("Search")}</button></form>`;
    default: return "";
  }
}
