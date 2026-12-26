import persian from "./components/calendar-day-persian.js";
import gregorian from "./components/calendar-day-gregorian.js";
export { dayCalendarParts } from "./components/shared/day-calendar.js";
export { refreshDayCalendars } from "./components/shared/day-calendar-refresh.js";
export const calendarWidgetTypes = Object.freeze([
  "damedast.calendar", "damedast.gregorian-calendar", "damedast.day-calendar", "damedast.gregorian-day-calendar",
]);
export const calendarCatalogKey = key => calendarWidgetTypes.includes(key) ? "damedast.calendar" : key;
export const calendarModel = key => key.endsWith("day-calendar") ? "day" : "month";
export const calendarSystem = key => key.includes("gregorian") ? "gregory" : "persian";
export const calendarKey = (model, system) => "damedast." + (system === "gregory" ? "gregorian-" : "") + (model === "day" ? "day-calendar" : "calendar");

export function dayCalendarMarkup(key,now=new Date(),digitLocale="fa-IR") {
 return (calendarSystem(key)==="gregory" ? gregorian : persian)(now,digitLocale);
}
