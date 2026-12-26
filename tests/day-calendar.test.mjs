import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { calendarWidgetTypes, calendarCatalogKey, calendarModel, calendarSystem, calendarKey, dayCalendarParts, dayCalendarMarkup, refreshDayCalendars } from "../src/DameDast.Web/wwwroot/platform/damedast/day-calendar.js";

test("Gregorian day cards show an uppercase month and English digits", () => {
  const date = new Date("2026-07-07T08:30:00Z"), parts = dayCalendarParts("gregory", date, "fa-IR");
  assert.equal(parts.month, "JUL");
  assert.equal(parts.day, "7");
  assert.equal(parts.date, "2026-07-07");
  const html = dayCalendarMarkup("damedast.gregorian-day-calendar", date);
  assert.ok(html.includes('data-day-calendar="gregory"'));
  assert.ok(html.includes('datetime="2026-07-07"'));
  assert.ok(html.includes('aria-label="'));
  assert.doesNotMatch(html, /background:|<rect|<img/);
});

test("Persian day cards use the Persian calendar and respect digit preference", () => {
  const nowruz = new Date("2026-03-20T20:30:00Z");
  const persian = dayCalendarParts("persian", nowruz, "fa-IR");
  assert.equal(persian.month, "فروردین");
  assert.equal(persian.day, "۱");
  assert.equal(persian.date, "2026-03-21");
  assert.equal(dayCalendarParts("persian", nowruz, "en-US").day, "1");
});

test("calendar model and system choices preserve each other inside one catalog entry", () => {
  for (const key of calendarWidgetTypes) {
    assert.equal(calendarCatalogKey(key), "damedast.calendar");
    assert.equal(calendarKey(calendarModel(key), calendarSystem(key)), key);
  }
  assert.equal(calendarKey(calendarModel("damedast.gregorian-day-calendar"), "persian"), "damedast.day-calendar");
  assert.equal(calendarKey("month", calendarSystem("damedast.gregorian-day-calendar")), "damedast.gregorian-calendar");
  assert.equal(calendarCatalogKey("damedast.timer"), "damedast.timer");
});

test("day cards roll over at Tehran midnight without being re-added", () => {
  const month = { textContent: "JUL" }, day = { textContent: "7" }, time = { dateTime: "2026-07-07", setAttribute(key, value) { this[key] = value; } };
  const widget = { dataset: { dayCalendar: "gregory", dayCalendarCurrent: "2026-07-07" }, querySelector: key => ({ "[data-day-calendar-month]": month, "[data-day-calendar-number]": day, "[data-day-calendar-date]": time })[key] };
  const root = { querySelectorAll: () => [widget] };
  refreshDayCalendars(root, new Date("2026-07-07T20:29:59Z"));
  assert.equal(day.textContent, "7");
  refreshDayCalendars(root, new Date("2026-07-07T20:30:00Z"));
  assert.equal(day.textContent, "8");
  assert.equal(time.dateTime, "2026-07-08");
  assert.equal(widget.dataset.dayCalendarCurrent, "2026-07-08");
  refreshDayCalendars(root, new Date("2026-07-31T20:30:00Z"));
  assert.equal(month.textContent, "AUG");
  assert.equal(day.textContent, "1");
});

test("both day-card variants are registered alongside the existing month calendars", () => {
  const provider = readFileSync(new URL("../src/Modules/DameDast.Modules.Workspace/Widgets/WorkspaceWidgets.cs", import.meta.url), "utf8");
  for (const key of calendarWidgetTypes) assert.ok(provider.includes(`Define("${key.slice("damedast.".length)}",`));
});

test("Persian day-card sizing keeps the day number clear of the month name", () => {
  const css = readFileSync(new URL("../src/DameDast.Web/wwwroot/platform/damedast/components/calendar-day-persian.css", import.meta.url), "utf8");
  assert.match(css, /font-size:\s*min\(58cqw, 60cqh\)/);
  assert.match(css, /gap:\s*5cqh/);
});

