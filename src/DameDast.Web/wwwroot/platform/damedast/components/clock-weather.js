import { weatherMarkup } from "../weather.js";
import { escapeHtml as esc, today } from "../../../finance.js";
import { locale, getLanguage } from "../../../i18n.js";
import { weekday } from "../../../planner.js";
import { dayHoliday } from "../../../holidays.js";
import { preferences } from "../../../preferences.js";

const timeZone = "Asia/Tehran";
export default function renderClockWeather(c) {
  const events = dayHoliday(c.today, preferences()).events;
  return `<div class="desk-clock-widget" data-desk-clock>
    <div class="desk-clock-reading"><time class="widget-value" data-platform-clock dir="ltr"></time><span data-desk-clock-date></span><small data-desk-secondary-date></small></div>
    ${weatherMarkup(c.weatherCity,c.widgetPreview)}
    ${events.length ? `<div class="desk-events"><ul>${events.map(event => `<li>${esc(event.title || event.name || "")}</li>`).join("")}</ul></div>` : ""}
  </div>`;
}
export function refreshClockWeather(root, now = new Date()) {
  const clocks = root.querySelectorAll("[data-desk-clock]");
  if (!clocks.length) return;
  const digital = new Intl.DateTimeFormat(locale(), { timeStyle: "short", timeZone }).format(now);
  const date = new Intl.DateTimeFormat(locale(), { weekday: "long", day: "numeric", month: "long", timeZone }).format(now);
  const secondary = new Intl.DateTimeFormat(getLanguage() === "fa" ? "fa-IR-u-ca-gregory" : "en-US", { day: "numeric", month: "short", year: "numeric", timeZone }).format(now);
  for (const clock of clocks) {
    clock.querySelector("[data-platform-clock]").textContent = digital;
    clock.querySelector("[data-desk-clock-date]").textContent = date;
    const label = clock.querySelector("[data-desk-secondary-date]");
    if (label) label.textContent = secondary;
  }
}
