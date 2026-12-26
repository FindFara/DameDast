import { dayCalendarParts, escape } from "./shared/day-calendar.js";
export default function render(now = new Date(), digitLocale = "fa-IR") {
const system = "persian", parts = dayCalendarParts(system, now, digitLocale);
  return `<div class="desk-day-calendar" data-day-calendar="${system}" data-day-calendar-current="${parts.date}"><time data-day-calendar-date datetime="${parts.date}" aria-label="${escape(parts.label)}"><span class="day-calendar-month" data-day-calendar-month>${escape(parts.month)}</span><strong class="day-calendar-number" data-day-calendar-number>${parts.day}</strong></time></div>`;
}
