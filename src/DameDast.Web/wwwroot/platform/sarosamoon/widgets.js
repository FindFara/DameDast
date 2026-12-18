import { taskEntries } from "../../notebook.js";
import { dateText } from "../../finance.js";
import { localizedNumber, t } from "../../i18n.js";
import { action, empty, link, list } from "../shared/widgets.js";
import { bilingual, platformText } from "../shared/text.js";

export function productivityWidgets(key, c) {
  const kind = name => c.records.filter(row => row.kind === name);
  const tasks = taskEntries(c.records, c.now).map(row => ({ data: row }));
  const done = row => row.data.done;
  const date = row => row.data.date;
  const due = tasks.filter(row => date(row) && date(row) <= c.today);
  const current = due.filter(row => date(row) === c.today);
  const completed = current.filter(done).length;
  switch (key) {
    case "today":
      return `<strong class="widget-value">${dateText(c.today, true)}</strong><p>${localizedNumber(current.filter(row => !done(row)).length)} ${bilingual("tasks today", "کار امروز")} · ${localizedNumber(due.filter(row => date(row) < c.today && !done(row)).length)} ${bilingual("overdue", "عقب‌افتاده")}</p>${link(t("Calendar"), "calendar")}`;
    case "tasks": return list(due.filter(row => !done(row))) + action(t("New task"), "task");
    case "notes": return list(kind("note").filter(row => !row.data.archived).sort((a, b) => Number(!!b.data.pinned) - Number(!!a.data.pinned))) + action(t("New note"), "note");
    case "goals": return list(kind("personalGoal")) + link(t("Goals"), "goals");
    case "reminders": return list(kind("reminder").sort((a, b) => String(a.data.startDate).localeCompare(b.data.startDate))) + link(t("Reminders"), "reminders");
    case "daily-progress":
      return `<strong class="widget-value">${localizedNumber(completed)} / ${localizedNumber(current.length)}</strong><progress max="${current.length || 1}" value="${completed}" aria-label="${platformText("Daily progress")}"></progress>`;
    case "habits": return list(kind("habit")) + link(t("Routines"), "habits");
    case "routines":
    case "routines.today":
    case "routines.progress":
    case "routines.streak": return c.routineWidgets?.(key) || empty();
    default: return "";
  }
}
