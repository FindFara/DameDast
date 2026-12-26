import { localDate, dayCalendarParts } from "./day-calendar.js";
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
