import { escapeHtml as esc } from "../../finance.js";
import { t } from "../../i18n.js";
import { accepts, columns, maxRows, firstPosition } from "./layout.js";
import { bilingual, platformText } from "./text.js";



export class WorkspaceGrid {
  constructor({ save, reset, render, icon, error, bookmarks }) {
    Object.assign(this, { save, reset, render, icon, error, bookmarks });
  }

  markup(layout, definitions, contents, controls = "") {
    if (!layout) return `<section class="workspace-skeleton" aria-busy="true" aria-label="${bilingual("Loading workspace", "در حال بارگیری میز کار")}"><i></i><i></i><i></i></section>`;
    const edit = this.editing === true;
    const unplaced = layout.widgets.filter(item=>item.positionX<0 || item.positionY<0);
    const widgets = layout.widgets.filter(item=>item.positionX>=0 && item.positionY>=0).sort((a, b) => a.positionY - b.positionY || a.positionX - b.positionX);
    return `<section class="product-workspace">${edit || controls ? `<div class="workspace-toolbar">
      ${controls}
      <button class="platform-button" data-grid="edit" aria-pressed="${edit}">${edit ? t("Done") : bilingual("Edit layout", "ویرایش چیدمان")}</button>
      ${edit ? `<button class="platform-button platform-action" data-grid="add">${bilingual("Add widget", "افزودن ویجت")}</button>
        <button class="platform-button" data-grid="reset">${bilingual("Reset layout", "بازنشانی چیدمان")}</button>` : ""}
      </div>` : ""}
      ${edit && unplaced.length ? `<button class="platform-button workspace-overflow" data-grid="unplaced">${bilingual("Unplaced items", "آیتم‌های خارج از چیدمان")} (${unplaced.length})</button>` : ""}
      <div class="product-grid ${edit ? "is-editing" : ""}">${widgets.map(item => {
        const definition = definitions.find(type => type.key === item.widgetKey);
        if (!definition) return "";
        const title = esc(item.configuration?.title || platformText(definition.displayName));
        const resizable = true;
        const frameless = ["damedast.bookmark", "damedast.search", "damedast.calendar", "damedast.gregorian-calendar", "damedast.clock", "damedast.quick-links", "damedast.bookmarks", "sarosamoon.tasks", "sarosamoon.notes"].includes(item.widgetKey);
        return `<article class="platform-card product-widget ${resizable ? "widget-can-resize" : "widget-auto-sized"} ${frameless ? "is-frameless" : ""}" aria-label="${title}" data-instance="${item.id}" data-widget-type="${esc(definition.key)}" style="--widget-x:${item.positionX};--widget-y:${item.positionY};--widget-width:${item.width};--widget-compact-width:${Math.min(6,item.width)};--widget-height:${item.height};grid-column:${item.positionX + 1}/span ${item.width};grid-row:${item.positionY + 1}/span ${item.height}">
          ${!frameless || edit ? `<header>${this.icon(definition.icon)} <h2>${title}</h2>
          ${edit ? `<button class="platform-icon" data-grid="move" aria-label="${bilingual("Move widget", "جابه‌جایی ویجت")}">⠿</button>
            <button class="platform-icon" data-grid="settings" aria-label="${t("Settings")}">⋯</button>` : ""}</header>` : ""}
          <div class="product-widget-content">${contents(item.widgetKey, item)}</div>
          ${edit && resizable ? `<button type="button" class="widget-resize widget-resize-width" data-grid="resize" data-resize-axis="width" aria-label="${bilingual("Resize width", "تغییر عرض")}"></button>
            <button type="button" class="widget-resize widget-resize-height" data-grid="resize" data-resize-axis="height" aria-label="${bilingual("Resize height", "تغییر ارتفاع")}"></button>
            <button type="button" class="platform-icon widget-resize widget-resize-corner" data-grid="resize" data-resize-axis="both" aria-label="${bilingual("Resize widget", "تغییر اندازه ویجت")}">⤡</button>` : ""}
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
      if (button.dataset.grid === "unplaced") this.unplacedDialog(layout, definitions);
      if (button.dataset.grid === "add") this.addDialog(layout, definitions);
      if (button.dataset.grid === "reset") this.resetDialog();
      if (button.dataset.grid === "settings")
        this.settingsDialog(layout, item, definition);
    };
    root.querySelectorAll('[data-grid="move"],[data-grid="resize"]').forEach(button => {
      button.onpointerdown = event => this.pointer(event, layout, definitions);
      button.onkeydown = event => this.keyboard(event, layout, definitions);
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
    const dialog = this.dialog(bilingual("Add widget", "افزودن ویجت"), `<div class="widget-library">${definitions.filter(definition=>!["damedast.quick-links","damedast.bookmarks"].includes(definition.key) && (definition.key!=="damedast.stopwatch" || !layout.widgets.some(item=>item.widgetKey===definition.key))).map(definition =>
      `<button type="button" class="platform-button" data-widget-key="${definition.key}">${this.icon(definition.icon)} <strong>${esc(platformText(definition.displayName))}</strong><small>${esc(platformText(definition.description))}</small></button>`).join("")}</div>`);
    dialog.classList.add("widget-picker");
    dialog.addEventListener("close", () => dialog.classList.remove("widget-picker"), { once: true });
    dialog.onclick = event => {
      const key = event.target.closest("[data-widget-key]")?.dataset.widgetKey;
      if (!key) return;
      const item = firstPosition(layout.widgets, definitions.find(definition => definition.key === key));
      if (!item || layout.widgets.length >= 150) { this.error(new Error(bilingual("No room for another widget.", "فضایی برای افزودن ویجت باقی نمانده است."))); return; }
      if (key === "damedast.bookmark") { dialog.close(); this.settingsDialog(layout,item,definitions.find(type=>type.key===key),true); return; }
      void this.commit(dialog, [...layout.widgets, item]);
    };
  }

  settingsDialog(layout, item, definition, adding = false) {
    if (!item || !definition) return;
    const dialog = this.dialog(bilingual("Widget settings", "تنظیمات ویجت"), `<form class="workspace-settings">
      <label>${t("Title")}<input name="title" maxlength="80" value="${esc(item.configuration?.title || "")}" placeholder="${esc(platformText(definition.displayName))}"></label>
${item.widgetKey === "damedast.bookmark" ? `<label>${bilingual("Website address","آدرس سایت")}<input name="url" type="url" maxlength="2000" dir="ltr" required value="${esc(item.configuration?.url || "")}"></label><select data-saved-bookmark aria-label="${bilingual("Saved bookmarks","بوکمارک‌های ذخیره‌شده")}"><option value="">${bilingual("Choose saved bookmark","انتخاب بوکمارک ذخیره‌شده")}</option>${(this.bookmarks?.() || []).map((record,index)=>`<option value="${index}">${esc(record.data.title)}</option>`).join("")}</select>` : ""}
      <div class="workspace-toolbar"><button class="platform-button platform-action">${t("Save")}</button>
      <button type="button" class="platform-button" data-remove-widget>${t("Delete")}</button></div></form>`);
    dialog.querySelector(".workspace-settings").onsubmit = event => {
      event.preventDefault();
      const fields = new FormData(event.currentTarget);
      const title = fields.get("title").trim();
      const configuration = { ...item.configuration };
      if (item.widgetKey === "damedast.bookmark") {
        try { const url=new URL(fields.get("url")); if(!["https:","http:"].includes(url.protocol) || url.username || url.password) return; configuration.url=url.href; } catch { return; }
      }
      if (title) configuration.title = title;
      else delete configuration.title;
      const candidate = { ...item, configuration: Object.keys(configuration).length ? configuration : null };
      if (!accepts(layout.widgets, candidate, definition)) { this.overlapError(); return; }
      void this.commit(dialog, adding ? [...layout.widgets,candidate] : layout.widgets.map(widget => widget.id === item.id ? candidate : widget));
    };
    const saved=dialog.querySelector("[data-saved-bookmark]");
    if(saved) saved.onchange=()=>{
      const record=this.bookmarks?.()[Number(saved.value)];
      if(saved.value && record) {
        dialog.querySelector('[name="title"]').value=record.data.title.slice(0,80);
        dialog.querySelector('[name="url"]').value=record.data.url;
      }
    };
    dialog.querySelector("[data-remove-widget]").onclick = () => this.commit(dialog, layout.widgets.filter(widget => widget.id !== item.id));
  }

  unplacedDialog(layout, definitions) {
    const dialog=this.dialog(bilingual("Unplaced items","آیتم‌های خارج از چیدمان"),
      '<div class="widget-library">'+layout.widgets.filter(item=>item.positionX<0).map(item=>
        '<button class="platform-button" data-restore-instance="'+item.id+'">'+esc(item.configuration?.title || platformText(definitions.find(type=>type.key===item.widgetKey)?.displayName || item.widgetKey))+'</button>').join("")+'</div>');
    dialog.onclick=event=>{
      const id=event.target.closest("[data-restore-instance]")?.dataset.restoreInstance;
      if(!id) return;
      const item=layout.widgets.find(item=>item.id===id);
      const definition=definitions.find(type=>type.key===item.widgetKey);
      const next=firstPosition(layout.widgets,{...definition,defaultSize:{width:item.width,height:item.height}},id);
      if(!next) { this.overlapError(); return; }
      void this.commit(dialog,layout.widgets.map(old=>old.id===id ? {...item,positionX:next.positionX,positionY:next.positionY} : old));
    };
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

  applyGeometry(card, item) {
    for (const [name, value] of Object.entries({
      x:item.positionX, y:item.positionY, width:item.width,
      "compact-width":Math.min(6,item.width), height:item.height
    })) card.style.setProperty("--widget-"+name, value);
    card.style.gridColumn = (item.positionX+1)+"/span "+item.width;
    card.style.gridRow = (item.positionY+1)+"/span "+item.height;
  }

  resizeCandidate(item, definition, dx, dy, axis) {
    const clamp = (value, min, max) => Math.min(max,Math.max(min,value));
    return {
      ...item,
      width:axis === "height" ? item.width : clamp(item.width+dx,definition.minimumSize.width,
        Math.min(definition.maximumSize.width,columns-item.positionX)),
      height:axis === "width" ? item.height : clamp(item.height+dy,definition.minimumSize.height,
        Math.min(definition.maximumSize.height,maxRows-item.positionY))
    };
  }

  async keyboard(event, layout, definitions) {
    if (!["ArrowLeft","ArrowRight","ArrowUp","ArrowDown"].includes(event.key) || this.dragging) return;
    const grip = event.currentTarget;
    const item = layout.widgets.find(widget=>widget.id===grip.closest("[data-instance]").dataset.instance);
    const definition = definitions.find(type=>type.key===item.widgetKey);
    const resize = grip.dataset.grid === "resize";
    event.preventDefault();
    event.stopPropagation();
    const rtl = getComputedStyle(grip).direction === "rtl" ? -1 : 1;
    const dx = (event.key === "ArrowRight" ? 1 : event.key === "ArrowLeft" ? -1 : 0)*rtl;
    const dy = event.key === "ArrowDown" ? 1 : event.key === "ArrowUp" ? -1 : 0;
    const mobile = false;
    const next = resize ? this.resizeCandidate(item,definition,dx,dy,mobile ? "height" : grip.dataset.resizeAxis)
      : {...item,positionX:item.positionX+dx,positionY:item.positionY+dy};
    if (!accepts(layout.widgets,next,definition)) { this.overlapError(); return; }
    this.dragging = true;
    try {
      await this.commit(null,layout.widgets.map(widget=>widget.id===item.id ? next : widget));
      this.render();
      document.querySelector('[data-instance="'+item.id+'"] [data-grid="'+grip.dataset.grid+'"]'+
        (resize ? '[data-resize-axis="'+grip.dataset.resizeAxis+'"]' : ""))?.focus();
    } finally { this.dragging = false; }
  }

  pointer(event, layout, definitions) {
    if (!event.isPrimary || event.button !== 0 || this.dragging) return;
    const grip = event.currentTarget;
    const card = grip.closest("[data-instance]");
    const grid = card.parentElement;
    const item = layout.widgets.find(widget=>widget.id===card.dataset.instance);
    const definition = definitions.find(type=>type.key===item.widgetKey);
    const resize = grip.dataset.grid === "resize";
    const style = getComputedStyle(grid);
    const mobile = false;
    const axis = mobile ? "height" : grip.dataset.resizeAxis;
    const offsets = (tracks,gap) => {
      const result = [0];
      for (const size of tracks) result.push(result.at(-1)+size+gap);
      return result;
    };
    const x = offsets(style.gridTemplateColumns.split(/\s+/).map(Number.parseFloat),parseFloat(style.columnGap)||0);
    const rowGap = parseFloat(style.rowGap)||0;
    const y = offsets(style.gridTemplateRows.split(/\s+/).map(Number.parseFloat),rowGap);
    const nearest = (tracks,value) => tracks.reduce((best,offset,index)=>
      Math.abs(offset-value)<Math.abs(tracks[best]-value) ? index : best,0);
    const direction = style.direction === "rtl" ? -1 : 1;
    const originalStyle = card.getAttribute("style");
    const viewport = {width:innerWidth,height:innerHeight};
    let candidate = item, valid = true, moved = false;
    this.dragging = true;
    event.preventDefault();
    grip.setPointerCapture(event.pointerId);
    grid.classList.add("is-transforming");
    card.classList.add("widget-transforming");
    const restore = () => card.setAttribute("style",originalStyle);
    const cleanup = () => {
      grip.onpointermove = grip.onpointerup = grip.onpointercancel = grip.onlostpointercapture = null;
      document.removeEventListener("keydown",escape);
      window.removeEventListener("resize",cancelOnResize);
      grid.classList.remove("is-transforming");
      card.classList.remove("widget-transforming","widget-obstructed");
      if (grip.hasPointerCapture(event.pointerId)) grip.releasePointerCapture(event.pointerId);
    };
    const cancel = () => { cleanup(); restore(); this.dragging = false; };
    const escape = key => { if (key.key === "Escape") { key.preventDefault(); cancel(); } };
    const cancelOnResize = () => { if (innerWidth!==viewport.width || innerHeight!==viewport.height) cancel(); };
    document.addEventListener("keydown",escape);
    window.addEventListener("resize",cancelOnResize);
    grip.onpointermove = move => {
      const originX = resize ? item.positionX+item.width : item.positionX;
      const originY = resize ? item.positionY+item.height : item.positionY;
      const dx = mobile ? 0 : nearest(x,x[originX]+(move.clientX-event.clientX)*direction)-originX;
      const dy = mobile ? Math.round((move.clientY-event.clientY)/(84+rowGap))
        : nearest(y,y[originY]+move.clientY-event.clientY)-originY;
      moved ||= Math.abs(move.clientX-event.clientX)>3 || Math.abs(move.clientY-event.clientY)>3;
      const next = resize ? this.resizeCandidate(item,definition,dx,dy,axis)
        : {...item,positionX:item.positionX+dx,positionY:item.positionY+dy};
      valid = accepts(layout.widgets,next,definition);
      card.classList.toggle("widget-obstructed",!valid);
      if (!valid) return;
      candidate = next;
      this.applyGeometry(card,next);
      if (mobile && !resize) card.style.transform = "translateY("+(move.clientY-event.clientY)+"px)";
    };
    grip.onpointercancel = cancel;
    grip.onlostpointercapture = cancel;
    grip.onpointerup = async () => {
      cleanup();
      restore();
      if (!moved) { this.dragging = false; return; }
      if (!valid) { this.dragging = false; this.overlapError(); return; }
      const changed = ["positionX","positionY","width","height"].some(key=>candidate[key]!==item[key]);
      try {
        if (changed) {
          await this.commit(null,layout.widgets.map(widget=>widget.id===item.id ? candidate : widget));
          this.render();
        }
      } finally { this.dragging = false; }
    };
  }

  overlapError() { this.error(new Error(bilingual("Choose an open position or a smaller size.", "جای خالی یا اندازهٔ کوچک‌تری انتخاب کنید."))); }
}
