import { workspaceIcon } from "../shared/workspace-icons.js";
import { escapeHtml as esc } from "../../finance.js";
import { taskEntries } from "../../notebook.js";
import { t } from "../../i18n.js";
import { bilingual } from "../shared/text.js";

export function taskPanelMarkup(c, initialTab = "tasks") {
  const panel = c.panel || {};
  const tab = panel.tab === "notes" || !panel.tab && initialTab === "notes" ? "notes" : "tasks";
  const filter = ["all","open","done","due"].includes(panel.filter) ? panel.filter : "open";
  const sort = panel.sort === "title" ? "title" : "date";
  let tasks = taskEntries(c.records, c.now).filter(row => filter === "all" ||
    filter === "done" && row.done || filter === "open" && !row.done ||
    filter === "due" && row.date && row.date <= c.today && !row.done);
  tasks.sort((a,b) => sort === "title" ? a.title.localeCompare(b.title) : (a.date || "9999").localeCompare(b.date || "9999"));
  const notes = c.records.filter(row => row.kind === "note" && !row.deleted && !row.data.archived && !["trashed","archived"].includes(row.data.status));
  const options = [["open", bilingual("Open", "انجام‌نشده")],["all",t("All")],["due",bilingual("Due", "سررسید")],["done",t("Done")]];
  return `<div class="desk-task-panel"><div class="desk-task-tabs" role="tablist" aria-label="${bilingual("Tasks and notes","کارها و یادداشت‌ها")}">
    ${["tasks","notes"].map(key => `<button type="button" class="platform-button" role="tab" data-panel-tab="${key}" data-desk-action="panel-tab" aria-selected="${tab === key}" tabindex="${tab === key ? 0 : -1}">${t(key === "tasks" ? "Tasks" : "Notes")}</button>`).join("")}</div>
    ${tab === "tasks" ? `<div class="desk-task-tools"><select data-panel-filter aria-label="${t("Filter")}">${options.map(([id,label]) => `<option value="${id}" ${id === filter ? "selected" : ""}>${label}</option>`).join("")}</select><select data-panel-sort aria-label="${t("Sort")}"><option value="date" ${sort === "date" ? "selected" : ""}>${t("Date")}</option><option value="title" ${sort === "title" ? "selected" : ""}>${t("Title")}</option></select></div>
      ${tasks.length ? `<ul class="desk-task-items">${tasks.map(row => `<li class="${row.done ? "is-done" : ""}"><button type="button" class="task-check" role="checkbox" aria-checked="${row.done}" aria-label="${esc(row.title)}" data-action="${row.source === "noteTask" ? "todo-toggle" : "task-toggle"}" data-id="${row.record.id}" data-task-id="${row.item?.id || ""}" data-date="${row.date || c.today}">${row.done ? workspaceIcon("check") : ""}</button><button type="button" class="task-title" data-desk-action="open-task" data-id="${row.record.id}" data-task-id="${row.item?.id || ""}" data-date="${row.date || c.today}">${esc(row.title)}</button></li>`).join("")}</ul>` : `<div class="desk-task-empty"><span aria-hidden="true">${workspaceIcon("tasks")}</span><span>${t("No tasks yet")}</span></div>`}
      <form class="desk-task-composer" data-quick-task><input name="title" maxlength="160" required placeholder="${t("New task")}" aria-label="${t("New task")}" value="${esc(panel.taskDraft || "")}"><button class="platform-button platform-action" aria-label="${t("Add")}">${workspaceIcon("plus")}</button></form>`
      : `<div class="desk-task-tools"><button type="button" class="platform-icon" data-desk-action="notes-privacy" aria-pressed="${!!panel.private}" aria-label="${bilingual(panel.private ? "Show notes" : "Hide notes", panel.private ? "نمایش یادداشت‌ها" : "پنهان‌کردن یادداشت‌ها")}">${workspaceIcon(panel.private ? "eyeOff" : "eye")}</button></div>
        ${panel.private ? '<div class="desk-task-empty" aria-label="' + bilingual("Notes hidden","یادداشت‌ها پنهان هستند") + '">••••••</div>' :
          `<ul class="desk-task-items">${notes.map(row => `<li><a href="#note/${row.id}" class="task-title" dir="auto"><span>${esc(row.data.title || t("Note"))}</span>${typeof row.data.body === "string" && row.data.body.trim() ? `<small class="companion-note-excerpt">${esc(row.data.body.trim().slice(0,100))}</small>` : ""}</a></li>`).join("")}</ul>
          <textarea data-note-draft maxlength="4000" dir="auto" aria-label="${t("New note")}" placeholder="${bilingual("Write your note…","یادداشتت را بنویس…")}">${esc(panel.noteDraft || "")}</textarea><button type="button" class="platform-button platform-action" data-desk-action="save-note" aria-label="${t("Save")}" title="${t("Save")}" ${!panel.noteDraft?.trim() ? "disabled" : ""}>${workspaceIcon("check")}</button>`}`}
    </div>`;
}
