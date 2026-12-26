export const calendarWidgetTypes = Object.freeze([
  "damedast.calendar", "damedast.gregorian-calendar", "damedast.day-calendar", "damedast.gregorian-day-calendar",
]);
export const calendarCatalogKey = key => calendarWidgetTypes.includes(key) ? "damedast.calendar" : key;
export const calendarModel = key => key.endsWith("day-calendar") ? "day" : "month";
export const calendarSystem = key => key.includes("gregorian") ? "gregory" : "persian";
export const calendarKey = (model, system) => "damedast." + (system === "gregory" ? "gregorian-" : "") + (model === "day" ? "day-calendar" : "calendar");
const timeZone = "Asia/Tehran";
const dateFormatter = new Intl.DateTimeFormat("en-GB", { timeZone, calendar: "gregory", year: "numeric", month: "2-digit", day: "2-digit" });
const escape = text => String(text).replaceAll("&", "&amp;").replaceAll('"', "&quot;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
function localDate(now) {
  const date = Object.fromEntries(dateFormatter.formatToParts(now).map(part => [part.type, part.value]));
  return `${date.year}-${date.month}-${date.day}`;
}

export function dayCalendarParts(system, now = new Date(), digitLocale = "fa-IR") {
  const gregorian = system === "gregory", calendar = gregorian ? "gregory" : "persian", locale = gregorian ? "en-US" : "fa-IR";
  const number = Number(new Intl.DateTimeFormat("en-US", { timeZone, calendar, day: "numeric" }).format(now));
  const month = new Intl.DateTimeFormat(locale, { timeZone, calendar, month: gregorian ? "short" : "long" }).format(now);
  return {
    month: gregorian ? month.toUpperCase() : month,
    day: new Intl.NumberFormat(gregorian ? "en-US" : digitLocale, { useGrouping: false }).format(number),
    date: localDate(now),
    label: new Intl.DateTimeFormat(locale, { timeZone, calendar, weekday: "long", year: "numeric", month: "long", day: "numeric" }).format(now),
  };
}

export function dayCalendarMarkup(key, now = new Date(), digitLocale = "fa-IR") {
  const system = calendarSystem(key), parts = dayCalendarParts(system, now, digitLocale);
  return `<div class="desk-day-calendar" data-day-calendar="${system}" data-day-calendar-current="${parts.date}"><time data-day-calendar-date datetime="${parts.date}" aria-label="${escape(parts.label)}"><span class="day-calendar-month" data-day-calendar-month>${escape(parts.month)}</span><strong class="day-calendar-number" data-day-calendar-number>${parts.day}</strong></time></div>`;
}

export function refreshDayCalendars(root, now = new Date(), digitLocale = "fa-IR") {
  const calendars = root.querySelectorAll("[data-day-calendar]");
  if (!calendars.length) return;
  const date = localDate(now);
  for (const widget of calendars) {
    if (widget.dataset.dayCalendarCurrent === date) continue;
    const parts = dayCalendarParts(widget.dataset.dayCalendar, now, digitLocale);
    const time = widget.querySelector("[data-day-calendar-date]");
    widget.querySelector("[data-day-calendar-month]").textContent = parts.month;
    widget.querySelector("[data-day-calendar-number]").textContent = parts.day;
    time.dateTime = parts.date;
    time.setAttribute("aria-label", parts.label);
    widget.dataset.dayCalendarCurrent = parts.date;
  }
}
