import { dateControl, solarText } from "../../calendar.js";
import { escapeHtml as esc } from "../../finance.js";
import { t, localizedNumber } from "../../i18n.js";
import { bilingual } from "../shared/text.js";
import { action, empty } from "../shared/widgets.js";

export function goalsPage(records) {
  const goals = records.filter(record => record.kind === "personalGoal");
  return `<div class="page-heading"><h2>${bilingual("Personal goals", "اهداف شخصی")}</h2>${action(bilingual("New goal", "هدف جدید"), "goal-new")}</div>
    <div class="routine-cards">${goals.length ? goals.map(record => `<article class="platform-card">
      <h3 dir="auto">${esc(record.data.title)}</h3><p dir="auto">${esc(record.data.notes)}</p>
      ${record.data.deadline ? `<p>${solarText(record.data.deadline, true)}</p>` : ""}
      <p>${localizedNumber(record.data.progress)}٪</p><progress max="100" value="${record.data.progress}" aria-label="${bilingual("Goal progress", "پیشرفت هدف")}"></progress>
      <div class="workspace-toolbar">${action(t("Edit"), `goal-edit:${record.id}`)}</div></article>`).join("") : empty()}</div>`;
}

export function editGoal(grid, record, save, remove) {
  const value = record?.data || {};
  const dialog = grid.dialog(record ? t("Edit") : bilingual("New goal", "هدف جدید"), `<form class="workspace-settings">
    <label>${t("Title")}<input name="title" value="${esc(value.title || "")}" maxlength="120" required></label>
    <label>${t("Notes")}<textarea name="notes" maxlength="2000">${esc(value.notes || "")}</textarea></label>
    <label>${bilingual("Progress (%)", "پیشرفت (درصد)")}<input type="number" name="progress" value="${value.progress || 0}" min="0" max="100" required></label>
    ${dateControl(bilingual("Target date", "تاریخ هدف"), "deadline", value.deadline || "")}
    <p class="form-error" role="alert"></p>
    <div class="workspace-toolbar"><button class="platform-button platform-action">${t("Save")}</button>
    ${record ? `<button class="platform-button" type="button" data-delete-goal>${t("Delete")}</button>` : ""}</div></form>`);
  const form = dialog.querySelector(".workspace-settings");
  async function submit(work) {
    const buttons = [...form.querySelectorAll("button")];
    buttons.forEach(button => { button.disabled = true; });
    try { await work(); dialog.close(); }
    catch (error) { form.querySelector(".form-error").textContent = error.message; }
    finally { buttons.forEach(button => { button.disabled = false; }); }
  }
  form.onsubmit = event => {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(form));
    data.title = data.title.trim();
    data.progress = Number(data.progress);
    data.deadline ||= null;
    void submit(() => save(data, record));
  };
  if (record) form.querySelector("[data-delete-goal]").onclick = () => submit(() => remove(record));
}
