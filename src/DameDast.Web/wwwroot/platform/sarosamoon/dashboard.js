import { dateText, escapeHtml as esc } from "../../finance.js";
import { localizedNumber } from "../../i18n.js";
import { taskEntries, textNotes } from "../../notebook.js";
import { nextReminder, tehranParts } from "../../organizer.js";
import { bilingual as label } from "../shared/text.js";
import { attachFinanceShortcuts } from "../dastpor/icons.js";

const shortcuts = [
  ["notes", "notepad", "Notes", "یادداشت‌ها"], ["tasks", "todo", "To-do list", "تودولیست"],
  ["calendar", "calendar", "Calendar", "تقویم"], ["routines", "routine", "Routines", "روتین‌ها"],
  ["goals", "goals", "Goals", "هدف‌ها"], ["reminders", "reminder", "Reminders", "یادآوری‌ها"],
];
export function overviewData(records, now = new Date()) {
  const date = tehranParts(now).date, rows = records.filter(row => !row.deleted);
  const tasks = taskEntries(rows, now), current = tasks.filter(task => task.date === date);
  const done = current.filter(task => task.done).length;
  const reminders = rows.filter(row => row.kind === "reminder" && !row.data.completed)
    .map(row => ({ ...row, next: nextReminder(row.data, now) }))
    .filter(row => row.next).sort((a, b) => a.next.dueAt.localeCompare(b.next.dueAt));
  return { date, current, done, percent: current.length ? Math.round(done / current.length * 100) : 0,
    overdue: tasks.filter(task => !task.done && task.date && task.date < date).length,
    notes: textNotes(rows).length, goals: rows.filter(row => row.kind === "personalGoal"), reminders };
}
const blank = (message, page, action) => `<div class="dastpor-empty"><p>${message}</p><a class="text-button" href="#${page}">${action}</a></div>`;
const number = value => esc(localizedNumber(value));
const card = (title, page, body) => `<article class="dastpor-chart-card"><header><h2>${title}</h2><a href="#${page}">${label("View all", "مشاهدهٔ همه")}</a></header>${body}</article>`;

export class SarosamoonDashboard {
  deactivate() { this.detachShortcuts?.(); this.detachShortcuts = null; }
  render(root, c, pages) {
    const data = overviewData(c.records, c.now || new Date());
    const taskList = data.current.length ? `<ul class="sarosamoon-list">${data.current.slice(0, 5).map(task => `<li><a href="#tasks"><span class="sarosamoon-task-state" aria-label="${task.done ? label("Completed", "انجام‌شده") : label("Pending", "انجام‌نشده")}">${task.done ? "✓" : "○"}</span><span dir="auto">${esc(task.title)}</span></a></li>`).join("")}</ul>` : blank(label("No tasks scheduled for today.", "برای امروز کاری ثبت نشده است."), "tasks", label("Plan your tasks", "برنامه‌ریزی کارها"));
    const goalList = data.goals.length ? `<ul class="sarosamoon-list">${data.goals.slice(0, 4).map(row => { const progress = Math.max(0, Math.min(100, Number(row.data.progress) || 0)); return `<li><a href="#goals"><span dir="auto">${esc(row.data.title)}</span><strong>${number(progress)}٪</strong></a><progress max="100" value="${progress}" aria-label="${esc(row.data.title)}"></progress></li>`; }).join("")}</ul>` : blank(label("No goals yet.", "هنوز هدفی ثبت نشده است."), "goals", label("Set a goal", "تعیین هدف"));
    root.innerHTML = `<section class="dastpor-dashboard sarosamoon-dashboard"><div class="dastpor-dashboard-content">
      <header class="dastpor-heading"><div><h1>${label("Overview", "نمای کلی")}</h1><p>${label("Your day, at a glance", "خلاصهٔ برنامه و کارهای شما")}</p></div><div class="dastpor-heading-tools"><span class="dastpor-period">${esc(dateText(data.date, true))}</span><a class="primary sarosamoon-primary" href="#tasks">${label("To-do list", "تودولیست")}</a></div></header>
      <div class="dastpor-shortcut-carousel"><nav class="dastpor-shortcuts" dir="rtl" aria-label="${label("Productivity sections", "بخش‌های سر و سامان")}">${shortcuts.filter(([key]) => pages.includes(key)).map(([key, file, en, fa]) => `<a href="#${key}"><img src="/SarOSamoon/icons/${file}.svg" width="88" height="88" alt="" decoding="async"><span>${label(en, fa)}</span></a>`).join("")}</nav><button type="button" class="dastpor-shortcut-arrow dastpor-shortcut-next" aria-label="${label("More sections", "بخش‌های بیشتر")}" hidden><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m14 6-6 6 6 6"/></svg></button><button type="button" class="dastpor-shortcut-arrow dastpor-shortcut-previous" aria-label="${label("Previous sections", "بخش‌های قبلی")}" hidden><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m10 6 6 6-6 6"/></svg></button></div>
      <div class="dastpor-overview-grid"><section class="dastpor-balance-summary" aria-label="${label("Daily summary", "خلاصهٔ روزانه")}"><article class="dastpor-balance"><header><h2>${label("Today's progress", "پیشرفت امروز")}</h2><a href="#calendar">${label("Calendar", "تقویم")}</a></header><a class="dastpor-balance-value" href="#tasks">${number(data.percent)}٪<small>${number(data.done)} ${label("of", "از")} ${number(data.current.length)} ${label("tasks completed", "کار انجام شده")}</small></a><progress max="100" value="${data.percent}" aria-label="${label("Today's progress", "پیشرفت امروز")}"></progress></article><div class="dastpor-balance-month"><article class="dastpor-balance-stat"><a href="#tasks"><span>${label("Overdue tasks", "کارهای عقب‌افتاده")}</span><strong>${number(data.overdue)}</strong></a></article><article class="dastpor-balance-stat"><a href="#notes"><span>${label("Notes", "یادداشت‌ها")}</span><strong>${number(data.notes)}</strong></a></article></div></section>
      ${card(label("Today's tasks", "کارهای امروز"), "tasks", taskList)}${card(label("Goal progress", "پیشرفت هدف‌ها"), "goals", goalList)}${card(label("Routine progress", "پیشرفت روتین‌ها"), "routines", c.routineWidgets?.("routines.progress") || blank(label("Track your daily routines.", "روتین‌های روزانه‌ات را پیگیری کن."), "routines", label("Routines", "روتین‌ها")))}</div>
      <nav class="sarosamoon-other-links" aria-label="${label("More tools", "ابزارهای بیشتر")}">${[["projects", "Projects", "پروژه‌ها"], ["habits", "Habits", "عادت‌ها"], ["workspace", "Widget workspace", "میز کار ویجت‌ها"]].filter(([key]) => key === "workspace" || pages.includes(key)).map(([key, en, fa]) => `<a href="#${key}">${label(en, fa)}</a>`).join("")}</nav>
      </div><aside class="dastpor-activity"><header><h2>${label("Upcoming reminders", "یادآوری‌های پیش رو")}</h2><a href="#reminders">${label("View all", "مشاهدهٔ همه")}</a></header><div class="dastpor-activity-feed">${data.reminders.length ? `<ul>${data.reminders.slice(0, 12).map(row => `<li><a href="#reminders" class="dastpor-entry"><strong dir="auto">${esc(row.data.title)}</strong><small>${esc(dateText(row.next.occurrence.slice(0, 10)))} · <bdi>${esc(localizedNumber(row.next.occurrence.slice(11)))}</bdi></small></a></li>`).join("")}</ul>` : blank(label("No upcoming reminders.", "یادآوری پیش رویی ثبت نشده است."), "reminders", label("Manage reminders", "مدیریت یادآوری‌ها"))}</div></aside></section>`;
    this.deactivate(); this.detachShortcuts = attachFinanceShortcuts(root);
  }
}
