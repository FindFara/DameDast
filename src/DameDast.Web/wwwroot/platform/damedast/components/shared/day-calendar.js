const timeZone = "Asia/Tehran";
const dateFormatter = new Intl.DateTimeFormat("en-GB", { timeZone, calendar: "gregory", year: "numeric", month: "2-digit", day: "2-digit" });
export const escape = text => String(text).replaceAll("&", "&amp;").replaceAll('"', "&quot;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
export function localDate(now) {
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
