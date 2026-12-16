import { t } from "./i18n.js";
import { googleServiceIcon } from "./google-services.js";

export function deskSearchMarkup(icon) {
  return `<form class="desk-web-search" data-desk-web-search role="search"><span class="desk-search-provider" aria-hidden="true">${googleServiceIcon("google")}</span><input name="query" type="search" maxlength="300" autocomplete="off" placeholder="${t("Search the web")}" aria-label="${t("Search with Google")}"><button type="submit" aria-label="${t("Search with Google")}">${icon("arrow")}</button></form>`;
}
export function deskFloatingActions(editing, icon) {
  return `<div class="create-launcher create-launcher-floating desk-floating-actions"><button type="button" id="mobile-add" class="primary" data-desk-action="add" aria-label="${t("Add component")}">${icon("plus")}</button><button type="button" class="desk-edit-fab" data-desk-action="toggle-edit" aria-pressed="${editing}" aria-label="${t(editing ? "Finish editing" : "Edit workbench")}">${icon(editing ? "check" : "edit")}</button></div>`;
}

export const componentGroups = [
  { id: "daily", title: "Everyday tools", types: ["search", "googleServices", "shortcut", "clock", "plainCalendar", "link", "calculator", "stopwatch", "keyGenerator", "image", "pet"] },
  { id: "writing", title: "Writing and planning", types: ["notes", "tasks", "reminders"] },
  { id: "money", title: "Finances", types: ["summary", "accounts", "installments", "goals", "markets", "allocation", "assets", "receivables"] },
];
export function componentPicker(catalog, icon) {
  return `<div class="desk-catalog">
    <label class="sr-only" for="desk-catalog-search">${t("Search components")}</label>
    <input id="desk-catalog-search" type="search" autocomplete="off" placeholder="${t("Search components")}" autofocus>
    <nav class="desk-component-tabs" aria-label="${t("Components")}">${componentGroups.map((group, index) => `<button type="button" aria-pressed="${index === 0}" data-component-category="${group.id}" aria-controls="component-group-${group.id}">${t(group.title)}</button>`).join("")}</nav>
    <div class="desk-catalog-results">${componentGroups.map((group, index) => `<section id="component-group-${group.id}" data-component-group="${group.id}" ${index ? "hidden" : ""}><h3>${t(group.title)}</h3><div class="desk-component-picker">${group.types.map(type => {
      const spec = catalog.find(spec => spec.type === type);
      return `<label data-component-option><input type="radio" name="widgetType" value="${type}" ${type === "search" ? "checked" : ""} required><span><i aria-hidden="true">${icon(spec.glyph)}</i><strong>${t(spec.title)}</strong></span></label>`;
    }).join("")}</div></section>`).join("")}<p class="small-note" data-component-empty role="status" hidden>${t("No components found")}</p></div>
  </div>`;
}
