import { t, localizedNumber } from "./i18n.js";
import { escapeHtml as esc, today } from "./finance.js";
import { dateControl, monthControl, monthBounds, monthLabel, solarText, jalaliParts } from "./calendar.js";
import { amountText } from "./privacy.js";
import { shiftDay, weekday } from "./planner.js";
import { habitProgress, habitColors, habitWeekdays, scheduledHabitDays, projectKinds, searchWorkspace } from "./productivity.js";
import { isDrawingNote } from "./notebook.js";

const button = (action, label, attrs = "", style = "secondary") => `<button type="button" class="${style}" data-action="${action}" ${attrs}>${t(label)}</button>`;
const field = (label, name, value, attrs = "") => `<label class="field">${t(label)}<input name="${name}" value="${esc(value || "")}" ${attrs}></label>`;
const area = (label, name, value, max = 4000) => `<label class="field">${t(label)}<textarea name="${name}" maxlength="${max}" dir="auto">${esc(value || "")}</textarea></label>`;
export const recordLabel = r => r.data.title || r.data.name || r.data.note || t(r.data.category || "Transaction");
export const kindLabel = r => ({ note: "Note", calendarEvent: r.data.kind === "task" ? "Tasks" : "Calendar", transaction: "Transaction", goal: "Goals", bookmark: "Saved links", project: "Projects", reminder: "Reminders", installment: "Installments", monthlyExpense: "Monthly expenses", habit: "Routines" }[r.kind] || r.kind);
export function projectField(records, value = null) {
  const projects = records.filter(r => !r.deleted && r.kind === "project");
  return `<label class="field">${t("Project")}<select name="projectId"><option value="">${t("No project")}</option>${projects.map(r => `<option value="${r.id}" ${value === r.id ? "selected" : ""}>${esc(r.data.name)}</option>`).join("")}</select></label>`;
}
function habitDayFields(d) {
  const selected = Array.isArray(d.days) ? d.days : [];
  return `<fieldset class="habit-weekday-field"><legend>${t("Days of the week")}</legend><div class="habit-weekday-options">${habitWeekdays.map(([day, label]) => `<label><input type="checkbox" name="habitDays" value="${day}" ${selected.includes(day) ? "checked" : ""}><span>${t(label)}</span></label>`).join("")}</div></fieldset>`;
}
export function productivityFields(kind, d) {
  if (kind === "project") return field("Project name", "name", d.name, 'required maxlength="80"') + area("Description", "description", d.description);
  if (kind === "bookmark") return field("Title", "title", d.title, 'required maxlength="200"') + field("Website address", "url", d.url, 'type="url" required maxlength="2000" dir="ltr"') + area("Selected excerpt", "excerpt", d.excerpt) + field("Tags (comma separated)", "tagsText", d.tagsText ?? d.tags?.join(", ") ?? "Read later", 'maxlength="500"');
  if (kind === "habit") return field("Routine name", "name", d.name, 'required maxlength="80"') + habitDayFields(d) + dateControl("Start date", "startDate", d.startDate || today(), true) + `<label class="field">${t("Color")}<select name="color">${habitColors.map((color, i) => `<option value="${color}" ${color === d.color ? "selected" : ""}>${t(["Sage", "Blue", "Purple", "Rose"][i])}</option>`).join("")}</select></label>`;
  return null;
}
export function searchResults(c, query, pages) {
  const rows = searchWorkspace(c.records, query, pages);
  return !query.trim() ? `<p class="empty">${t("Search notes, tasks, transactions, reminders, links and pages.")}</p>` : rows.length ? rows.slice(0, 100).map(row => `<button type="button" class="workspace-search-result" data-action="workspace-open" data-id="${row.id}" ${row.kind === "page" ? `data-page="${row.id}"` : ""}><span class="badge">${t(row.kind === "page" ? "Page" : kindLabel(row.record))}</span><strong dir="auto">${esc(row.title)}</strong><small dir="auto">${esc(row.detail.slice(0, 160))}</small></button>`).join("") : `<p class="empty">${t("No results.")}</p>`;
}
function workspaceRow(r, project = false) {
  return `<article class="workspace-row"><div><span class="badge">${t(kindLabel(r))}</span><strong dir="auto">${esc(recordLabel(r))}</strong><small dir="auto">${esc((r.data.body || r.data.description || r.data.excerpt || "").slice(0, 160))}</small>${r.kind === "transaction" ? `<span>${localizedNumber(r.data.amount)} ${t("toman")}</span>` : ""}</div><div class="row-actions">${button("workspace-open", "Open", `data-id="${r.id}"`, "text-button")}${project ? button("project-detach", "Remove from project", `data-id="${r.id}"`, "text-button") : button("delete", "Delete", `data-id="${r.id}"`, "text-button")}</div></article>`;
}
export function projectsPage(c) {
  const projects = c.records.filter(r => r.kind === "project"), project = projects.find(r => r.id === c.projectId);
  const header = `<div class="page-heading"><h1>${t("Projects")}</h1>${button("add", "New project", 'data-kind="project"', "primary")}</div>`;
  if (!project) return header + `<div class="cards-grid">${projects.map(r => `<article class="panel project-card"><h2 dir="auto">${esc(r.data.name)}</h2><p dir="auto">${esc(r.data.description)}</p><small>${localizedNumber(c.records.filter(item => item.data.projectId === r.id).length)} ${t("items")}</small><div class="card-foot">${button("project-open", "Open project", `data-id="${r.id}"`, "primary")}${button("edit", "Edit", `data-id="${r.id}"`, "text-button")}${button("delete", "Delete", `data-id="${r.id}"`, "text-button")}</div></article>`).join("") || `<section class="panel empty">${t("Create a project to keep related work together.")}</section>`}</div>`;
  const items = c.records.filter(r => r.data.projectId === project.id && !isDrawingNote(r));
  const attachable = c.records.filter(r => projectKinds.includes(r.kind) && !isDrawingNote(r) && r.data.projectId !== project.id && !r.data.installmentId);
  const spent = items.filter(r => r.kind === "transaction" && r.data.type === "expense").reduce((sum, r) => sum + r.data.amount, 0);
  return header + `<section class="panel project-detail">${button("projects-back", "All projects", "", "text-button")}<h2 dir="auto">${esc(project.data.name)}</h2><p dir="auto">${esc(project.data.description)}</p><p>${t("Project spending")}: <bdi dir="ltr">${localizedNumber(spent)}</bdi> ${t("toman")}</p><div class="project-create">${[["note", "New note"], ["task", "New task"], ["transaction", "New expense"], ["goal", "New goal"], ["bookmark", "Save link"]].map(([kind, label]) => button("project-create", label, `data-kind="${kind}" data-id="${project.id}"`)).join("")}</div><form id="project-attach-form" data-project-id="${project.id}" class="project-attach"><label class="field">${t("Add existing item")}<select name="recordId" required><option value="">${t("Choose an item")}</option>${attachable.map(r => `<option value="${r.id}">${t(kindLabel(r))} · ${esc(recordLabel(r))}</option>`).join("")}</select></label><button class="secondary" type="submit">${t("Add")}</button></form>${items.map(r => workspaceRow(r, true)).join("") || `<p class="empty">${t("This project is empty.")}</p>`}</section>`;
}
export function bookmarksPage(c) {
  return `<div class="page-heading"><h1>${t("Saved links")}</h1><div class="heading-actions">${button("clip-inbox", "Import from extension")}${button("add", "Save link", 'data-kind="bookmark"', "primary")}</div></div><div class="cards-grid">${c.records.filter(r => r.kind === "bookmark").map(r => `<article class="panel bookmark-card"><h2 dir="auto"><a href="${esc(r.data.url)}" target="_blank" rel="noopener noreferrer">${esc(r.data.title)} ↗</a></h2><p class="bookmark-url" dir="ltr">${esc(r.data.url)}</p><blockquote dir="auto">${esc(r.data.excerpt)}</blockquote><div class="bookmark-tags">${r.data.tags.map(tag => `<span class="badge">${esc(tag === "Read later" ? t(tag) : tag)}</span>`).join("")}</div><footer>${button("edit", "Edit", `data-id="${r.id}"`, "text-button")}${button("delete", "Delete", `data-id="${r.id}"`, "text-button")}</footer></article>`).join("") || `<section class="panel empty">${t("Save a link and an excerpt for later.")}</section>`}</div>`;
}
export function habitsPage(c) {
  const current = today(), month = c.month, { start, end } = monthBounds(month), padding = (weekday(start) + 1) % 7;
  const days = []; for (let day = start; day < end; day = shiftDay(day, 1)) days.push(day);
  return `<div class="page-heading"><h1>${t("Routines")}</h1>${monthControl(month, "month", true)}${button("add", "New routine", 'data-kind="habit"', "primary")}</div><div class="cards-grid habit-grid">${c.records.filter(r => r.kind === "habit").map(r => {
    const progress = habitProgress(c.records, r, current), scheduled = scheduledHabitDays(r);
    return `<article class="panel habit-card" style="--habit-color:${habitColors.includes(r.data.color) ? r.data.color : habitColors[0]}"><div class="card-heading"><h2 dir="auto">${esc(r.data.name)}</h2>${button("edit", "Edit", `data-id="${r.id}"`, "text-button")}</div><p>${localizedNumber(progress.count)} / ${localizedNumber(scheduled.length || r.data.weeklyTarget)} ${t("this week")} · <strong>${localizedNumber(progress.percent)}٪</strong></p><progress max="100" value="${progress.percent}" aria-label="${t("Weekly progress")}"></progress>${scheduled.length ? `<div class="habit-schedule-chips">${habitWeekdays.filter(([day]) => scheduled.includes(day)).map(([, label]) => `<span>${t(label)}</span>`).join("")}</div>` : ""}<small>${solarText(progress.start)} — ${solarText(shiftDay(progress.end, -1))}</small><div class="habit-calendar" role="group" aria-label="${esc(r.data.name + " · " + monthLabel(month))}">${["Sat", "Sun", "Mon", "Tue", "Wed", "Thu", "Fri"].map(day => `<span class="habit-weekday">${t(day)}</span>`).join("")}${"<span></span>".repeat(padding)}${days.map(day => `<button type="button" class="habit-day ${progress.dates.has(day) ? "logged" : ""} ${day === current ? "today" : ""}" data-action="habit-toggle" data-id="${r.id}" data-date="${day}" aria-pressed="${progress.dates.has(day)}" aria-label="${esc(solarText(day))}" title="${esc(solarText(day))}" ${day > current || day < r.data.startDate || scheduled.length && !scheduled.includes(weekday(day)) && !progress.dates.has(day) ? "disabled" : ""}>${localizedNumber(jalaliParts(day).day)}</button>`).join("")}</div><div class="card-foot">${button("habit-toggle", progress.dates.has(current) ? "Undo today" : "Log today", `data-id="${r.id}" data-date="${current}" ${current < r.data.startDate || scheduled.length && !scheduled.includes(weekday(current)) && !progress.dates.has(current) ? "disabled" : ""}`, "primary")}${button("delete", "Delete", `data-id="${r.id}"`, "text-button")}</div></article>`;
  }).join("") || `<section class="panel empty">${t("Set a weekly goal for exercise, language or reading.")}</section>`}</div>`;
}
