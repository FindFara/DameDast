import googleSearch from "./components/google-search.js";
import randomNumber from "./components/random-number.js";
import password from "./components/password.js";
import uuid from "./components/uuid.js";
import jwtDecoder from "./components/jwt-decoder.js";
import network from "./components/network.js";
import { numberLocale } from "../../i18n.js";
import { workspaceClockMarkup, refreshWorkspaceClocks } from "./clocks.js";
import { dayCalendarMarkup, refreshDayCalendars } from "./day-calendar.js";
import bookmark from "./components/bookmark.js";
import bookmarks from "./components/bookmarks.js";
import quickLinks from "./components/quick-links.js";
import stopwatch from "./components/stopwatch.js";
import timer from "./components/timer.js";
import calendarPersian from "./components/calendar-persian.js";
import calendarGregorian from "./components/calendar-gregorian.js";
import tools from "./components/tools.js";
import prices from "./components/prices.js";
import translatorMarkup from "../sarzaboon/components/translator.js";
export { shiftDeskCalendar } from "./components/shared/month-calendar.js";
export { shortcutGroups, toolGridShape, serviceGroupMarkup } from "./components/tools.js";
export { translatorMarkup };
const components = Object.freeze({
 "google-search":googleSearch,
 "random-number":randomNumber, password, uuid, "jwt-decoder":jwtDecoder, network, bookmark, bookmarks, "quick-links":quickLinks, stopwatch, timer,
 calendar:calendarPersian, "gregorian-calendar":calendarGregorian, tools, prices,
 translator:c=>translatorMarkup(c.draft),
 ...Object.fromEntries(["analog-clock","digital-clock","tall-clock","flip-clock","dot-clock"].map(key=>[key,c=>workspaceClockMarkup(key,new Date(),numberLocale())])),
 ...Object.fromEntries(["day-calendar","gregorian-day-calendar"].map(key=>[key,c=>dayCalendarMarkup("damedast."+key,new Date(),numberLocale())]))
});
export function deskWidgets(key,c) { return Object.hasOwn(components,key) ? components[key](c) : ""; }
export function refreshDeskClocks(root,now=new Date()) {
 refreshWorkspaceClocks(root,now,numberLocale());
 refreshDayCalendars(root,now,numberLocale());
}
