import { escapeHtml as esc } from "../../finance.js";
import { t } from "../../i18n.js";
import { accepts, columns, firstPosition } from "./layout.js";
import { bilingual, platformText } from "./text.js";

export class WorkspaceGrid {
  constructor({ save, reset, render, icon, error }) {
    Object.assign(this, { save, reset, render, icon, error });
  }

  markup(layout, definitions, contents, controls = "") {
    if (!layout) return `<section class="workspace-skeleton" aria-busy="true" aria-label="${bilingual("Loading workspace", "در حال بارگیری میز کار")}"><i></i><i></i><i></i></section>`;
    const edit = this.editing === true;
    const widgets = [...layout.widgets].sort((a, b) => a.positionY - b.positionY || a.positionX - b.positionX);
    return `<section class="product-workspace">${edit || controls ? `<div class="workspace-toolbar">
      ${controls}
      <button class="platform-button" data-grid="edit" aria-pressed="${edit}">${edit ? t("Done") : bilingual("Edit layout", "ویرایش چیدمان")}</button>
      ${edit ? `<button class="platform-button platform-action" data-grid="add">${bilingual("Add widget", "افزودن ویجت")}</button>
        <button class="platform-button" data-grid="reset">${bilingual("Reset layout", "بازنشانی چیدمان")}</button>` : ""}
      </div>` : ""}
      ${!widgets.length ? `<section class="platform-card platform-empty"><p>${bilingual("Your workspace is empty.", "میز کار شما خالی است.")}</p><button class="platform-button" data-grid="add">${bilingual("Add widget", "افزودن ویجت")}</button></section>` : ""}
      <div class="product-grid ${edit ? "is-editing" : ""}">${widgets.map(item => {
        const definition = definitions.find(type => type.key === item.widgetKey);
        if (!definition) return "";
        const title = esc(item.configuration?.title || platformText(definition.displayName));
        const frameless = ["damedast.search", "damedast.calendar", "damedast.clock", "damedast.quick-links", "damedast.bookmarks", "sarosamoon.tasks", "sarosamoon.notes"].includes(item.widgetKey);
        return `<article class="platform-card product-widget ${frameless ? "is-frameless" : ""}" aria-label="${title}" data-instance="${item.id}" data-widget-type="${esc(definition.key)}" style="--widget-width:${item.width};--widget-compact-width:${Math.min(6,item.width)};--widget-height:${item.height};grid-column:${item.positionX + 1}/span ${item.width};grid-row:${item.positionY + 1}/span ${item.height}">
          ${!frameless || edit ? `<header>${this.icon(definition.icon)} <h2>${title}</h2>
          ${edit ? `<button class="platform-icon" data-grid="move" aria-label="${bilingual("Move widget", "جابه‌جایی ویجت")}">⠿</button>
            <button class="platform-icon" data-grid="settings" aria-label="${t("Settings")}">⋯</button>` : ""}</header>` : ""}
          <div class="product-widget-content">${contents(item.widgetKey, item)}</div>
          ${edit ? `<button class="platform-icon widget-resize" data-grid="resize" aria-label="${bilingual("Resize widget", "تغییر اندازه ویجت")}">⤡</button>` : ""}
        </article>`;
      }).join("")}</div></section>`;
  }

  attach(root, layout, definitions) {
    if (!layout) return;
    root.querySelector(".product-workspace").onclick = event => {
      const button = event.target.closest("[data-grid]");
      if (!button) return;
      const item = layout.widgets.find(widget => widget.id === button.closest("[data-instance]")?.dataset.instance);
      const definition = item && definitions.find(type => type.key === item.widgetKey);
      if (button.dataset.grid === "edit") { this.editing = !this.editing; this.render(); }
      if (button.dataset.grid === "add") this.addDialog(layout, definitions);
      if (button.dataset.grid === "reset") this.resetDialog();
      if (button.dataset.grid === "settings" || (event.detail === 0 && ["resize", "move"].includes(button.dataset.grid)))
        this.settingsDialog(layout, item, definition);
    };
    root.querySelectorAll('[data-grid="move"],[data-grid="resize"]').forEach(button => {
      button.onpointerdown = event => this.pointer(event, layout, definitions);
    });
  }

  dialog(title, body) {
    const dialog = document.querySelector("#platform-dialog");
    dialog.onclick = null;
    dialog.innerHTML = `<header><h2>${title}</h2><form method="dialog"><button class="platform-button">${t("Close")}</button></form></header>${body}`;
    dialog.showModal();
    return dialog;
  }

  addDialog(layout, definitions) {
    const dialog = this.dialog(bilingual("Add widget", "افزودن ویجت"), `<div class="widget-library">${definitions.map(definition =>
      `<button type="button" class="platform-button" data-widget-key="${definition.key}">${this.icon(definition.icon)} <strong>${esc(platformText(definition.displayName))}</strong><small>${esc(platformText(definition.description))}</small></button>`).join("")}</div>`);
    dialog.classList.add("widget-picker");
    dialog.addEventListener("close", () => dialog.classList.remove("widget-picker"), { once: true });
    dialog.onclick = event => {
      const key = event.target.closest("[data-widget-key]")?.dataset.widgetKey;
      if (!key) return;
      const item = firstPosition(layout.widgets, definitions.find(definition => definition.key === key));
      if (!item || layout.widgets.length >= 64) { this.error(new Error(bilingual("No room for another widget.", "فضایی برای افزودن ویجت باقی نمانده است."))); return; }
      void this.commit(dialog, [...layout.widgets, item]);
    };
  }

  settingsDialog(layout, item, definition) {
    if (!item || !definition) return;
    const field = (name, label, min, max) => `<label>${label}<input type="number" dir="ltr" name="${name}" min="${min}" max="${max}" value="${item[name]}" required></label>`;
    const dialog = this.dialog(bilingual("Widget settings", "تنظیمات ویجت"), `<form class="workspace-settings">
      <label>${t("Title")}<input name="title" maxlength="80" value="${esc(item.configuration?.title || "")}" placeholder="${esc(platformText(definition.displayName))}"></label>
      <div class="workspace-settings-grid">
        ${field("positionX", bilingual("Column (from 0)", "ستون (از صفر)"), 0, 11)}
        ${field("positionY", bilingual("Row (from 0)", "ردیف (از صفر)"), 0, 255)}
        ${field("width", bilingual("Width", "عرض"), definition.minimumSize.width, definition.maximumSize.width)}
        ${field("height", bilingual("Height", "ارتفاع"), definition.minimumSize.height, definition.maximumSize.height)}
      </div><div class="workspace-toolbar"><button class="platform-button platform-action">${t("Save")}</button>
      <button type="button" class="platform-button" data-remove-widget>${t("Delete")}</button></div></form>`);
    dialog.querySelector(".workspace-settings").onsubmit = event => {
      event.preventDefault();
      const fields = new FormData(event.currentTarget);
      const title = fields.get("title").trim();
      const candidate = { ...item, configuration: title ? { title } : null };
      for (const key of ["positionX", "positionY", "width", "height"]) candidate[key] = Number(fields.get(key));
      if (!accepts(layout.widgets, candidate, definition)) { this.overlapError(); return; }
      void this.commit(dialog, layout.widgets.map(widget => widget.id === item.id ? candidate : widget));
    };
    dialog.querySelector("[data-remove-widget]").onclick = () => this.commit(dialog, layout.widgets.filter(widget => widget.id !== item.id));
  }

  resetDialog() {
    const dialog = this.dialog(bilingual("Reset layout", "بازنشانی چیدمان"), `<p>${bilingual("Restore the default widget layout?", "چیدمان پیش‌فرض ویجت‌ها بازیابی شود؟")}</p><button class="platform-button platform-action" data-confirm-reset>${bilingual("Reset layout", "بازنشانی چیدمان")}</button>`);
    dialog.querySelector("[data-confirm-reset]").onclick = () => this.commit(dialog, null);
  }

  async commit(dialog, items) {
    try {
      if (items === null) await this.reset();
      else await this.save(items);
      dialog?.close();
    } catch (error) { this.error(error); }
  }

  pointer(event, layout, definitions) {
    if (!event.isPrimary || event.button !== 0) return;
    const grip = event.currentTarget;
    const card = grip.closest("[data-instance]");
    const grid = card.parentElement;
    const item = layout.widgets.find(widget => widget.id === card.dataset.instance);
    const definition = definitions.find(type => type.key === item.widgetKey);
    if (getComputedStyle(grid).display !== "grid" || matchMedia("(max-width: 1279px)").matches) {
      this.settingsDialog(layout, item, definition);
      return;
    }
    const gridStyle = getComputedStyle(grid);
    const gap = Number.parseFloat(gridStyle.columnGap);
    const tracks = gridStyle.gridTemplateColumns.split(/\s+/).map(Number.parseFloat);
    const offsets = [0];
    for (const width of tracks) offsets.push(offsets.at(-1) + width + gap);
    const nearest = value => offsets.reduce((best, offset, index) => Math.abs(offset - value) < Math.abs(offsets[best] - value) ? index : best, 0);
    const row = Number.parseFloat(gridStyle.gridAutoRows) + Number.parseFloat(gridStyle.rowGap);
    const direction = gridStyle.direction === "rtl" ? -1 : 1;
    const resize = grip.dataset.grid === "resize";
    let candidate = item;
    let valid = true;
    let moved = false;
    grip.setPointerCapture(event.pointerId);
    grip.onpointermove = move => {
      const origin = resize ? item.positionX + item.width : item.positionX;
      const dx = nearest(offsets[origin] + (move.clientX - event.clientX) * direction) - origin;
      const dy = Math.round((move.clientY - event.clientY) / row);
      const next = resize ? { ...item, width: item.width + dx, height: item.height + dy }
        : { ...item, positionX: item.positionX + dx, positionY: item.positionY + dy };
      moved ||= dx !== 0 || dy !== 0;
      valid = accepts(layout.widgets, next, definition);
      card.classList.toggle("widget-obstructed", !valid);
      if (!valid) return;
      candidate = next;
      card.style.gridColumn = `${next.positionX + 1}/span ${next.width}`;
      card.style.gridRow = `${next.positionY + 1}/span ${next.height}`;
    };
    const cleanup = () => {
      grip.onpointermove = null;
      grip.onpointerup = null;
      grip.onpointercancel = null;
      card.classList.remove("widget-obstructed");
    };
    grip.onpointercancel = () => { cleanup(); this.render(); };
    grip.onpointerup = async () => {
      cleanup();
      if (!moved) { this.settingsDialog(layout, item, definition); return; }
      if (!valid) { this.render(); this.overlapError(); return; }
      await this.commit(null, layout.widgets.map(widget => widget.id === item.id ? candidate : widget));
      this.render();
    };
  }

  overlapError() { this.error(new Error(bilingual("Choose an open position or a smaller size.", "جای خالی یا اندازهٔ کوچک‌تری انتخاب کنید."))); }
}
