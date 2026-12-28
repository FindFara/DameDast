import { ProgrammingTools } from "./programming.js";
import { DeskNetwork } from "./network.js";
import { DeskWeather, defaultWeatherCity, normalizeWeatherCity } from "./weather.js";
import { toolMark } from "./components/tools.js";
import { escapeHtml as esc } from "../../finance.js";
import { t, localizedNumber } from "../../i18n.js";
import { marketChoices, defaultMarketSymbols, validMarketSymbols, marketMark } from "../../desk-markets.js";
import { instruments } from "../../market-catalog.js";
import { bilingual } from "../shared/text.js";
import { openBookmarkDialog, bookmarkUrl } from "./bookmarks.js";
import { translatorMarkup, shortcutGroups } from "./widgets.js";

const read = (key, fallback) => { try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; } };
const write = (key, value) => { try { localStorage.setItem(key, JSON.stringify(value)); } catch {} };
export class DeskController {
  constructor(platform) { this.platform = platform; this.weather=new DeskWeather(); this.network=new DeskNetwork(); this.programming=new ProgrammingTools(); }
  get scope() { return this.platform.scope; }
  key(id) { return `damedast:glass:${this.scope}:${id}`; }
  state(id) { const result = read(this.key(id), {}); return result && typeof result === "object" && !Array.isArray(result) ? result : {}; }
  patch(id, patch) { const state = { ...this.state(id), ...patch }; write(this.key(id), state); return state; }
  context(c, item) {
    const state = this.state(item.id);
    const order = read(this.key("bookmark-order"), []);
    const symbols = validMarketSymbols(state.symbols) ? state.symbols.split(",") : defaultMarketSymbols;
    return { ...c, widgetId: item.id, widgetSize: {width:item.width,height:item.height}, widgetConfiguration: item.configuration, draft: state.translator || {}, panel: state.panel || {}, marketSymbols: symbols,
      weatherCity:normalizeWeatherCity(state.weatherCity) || defaultWeatherCity,
      toolIds:Array.isArray(state.toolIds) ? state.toolIds.filter(id=>shortcutGroups.tools.some(item=>item.id===id)) : null,
      priceEditing: !!state.priceEditing, bookmarkOrder: Array.isArray(order) ? order : [], shortcutDestinations: this.state("shortcuts") };
  }
  attach(root, c) {
    this.current = c;
    this.weather.refresh(root);
    this.network.attach(root);
    this.programming.attach(root,this.scope);
    root.querySelectorAll("[data-platform-web-search]").forEach(form => form.onsubmit = event => {
      event.preventDefault();
      const query = form.elements.query.value.trim();
      if (query) location.assign("https://www.google.com/search?q=" + encodeURIComponent(query));
    });
    this.bindTranslator(root);
    root.querySelectorAll('[role="tablist"]').forEach(tabs => tabs.onkeydown = event => {
      if (!["ArrowLeft","ArrowRight","Home","End"].includes(event.key)) return;
      const buttons = [...tabs.querySelectorAll('[role="tab"]')];
      const index = buttons.indexOf(document.activeElement);
      if (index < 0) return;
      event.preventDefault();
      const next = event.key === "Home" ? 0 : event.key === "End" ? buttons.length-1 : (index + (event.key === "ArrowRight" ? 1 : -1) + buttons.length) % buttons.length;
      buttons[next].click();
    });
    root.querySelectorAll("[data-panel-filter],[data-panel-sort]").forEach(select => select.onchange = () => {
      const id = this.id(select);
      const state = this.state(id);
      this.patch(id, { panel: { ...state.panel, [select.hasAttribute("data-panel-filter") ? "filter" : "sort"]: select.value } });
      this.platform.callbacks.render();
    });
    root.querySelectorAll("[data-note-draft]").forEach(textarea => textarea.oninput = () => {
      const id = this.id(textarea), state = this.state(id);
      this.patch(id, { panel: { ...state.panel, noteDraft: textarea.value } });
      textarea.parentElement.querySelector('[data-desk-action="save-note"]').disabled = !textarea.value.trim();
    });
    root.querySelectorAll("[data-quick-task]").forEach(form => {
      form.oninput = () => { const id = this.id(form); this.patch(id, { panel: { ...this.state(id).panel, taskDraft: form.elements.title.value } }); };
      form.onsubmit = event => {
        event.preventDefault();
        const title = form.elements.title.value.trim();
        if (title) this.platform.callbacks.newTask(title);
      };
    });
    root.querySelectorAll("[data-bookmark-id]").forEach(tile => {
      tile.ondragstart = event => { event.dataTransfer.setData("text/damedast-bookmark", tile.dataset.bookmarkId); event.dataTransfer.effectAllowed = "move"; };
      tile.ondragover = event => { if (Array.from(event.dataTransfer.types).includes("text/damedast-bookmark")) event.preventDefault(); };
      tile.ondrop = event => {
        event.preventDefault();
        const id = event.dataTransfer.getData("text/damedast-bookmark");
        this.reorder(id, tile.dataset.bookmarkId);
      };
    });
  }
  id(element) { return element.closest("[data-instance]")?.dataset.instance || element.closest("[data-desk-id]")?.dataset.deskId; }
  bindTranslator(root) {
    root.querySelectorAll("[data-translator]").forEach(box => {
      const update = () => {
        const id = this.id(box);
        const draft = { source: box.querySelector('[name="source"]').value, target: box.querySelector('[name="target"]').value, text: box.querySelector('[name="text"]').value };
        this.patch(id, { translator: draft });
        const link = box.querySelector("[data-translation-link]");
        link.href = "https://translate.google.com/?sl=" + draft.source + "&tl=" + draft.target + "&text=" + encodeURIComponent(draft.text) + "&op=translate";
      };
      box.oninput = update;
      box.onchange = update;
    });
  }
  reorder(id, target) {
    const links = this.current.records.filter(row => row.kind === "bookmark" && !row.deleted);
    if (!links.some(row => row.id === id) || !links.some(row => row.id === target) || id === target) return;
    const saved = read(this.key("bookmark-order"), []);
    const order = [...new Set([...(Array.isArray(saved) ? saved : []), ...links.map(row => row.id)])].filter(key => links.some(row => row.id === key));
    order.splice(order.indexOf(id),1);
    order.splice(order.indexOf(target),0,id);
    write(this.key("bookmark-order"), order);
    this.platform.callbacks.render();
  }
  handle(event) {
    const button = event.target.closest("[data-desk-action]");
    if (!button) return false;
    event.preventDefault();
    const action = button.dataset.deskAction;
    const id = this.id(button), state = this.state(id);
    const callbacks = this.platform.callbacks;
    if(action==="choose-weather-city") {
      const owner=this.scope,city=normalizeWeatherCity(state.weatherCity) || defaultWeatherCity;
      const dialog=this.platform.grid.dialog(bilingual("Weather city","شهر آب‌وهوا"),`<form class="workspace-settings weather-city-form"><label>${bilingual("City name","نام شهر")}<input name="city" type="text" dir="auto" maxlength="80" required value="${esc(city)}" placeholder="${bilingual("e.g. Tehran or Shiraz","مثلاً تهران یا شیراز")}" autocomplete="off"></label><p data-weather-city-error role="alert" hidden></p><button class="platform-button platform-action" type="submit">${t("Save")}</button></form>`);
      dialog.querySelector(".weather-city-form").onsubmit=event=>{
        event.preventDefault();if(owner!==this.scope){dialog.close();return;}
        const value=normalizeWeatherCity(event.currentTarget.elements.city.value),error=dialog.querySelector("[data-weather-city-error]");
        if(!value){error.hidden=false;error.textContent=bilingual("Enter a valid city name.","نام معتبر شهر را وارد کن.");return;}
        this.patch(id,{weatherCity:value});dialog.close();callbacks.render();
      };
      return true;
    }
    if (action === "add-bookmark") openBookmarkDialog(this.platform.dialog, callbacks, null, button.dataset.quick === "true");
    if (action === "edit-bookmark") {
      const record = this.current.records.find(row => row.kind === "bookmark" && row.id === button.dataset.id);
      if (record) openBookmarkDialog(this.platform.dialog, callbacks, record);
    }
    if (action === "move-bookmark") {
      const box = button.closest(".desk-link-tiles");
      const ids = [...box.querySelectorAll("[data-bookmark-id]")].map(tile => tile.dataset.bookmarkId);
      const index = ids.indexOf(button.dataset.id), next = index + Number(button.dataset.step);
      if (next >= 0 && next < ids.length) {
        const old = ids[next]; ids[next] = ids[index]; ids[index] = old;
        const stored = read(this.key("bookmark-order"), []);
        write(this.key("bookmark-order"), [...ids, ...(Array.isArray(stored) ? stored : []).filter(key => !ids.includes(key))]);
        callbacks.render();
      }
    }
    if (action === "convert-date") {
      const dialog = this.platform.grid.dialog(bilingual("Date conversion","تبدیل تاریخ"), `<form class="workspace-settings" data-date-converter><label>${t("Date")}<input type="date" required value="${this.current.today}" aria-label="${t("Date")}"></label><output role="status" dir="auto"></output></form>`);
      const input = dialog.querySelector("input"), output = dialog.querySelector("output");
      const convert = () => {
        if (!input.value || !input.validity.valid) { output.textContent = ""; return; }
        output.textContent = new Intl.DateTimeFormat("fa-IR-u-ca-persian", { dateStyle: "full", timeZone: "UTC" }).format(new Date(input.value + "T12:00Z"));
      };
      input.oninput = convert; convert();
      dialog.querySelector("form[data-date-converter]").onsubmit = event => event.preventDefault();
    }
    if (action === "edit-prices") { this.patch(id, { priceEditing: !state.priceEditing }); callbacks.render(); }
    if (action === "remove-price") {
      const current = validMarketSymbols(state.symbols) ? state.symbols.split(",") : defaultMarketSymbols;
      const next = current.filter(symbol => symbol !== button.dataset.symbol).join(",");
      if (validMarketSymbols(next)) { this.patch(id, { symbols: next }); callbacks.render(); }
      else callbacks.error(new Error(bilingual("Keep at least one price.", "حداقل یک قیمت نگه دار.")));
    }

 if (action === "choose-prices") {
  const owner=this.scope;
  const selected=validMarketSymbols(state.symbols) ? state.symbols.split(",") : defaultMarketSymbols;
  const dialog=this.platform.grid.dialog(bilingual("Choose currencies","انتخاب ارزها"),`<form class="desk-price-chooser currency-picker-body">
   <label class="currency-picker-search"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/></svg><input type="search" data-currency-search autocomplete="off" placeholder="${bilingual("Search name or symbol","جست‌وجوی نام یا نماد ارز")}" aria-label="${bilingual("Search currencies","جست‌وجوی ارزها")}"></label>
   <div class="currency-picker-summary"><span data-currency-count role="status"></span><small>${bilingual("Choose up to 8","حداکثر ۸ مورد انتخاب کن")}</small></div>
   <div class="currency-picker-options">${marketChoices.map(symbol=>{
    const item=instruments.find(item=>item.symbol===symbol);if(!item)return "";
    return `<label class="currency-picker-tile" data-currency-text="${esc(symbol+" "+item.name+" "+item.nameFa)}">
     <input type="checkbox" name="symbols" value="${esc(symbol)}" ${selected.includes(symbol) ? "checked" : ""}>
     <span class="currency-picker-mark">${marketMark(symbol)}</span><strong dir="ltr" lang="en">${esc(symbol)}</strong><small>${esc(item.nameFa)}</small>
    </label>`;
   }).join("")}</div>
   <p class="currency-picker-empty" hidden>${bilingual("No matching currencies","ارزی با این نام پیدا نشد.")}</p>
   <footer class="currency-picker-footer"><p class="bookmark-error" role="alert"></p><button type="submit" class="platform-button platform-action">${t("Save")}</button></footer>
  </form>`);
  dialog.classList.add("widget-manager-dialog","currency-picker-dialog");
  dialog.addEventListener("close",()=>dialog.classList.remove("widget-manager-dialog","currency-picker-dialog"),{once:true});
  const form=dialog.querySelector("form.desk-price-chooser"),search=form.querySelector("[data-currency-search]");
  const options=form.querySelector(".currency-picker-options");
  const fitTiles=()=>{
   const tile=[...options.children].find(node=>!node.hidden);
   if(tile)options.style.gridAutoRows=tile.getBoundingClientRect().width+"px";
  };
  const observer=new ResizeObserver(fitTiles);observer.observe(options);
  dialog.addEventListener("close",()=>observer.disconnect(),{once:true});
  const normalize=value=>value.toLocaleLowerCase().replace(/ي/g,"ی").replace(/ك/g,"ک").replace(/\u200c/g," ").replace(/\s+/g," ").trim();
  const update=()=>{
   const inputs=[...form.querySelectorAll('input[name="symbols"]')],count=inputs.filter(input=>input.checked).length;
   form.querySelector("[data-currency-count]").textContent=localizedNumber(count)+" / "+localizedNumber(8)+" "+bilingual("selected","انتخاب‌شده");
   inputs.forEach(input=>input.disabled=!input.checked && count>=8);
   const words=normalize(search.value).split(" ").filter(Boolean);
   let shown=0;
   for(const tile of form.querySelectorAll("[data-currency-text]")){
    tile.hidden=!words.every(word=>normalize(tile.dataset.currencyText).includes(word));
    if(!tile.hidden)shown++;
   }
   form.querySelector(".currency-picker-empty").hidden=shown>0;
   fitTiles();
  };
  search.oninput=update;form.onchange=update;
  search.onkeydown=event=>{if(event.key==="Enter")event.preventDefault();};
  form.onsubmit=event=>{
   event.preventDefault();
   if(this.scope!==owner){dialog.close();return;}
   const symbols=[...form.querySelectorAll('input[name="symbols"]:checked')].map(input=>input.value).join(",");
   if(!validMarketSymbols(symbols)){form.querySelector('[role="alert"]').textContent=bilingual("Choose 1 to 8 currencies.","بین ۱ تا ۸ ارز انتخاب کن.");return;}
   this.patch(id,{symbols});dialog.close();callbacks.render();
  };
  update();search.focus();
 }

    if(action==="choose-tools"){
      const owner=this.scope,items=shortcutGroups.tools,
        selected=Array.isArray(state.toolIds) ? state.toolIds : items.map(item=>item.id);
      const dialog=this.platform.grid.dialog(bilingual("Choose everyday tools","انتخاب ابزارهای روزمره"),
        `<form class="tools-picker-form"><div class="tools-picker-options">${items.map(item=>`<label class="tools-picker-tile"><input type="checkbox" name="tools" value="${esc(item.id)}" ${selected.includes(item.id) ? "checked" : ""}><i>${toolMark(item)}</i><span>${esc(item.fa ? bilingual(item.name,item.fa) : t(item.name))}</span></label>`).join("")}</div><button type="submit" class="platform-button platform-action">${t("Save")}</button></form>`);
      dialog.classList.add("widget-manager-dialog","tools-picker-dialog");
      dialog.addEventListener("close",()=>dialog.classList.remove("widget-manager-dialog","tools-picker-dialog"),{once:true});
      dialog.querySelector(".tools-picker-form").onsubmit=event=>{
        event.preventDefault();if(owner!==this.scope){dialog.close();return;}
        this.patch(id,{toolIds:[...dialog.querySelectorAll('input[name="tools"]:checked')].map(input=>input.value)});
        dialog.close();callbacks.render();
      };
    }
    if (action === "configure-shortcuts") {
      if(button.dataset.shortcutGroup==="tools")return true;
      const group = shortcutGroups[button.dataset.shortcutGroup];
      if (!group) return true;
      const scope = this.scope;
      const current = this.state("shortcuts");
      const dialog = this.platform.grid.dialog(bilingual("Shortcut destinations", "آدرس میان‌برها"),
        `<form class="workspace-settings" data-shortcut-settings>${group.map((item,index) => `<label>${esc(item.fa ? bilingual(item.name,item.fa) : t(item.name))}<input name="destination-${index}" type="url" maxlength="2000" dir="ltr" placeholder="https://" value="${esc(current[item.id || item.name] || item.url || "")}"></label>`).join("")}<p class="bookmark-error" role="alert"></p><button class="platform-button platform-action">${t("Save")}</button></form>`);
      dialog.querySelector("[data-shortcut-settings]").onsubmit = event => {
        event.preventDefault();
        if (scope !== this.scope) { dialog.close(); return; }
        const values = { ...current };
        for (const [index,item] of group.entries()) {
          const value = event.currentTarget.elements["destination-" + index].value.trim();
          if (value && !bookmarkUrl(value)) { dialog.querySelector('[role="alert"]').textContent = bilingual("Use an http or https address.","آدرس با http یا https وارد کن."); return; }
          values[item.id || item.name] = value || item.url || "";
        }
        write(this.key("shortcuts"), values); dialog.close(); callbacks.render();
      };
    }
    if (action === "swap-languages") {
      const box = button.closest("[data-translator]");
      const source = box.querySelector('[name="source"]'), target = box.querySelector('[name="target"]');
      [source.value,target.value] = [target.value,source.value];
      box.dispatchEvent(new Event("input", { bubbles: true }));
    }
    if (action === "expand-translator") {
      const dialog = this.platform.grid.dialog(t("Translator"), `<div data-desk-id="${esc(id)}">${translatorMarkup(state.translator)}</div>`);
      dialog.onclick = event => this.handle(event);
      this.bindTranslator(dialog);
      dialog.querySelector('[data-desk-action="expand-translator"]')?.remove();
    }
    if (action === "copy-source") void this.copy(button);
    if (action === "panel-tab" || action === "notes-privacy") {
      this.patch(id, { panel: { ...state.panel, ...(action === "panel-tab" ? { tab: button.dataset.panelTab } : { private: !state.panel?.private }) } });
      callbacks.render();
      if (action === "panel-tab" && event.detail === 0) document.querySelector(`[data-instance="${id}"] [data-panel-tab="${button.dataset.panelTab}"]`)?.focus();
    }
    if (action === "open-task") {
      const record = this.current.records.find(row => row.id === button.dataset.id);
      if (record) callbacks.openTask(record, button.dataset.date, button.dataset.taskId);
    }
    if (action === "save-note") void this.saveNote(button,id,state);
    return true;
  }
  async saveNote(button,id,state) {
    const text = state.panel?.noteDraft?.trim();
    if (!text) return;
    const scope = this.scope;
    button.disabled = true;
    try {
      await this.platform.callbacks.saveNote(text);
      if (scope === this.scope) { this.patch(id, { panel: { ...state.panel, noteDraft: "" } }); this.platform.callbacks.render(); }
    } catch (reason) { this.platform.callbacks.error(reason); button.disabled = false; }
  }
  async copy(button) {
    const box = button.closest("[data-translator]");
    try {
      await navigator.clipboard.writeText(box.querySelector('[name="text"]').value);
      box.querySelector("[data-copy-status]").textContent = bilingual("Copied","کپی شد");
    } catch { box.querySelector("[data-copy-status]").textContent = bilingual("Copy unavailable","کپی در دسترس نیست"); }
  }
}
