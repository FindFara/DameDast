import { closeIcon } from "./ui-icons.js";
import { t, getLanguage } from "./i18n.js";
import { escapeHtml as esc } from "./finance.js";

export const normalizeOptionText = value => String(value).replace(/[۰-۹]/g,c=>String("۰۱۲۳۴۵۶۷۸۹".indexOf(c))).replace(/[٠-٩]/g,c=>String("٠١٢٣٤٥٦٧٨٩".indexOf(c))).replace(/ي/g,"ی").replace(/ك/g,"ک").toLocaleLowerCase().trim();
export function filterOptions(options, query) {
  const term=normalizeOptionText(query);
  return options.filter(option=>!option.hidden && normalizeOptionText(option.text).includes(term));
}
export function installSelectSheet() {
  const triggers=new WeakMap();
  let active=null, returnButton=null;
  const dialog=document.createElement("div");
  dialog.hidden=true;
  dialog.id="selection-sheet";
  dialog.className="selection-sheet";
  dialog.setAttribute("aria-labelledby","selection-sheet-title");
  dialog.setAttribute("role","region");
  dialog.innerHTML=`<header><h2 id="selection-sheet-title"></h2><button type="button" class="icon-button" data-selection-close aria-label="${t("Close")}">${closeIcon}</button></header><label class="selection-search"><span class="sr-only">${t("Search options")}</span><input type="search" autocomplete="off" placeholder="${t("Search options")}" aria-label="${t("Search options")}"></label><p class="selection-error" role="alert" hidden></p><div class="selection-options" role="listbox"></div><div class="selection-create-category" hidden><label><span class="sr-only">${t("Category name")}</span><input type="text" data-category-name maxlength="50" autocomplete="off" placeholder="${t("Category name")}" aria-label="${t("Category name")}"></label><button type="button" class="text-button" data-create-category>${t("Add category")}</button></div>`;
  document.body.append(dialog);
  const search=dialog.querySelector("input"), list=dialog.querySelector("[role=listbox]");
  const creator=dialog.querySelector(".selection-create-category");
  const categoryName=creator.querySelector("input");
  const createButton=creator.querySelector("button");
  let creatingCategory=false;
  async function createCategory() {
    if (!active || creator.hidden || creatingCategory) return;
    const select=active, name=categoryName.value.trim();
    const notice=dialog.querySelector(".selection-error");
    if (!name) {
      categoryName.focus();
      return;
    }
    creatingCategory=true;
    createButton.disabled=true;
    notice.hidden=true;
    try {
      const value=await new Promise((resolve,reject)=>select.dispatchEvent(new CustomEvent("damedast:create-category", {
        bubbles:true, detail:{name,select,resolve,reject}
      })));
      if (select.isConnected) {
        select.value=value;
        select.dispatchEvent(new Event("input",{bubbles:true}));
        select.dispatchEvent(new Event("change",{bubbles:true}));
        update(select);
      }
      if (active===select) close();
    } catch (error) {
      if (active===select) {
        notice.textContent=t(error.message || "Could not complete the request.");
        notice.hidden=false;
      }
    } finally {
      creatingCategory=false;
      createButton.disabled=false;
    }
  }
  createButton.addEventListener("click",createCategory);
  categoryName.addEventListener("keydown",event=>{
    if(event.key==="Enter"){event.preventDefault();event.stopPropagation();void createCategory();}
  });
  const labelFor=select=>select.getAttribute("aria-label") || (select.labels?.[0] ? [...select.labels[0].childNodes].filter(n=>n.nodeType===Node.TEXT_NODE).map(n=>n.textContent).join("").trim() : "") || select.closest("fieldset")?.querySelector("legend")?.textContent || t("Choose an option");
  function close(restore=true) {
    dialog.hidden=true;
    returnButton?.parentElement.classList.remove("select-options-open");
    returnButton?.setAttribute("aria-expanded","false");
    const button=returnButton;
    active=null;returnButton=null;
    if(restore&&button?.isConnected)button.focus({preventScroll:true});
  }
  function renderOptions() {
    if(!active)return;
    const options=filterOptions([...active.options].map((option,index)=>({index,value:option.value,text:option.textContent || "—",hidden:option.hidden,disabled:option.disabled || option.parentElement?.disabled,selected:option.selected})),search.value);
    list.innerHTML=options.map(option=>`<button type="button" role="option" aria-selected="${option.selected}" data-option-index="${option.index}" ${option.disabled?'disabled':''}><span>${esc(option.text)}</span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12 4 4L19 6"/></svg></button>`).join("") || `<p class="selection-empty">${t("No matching options")}</p>`;
  }
  function positionOptions() {
    if (!returnButton || dialog.hidden) return;
    const anchor = returnButton.getBoundingClientRect();
    const parent = returnButton.parentElement.getBoundingClientRect();
    const width = Math.min(Math.max(anchor.width, 240), innerWidth - 24);
    const left = getLanguage() === "fa" ? anchor.right - width : anchor.left;
    dialog.style.width = `${width}px`;
    dialog.style.left = `${Math.max(12, Math.min(innerWidth - width - 12, left)) - parent.left}px`;
    dialog.style.top = `${anchor.bottom - parent.top + 4}px`;
  }
  function open(select,error="") {
    if(select.disabled)return;
    returnButton?.parentElement.classList.remove("select-options-open");
    active=select;returnButton=triggers.get(select);
    returnButton.parentElement.classList.add("select-options-open");
    const compact = false;
    returnButton.after(dialog);
    returnButton.setAttribute("aria-expanded","true");
    dialog.classList.toggle("is-compact", compact);
    dialog.style.removeProperty("left");dialog.style.removeProperty("top");
    dialog.dir=getLanguage()==="fa"?"rtl":"ltr";
    dialog.querySelector("h2").textContent=labelFor(select);
    list.setAttribute("aria-label",labelFor(select));
    const notice=dialog.querySelector(".selection-error");notice.textContent=error;notice.hidden=!error;
    search.value="";
    creator.hidden=!select.matches('select[name="category"],select[data-plan-category]');
    categoryName.value="";
    categoryName.placeholder=t("Category name");
    categoryName.setAttribute("aria-label",t("Category name"));
    createButton.textContent=t("Add category");
    dialog.querySelector(".selection-search").hidden=compact || select.options.length<8;
    search.placeholder=t("Search options");search.setAttribute("aria-label",t("Search options"));
    dialog.querySelector("[data-selection-close]").setAttribute("aria-label",t("Close"));
    renderOptions();
    dialog.hidden=false;
    positionOptions();
    if(!compact && select.options.length>=8)search.focus({preventScroll:true});
    else (list.querySelector('[aria-selected="true"]:not(:disabled)') || list.querySelector("button:not(:disabled)"))?.focus({preventScroll:true});

  }
  function update(select) {
    let button=triggers.get(select);
    if(!button || !button.isConnected) {
      button=select.parentElement.querySelector('[data-select-trigger]');
      if(!button) {
        button=document.createElement("button");button.type="button";button.className="unified-select-trigger";
        button.innerHTML='<span></span><svg viewBox="0 0 16 16" aria-hidden="true"><path d="m4 6 4 4 4-4"/></svg>';
        select.after(button);
      }
      button.setAttribute("aria-haspopup","listbox");
      button.setAttribute("aria-expanded","false");
      triggers.set(select,button);
      button.addEventListener("click",()=>active===select&&!dialog.hidden?close():open(select));
      select.classList.add("unified-native-select");select.tabIndex=-1;select.setAttribute("aria-hidden","true");
      select.addEventListener("invalid",event=>{event.preventDefault();open(select,select.validationMessage || t("Choose an option"));});
    }
    const text=select.selectedOptions[0]?.textContent || t("Choose an option");
    if(!button.hasAttribute('data-select-trigger') && button.firstElementChild.textContent!==text)button.firstElementChild.textContent=text;
    const label=labelFor(select)+": "+text;
    if(button.getAttribute("aria-label")!==label)button.setAttribute("aria-label",label);
    if(button.disabled!==select.disabled)button.disabled=select.disabled;
    button.hidden=select.hidden;
    if(select.required)button.setAttribute("aria-required","true");else button.removeAttribute("aria-required");
  }
  function refresh() {
    if(active&&(!active.isConnected || active.closest("dialog") && !active.closest("dialog").open))close(false);
    for(const select of document.querySelectorAll("select:not([multiple]):not([data-native-select])")) {
      if(!select.closest(".excalidraw"))update(select);
    }
  }
  dialog.addEventListener("click",event=>{
    if(event.target === dialog && dialog.classList.contains("is-compact")) {
      const bounds = dialog.getBoundingClientRect();
      if(event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) {close();return;}
    }
    if(event.target.closest("[data-selection-close]")){close();return;}
    const option=event.target.closest("[data-option-index]");
    if(!option||!active)return;
    const select=active,trigger=returnButton,index=Number(option.dataset.optionIndex);
    close(false);select.selectedIndex=index;
    select.dispatchEvent(new Event("input",{bubbles:true}));
    select.dispatchEvent(new Event("change",{bubbles:true}));
    if(select.isConnected)update(select);
    if(trigger?.isConnected)trigger.focus({preventScroll:true});
  });
  dialog.addEventListener("cancel",event=>{event.preventDefault();close();});
  dialog.addEventListener("keydown",event=>{
    if(!["ArrowDown","ArrowUp","Home","End"].includes(event.key))return;
    if(creator.contains(event.target))return;
    if(event.target===search && !["ArrowDown","ArrowUp"].includes(event.key))return;
    const options=[...list.querySelectorAll("button:not(:disabled)")];if(!options.length)return;
    event.preventDefault();const index=options.indexOf(document.activeElement);
    const next=event.key==="Home"?0:event.key==="End"?options.length-1:index<0?(event.key==="ArrowDown"?0:options.length-1):(index+(event.key==="ArrowDown"?1:-1)+options.length)%options.length;
    options[next].focus();
  });
  document.addEventListener("pointerdown",event=>{
    if(active && !dialog.contains(event.target) && !returnButton?.contains(event.target))close(false);
  });
  document.addEventListener("keydown",event=>{
    if(active && event.key==="Escape"){event.preventDefault();event.stopPropagation();close();}
  },true);
  window.addEventListener("resize",positionOptions);
  search.addEventListener("input",renderOptions);
  document.addEventListener("change",event=>{if(event.target.matches("select")&&triggers.has(event.target))update(event.target);});
  document.addEventListener("click",event=>{if(event.target.matches("select")&&triggers.has(event.target)){event.preventDefault();open(event.target);}},true);
  document.addEventListener("focusin",event=>{if(event.target.matches("select")&&triggers.has(event.target))triggers.get(event.target).focus();});
  const observer=new MutationObserver(refresh);
  observer.observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:["disabled","selected","hidden"]});
  refresh();
}
if(typeof document!=="undefined")installSelectSheet();
