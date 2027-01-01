import { usesCompanionGrid } from "./companion-presets.js";
import { workspaceIcon } from "./workspace-icons.js";
import { programmingWidgetKeys } from "../damedast/programming-catalog.js";
import { widgetCategories, widgetLibraryGroup, countWidgetCategories, matchesWidgetLibrary, nextWidgetCategory } from "./widget-catalog.js";
import { calendarWidgetTypes, calendarCatalogKey, calendarModel, calendarSystem, calendarKey } from "../damedast/day-calendar.js";
import { workspaceClockGroup, clockCatalogKey, workspaceClockMarkup } from "../damedast/clocks.js";
import { bookmarkChoices, bookmarkMark } from "../damedast/shortcuts.js";
import { chartTypes, chartThumb, chartLabel, hasChart } from "../dastpor/charts.js";
import { escapeHtml as esc } from "../../finance.js";
import { t, localizedNumber } from "../../i18n.js";
import { columns, maxRows, maximumWidgets, columnsForViewport, setColumns, fitLayout, firstPosition, suggestedSizes, moveWithReflow } from "./layout.js";
import { bilingual, platformText } from "./text.js";
import { layoutRect, layoutScale } from "./ui-scale.js";

export class WorkspaceGrid {
 constructor({save,reset,render,icon,error,bookmarks,scope=()=>""}) {Object.assign(this,{save,reset,render,icon:workspaceIcon,error,bookmarks,scope});}
 measure(root,layout=this.viewLayout) {
  const style=getComputedStyle(root),gap=Math.min(parseFloat(style.getPropertyValue("--workspace-grid-gap")) || 8,Math.max(2,innerWidth*.005));
  const width=root.clientWidth-parseFloat(style.paddingLeft || 0)-parseFloat(style.paddingRight || 0),
    height=root.clientHeight-parseFloat(style.paddingTop || 0)-parseFloat(style.paddingBottom || 0);
  const {product,workspaceProduct}=document.body.dataset;
  const scaled = layoutScale(root) !== 1, isDesk=(workspaceProduct || product)==="damedast";
  const wasDesktop=!!this.desktopColumns;
  this.desktopColumns = isDesk ? parseInt(style.getPropertyValue("--damedast-desktop-columns"),10) || 0 : 0;
  const comfortable = !scaled && product === "damedast" && innerWidth >= 1100 && innerWidth < 1600 && innerHeight <= 1000;
  document.body.dataset.workspaceDensity = comfortable ? "comfortable" : "adaptive";
  if(this.desktopColumns)return setColumns(this.desktopColumns) || !wasDesktop;
  const occupied = scaled ? (layout?.widgets || []).reduce((right,item)=>item.positionX < 0 ? right : Math.max(right,item.positionX + item.width),0) : 0;
  return setColumns(usesCompanionGrid(layout) ? 15 : Math.max(occupied,columnsForViewport(width,height,gap,comfortable ? 84 : 0))) || wasDesktop;
 }
 markup(layout,definitions,contents,controls="") {
  this.contents=contents;
  if(!layout) return '<section class="workspace-skeleton" aria-busy="true"><i></i><i></i><i></i></section>';
  layout={...layout,widgets:fitLayout(layout.widgets,definitions)};this.viewLayout=layout;
  const editing=!!this.editing,unplaced=layout.widgets.filter(item=>item.positionX<0);
  return `<section class="product-workspace${this.desktopColumns ? " has-desktop-columns" : usesCompanionGrid(layout) ? " is-companion-board" : ""}">${!editing && unplaced.length ? `<button type="button" class="platform-button workspace-overflow" data-grid="unplaced">${bilingual("Unplaced items","آیتم‌های خارج از چیدمان")} (${localizedNumber(unplaced.length)})</button>` : ""}${!editing && controls ? `<div class="workspace-view-controls">${controls}</div>` : ""}
   <div class="product-grid ${editing ? "is-editing" : ""}" style="--workspace-columns:${columns}">${layout.widgets.filter(item=>item.positionX>=0 && item.positionY>=0).map(item=>{
    const definition=definitions.find(type=>type.key===item.widgetKey);if(!definition) return "";
    const title=esc(item.configuration?.title || platformText(definition.displayName));
    const clock=workspaceClockGroup.includes(item.widgetKey);
    const chronometer=["damedast.stopwatch","damedast.timer"].includes(item.widgetKey);
    const dayCalendar=calendarWidgetTypes.includes(item.widgetKey) && calendarModel(item.widgetKey)==="day";
    const frameless=clock || dayCalendar || chronometer || [...programmingWidgetKeys,"damedast.google-search","damedast.network","damedast.prices","damedast.bookmark","damedast.calendar","damedast.gregorian-calendar","damedast.analog-clock","damedast.digital-clock","damedast.tall-clock","damedast.flip-clock","damedast.quick-links","damedast.bookmarks","sarosamoon.tasks","sarosamoon.notes"].includes(item.widgetKey);
    return `<article class="platform-card product-widget ${frameless ? "is-frameless" : ""}${clock ? " is-clock" : ""}${dayCalendar ? " is-day-calendar" : ""}${chronometer ? " is-chronometer" : ""}" aria-label="${title}" tabindex="0" ${editing ? 'aria-describedby="workspace-edit-instructions"' : ""} data-instance="${item.id}" data-widget-type="${esc(item.widgetKey)}" style="--widget-x:${item.positionX};--widget-y:${item.positionY};--widget-width:${item.width};--widget-compact-width:${Math.min(6,item.width)};--widget-height:${item.height};grid-column:${item.positionX+1}/span ${item.width};grid-row:${item.positionY+1}/span ${item.height}">
     ${frameless ? "" : `<header>${this.icon(definition.icon)}<h2>${title}</h2></header>`}
     <div class="product-widget-content" ${editing ? "inert" : ""}>${contents(item.widgetKey,item)}</div>
     ${editing ? `<button type="button" class="widget-delete" data-grid="remove" aria-label="${esc(bilingual("Remove ","حذف "))+title}">${this.icon("close")}</button>` : ""}</article>`;
   }).join("")}</div>
   ${editing ? `<nav class="workspace-editbar" aria-label="${bilingual("Make it yours!","یه جوری بچینش!")}">
    <span class="workspace-edit-label"><i></i>${bilingual("Make it yours!","یه جوری بچینش!")}</span>
    <button class="platform-button platform-action" data-grid="add">${this.icon("plus")}${bilingual("Add widget","افزودن ویجت")}</button>
    <button class="platform-button" data-grid="reset">${this.icon("workbench")}${bilingual("Default layout","چیدمان پیش‌فرض")}</button>
    ${unplaced.length ? `<button class="platform-button" data-grid="unplaced">${bilingual("Unplaced items","آیتم‌های خارج از چیدمان")} (${localizedNumber(unplaced.length)})</button>` : ""}
    <button class="platform-button" data-grid="edit">${this.icon("check")} ${bilingual("Done","پایان")}</button>
    <span class="sr-only" id="workspace-edit-instructions">${bilingual("Drag any part of a card or use arrow keys to move. Delete removes it.","هر قسمت کارت را بکش یا با کلیدهای جهت جابه‌جا کن. کلید Delete کارت را حذف می‌کند.")}</span>
   </nav>` : ""}</section>`;
 }
 attach(root,layout,definitions) {
  if(!layout)return;
  const savedLayout=layout;
  layout=this.viewLayout || layout;
  this.boardObserver?.disconnect();
  if(this.onViewportResize)window.removeEventListener("resize",this.onViewportResize);
  const surface=root.querySelector(".product-workspace");
  this.onViewportResize=()=>{
    if(!surface.isConnected)return;
    if(this.measure(root,savedLayout)){
     cancelAnimationFrame(this.resizeFrame);
     this.resizeFrame=requestAnimationFrame(()=>{if(surface.isConnected)this.render();});
    }
  };
  window.addEventListener("resize",this.onViewportResize,{passive:true});
  if(typeof ResizeObserver==="function"){
   this.boardObserver=new ResizeObserver(this.onViewportResize);
   this.boardObserver.observe(root);
  }
  root.querySelector(".product-workspace").onclick=event=>{
   const button=event.target.closest("[data-grid]");if(!button || this.dragging) return;
   event.preventDefault();event.stopPropagation();
   const action=button.dataset.grid;
   if(action==="edit"){this.editing=!this.editing;this.render();}
   if(action==="add")this.addDialog(savedLayout,definitions);
   if(action==="reset")this.resetDialog();
   if(action==="unplaced")this.unplacedDialog(layout,definitions);
   if(action==="remove")void this.remove(layout,button.closest("[data-instance]")?.dataset.instance);
  };
  if(this.editing) root.querySelectorAll("[data-instance]").forEach(card=>{
   card.onpointerdown=event=>{if(!event.target.closest('button,summary,details'))this.pointer(event,layout,definitions);};
   card.onkeydown=event=>this.keyboard(event,layout,definitions);
  });
  if(this.editing && !this.wasEditing)root.querySelector('[data-grid="edit"]')?.focus({preventScroll:true});
  if(!this.editing && this.wasEditing)[...document.querySelectorAll('[data-platform="edit-layout"]')].find(node=>node.getClientRects().length)?.focus({preventScroll:true});
  this.wasEditing=!!this.editing;
 }
 dialog(title,body) {
  const dialog=document.querySelector("#platform-dialog");dialog.onclick=null;
  dialog.innerHTML=`<header><h2>${title}</h2><form method="dialog"><button class="platform-icon" aria-label="${t("Close")}">${this.icon("close")}</button></form></header>${body}`;
  if(!dialog.open)dialog.showModal();return dialog;
 }
 addDialog(layout,definitions) {
  let projectionColumns=columns,projected=fitLayout(layout.widgets,definitions,projectionColumns);
  const owner=this.scope(),available=definitions.filter(type=>clockCatalogKey(type.key)===type.key && calendarCatalogKey(type.key)===type.key && !["damedast.quick-links","damedast.bookmarks","damedast.gregorian-calendar","damedast.translator"].includes(type.key) && (!["damedast.stopwatch","damedast.timer"].includes(type.key) || !layout.widgets.some(item=>item.widgetKey===type.key)));
  const categoryCounts=countWidgetCategories(available);
  const categoryTabs=`<div class="widget-category-tabs" role="tablist" aria-label="${bilingual("Widget category","دستهٔ ویجت")}">${widgetCategories.map(category=>`<button type="button" id="widget-tab-${category.key}" role="tab" data-widget-category-tab="${category.key}" aria-selected="${category.key==="all"}" tabindex="${category.key==="all" ? "0" : "-1"}" aria-controls="widget-library-panel" ${category.key!=="all" && !categoryCounts[category.key] ? "disabled" : ""}><span>${bilingual(category.english,category.persian)}</span><bdi class="widget-category-count">${localizedNumber(categoryCounts[category.key])}</bdi></button>`).join("")}</div>`;
  const dialog=this.dialog(bilingual("Manage and add widgets","مدیریت و افزودن ویجت‌ها"),`<div class="widget-manager">
   <aside class="widget-manager-catalog"><label class="widget-library-search">${this.icon("search")}<input type="search" data-widget-search placeholder="${bilingual("Find a widget","دنبال کدام ویجت می‌گردی؟")}" aria-label="${t("Search")}"></label>${categoryTabs}
   <div class="widget-library" role="tabpanel" id="widget-library-panel" aria-labelledby="widget-tab-all">${available.map(type=>`<button type="button" class="widget-choice" data-widget-key="${esc(type.key)}" data-widget-group="${widgetLibraryGroup(type.key)}" aria-pressed="false">${this.icon(type.icon)}<strong>${esc(workspaceClockGroup.includes(type.key) ? bilingual("Clock","ساعت") : platformText(type.displayName))}</strong><small>${localizedNumber(type.defaultSize.width)} × ${localizedNumber(type.defaultSize.height)}</small></button>`).join("")}</div><p data-no-widgets hidden>${bilingual("No matching widgets","ویجتی پیدا نشد.")}</p></aside><section class="widget-manager-detail"></section></div>`);
  dialog.classList.add("widget-picker","widget-manager-dialog");
  const drafts=new Map();let selected,category="all";
  const remember=()=>{const form=dialog.querySelector(".widget-create-form");if(selected && form)drafts.get(selected.key).values=Object.fromEntries(new FormData(form));};
  const choose=definition=>{
   if(!definition)return;
   remember();selected=definition;
   const sizes=suggestedSizes(definition);
   if(!drafts.has(definition.key))drafts.set(definition.key,{id:crypto.randomUUID(),size:sizes[0],chartType:"bar",values:{url:""}});
   const clock=workspaceClockGroup.includes(definition.key),displayName=clock ? bilingual("Clock","ساعت") : platformText(definition.displayName);
   const draft=drafts.get(definition.key),panel=dialog.querySelector(".widget-manager-detail"),saved=this.bookmarks?.() || [],choices=bookmarkChoices(saved);
   dialog.querySelectorAll("[data-widget-key]").forEach(button=>button.setAttribute("aria-pressed",String(button.dataset.widgetKey===(calendarCatalogKey(clockCatalogKey(definition.key))))));
   panel.innerHTML=`<header class="widget-choice-heading">${this.icon(definition.icon)}<div><h3>${esc(displayName)}</h3>${clock ? "" : `<p>${esc(platformText(definition.description))}</p>`}</div></header>
    ${calendarWidgetTypes.includes(definition.key) ? `<fieldset class="widget-calendar-options"><legend>${bilingual("Calendar style","مدل تقویم")}</legend><button type="button" data-calendar-model="month" aria-pressed="${calendarModel(definition.key)==="month"}">${bilingual("Monthly","ماهانه")}</button><button type="button" data-calendar-model="day" aria-pressed="${calendarModel(definition.key)==="day"}">${bilingual("Day card","روزشمار")}</button></fieldset><fieldset class="widget-calendar-options"><legend>${bilingual("Calendar type","نوع تقویم")}</legend><button type="button" data-calendar-choice="persian" aria-pressed="${calendarSystem(definition.key)==="persian"}">${bilingual("Persian","شمسی")}</button><button type="button" data-calendar-choice="gregory" aria-pressed="${calendarSystem(definition.key)==="gregory"}">${bilingual("Gregorian","میلادی")}</button></fieldset>` : ""}
    ${workspaceClockGroup.includes(definition.key) ? `<fieldset class="widget-clock-options"><legend>${bilingual("Clock style","مدل ساعت")}</legend><div>${workspaceClockGroup.map(key=>definitions.find(type=>type.key===key)).filter(Boolean).map(type=>`<button type="button" data-clock-choice="${esc(type.key)}" aria-label="${esc(platformText(type.description))}" aria-pressed="${type.key===definition.key}"><span class="clock-choice-thumb" inert aria-hidden="true">${workspaceClockMarkup(type.key.slice("damedast.".length))}</span></button>`).join("")}</div></fieldset>` : ""}
    ${hasChart(definition.key) ? `<fieldset class="widget-chart-options"><legend>${bilingual("Choose chart","انتخاب نمودار")}</legend><div>${chartTypes.map(type=>`<button type="button" data-chart-choice="${type}" aria-pressed="${draft.chartType===type}">${chartThumb(type)}<span>${chartLabel(type)}</span></button>`).join("")}</div></fieldset>` : ""}
    ${sizes.length>1 ? `<fieldset class="widget-size-options"><legend>${bilingual("Choose widget size","انتخاب اندازهٔ ویجت")}</legend><div>${sizes.map(size=>`<button type="button" data-widget-size="${size.width}x${size.height}" aria-pressed="${size.width===draft.size.width && size.height===draft.size.height}"><bdi dir="ltr">${localizedNumber(size.width)} × ${localizedNumber(size.height)}</bdi></button>`).join("")}</div></fieldset>` : ""}
    <div class="widget-preview" inert aria-hidden="true"><span class="widget-preview-caption"></span><div class="widget-preview-stage"></div></div>
    <form class="widget-create-form">
    ${definition.key==="damedast.bookmark" ? `<label>${bilingual("Website address","آدرس سایت")}<input name="url" type="url" maxlength="2000" dir="ltr" required placeholder="https://" value="${esc(draft.values.url || "")}"></label><div class="bookmark-preset-label">${bilingual("Suggested and saved bookmarks","بوکمارک‌های پیشنهادی و ذخیره‌شده")}</div><div class="bookmark-preset-grid">${choices.map((choice,index)=>`<button type="button" class="bookmark-preset" data-bookmark-choice="${index}" aria-pressed="${draft.values.url===choice.url}"><i>${bookmarkMark(choice.url,choice.title)}</i><span>${esc(choice.title)}</span></button>`).join("")}</div>` : ""}
    <p class="widget-create-status" role="status"></p><button type="submit" class="platform-button platform-action">${bilingual("Add to workspace","افزودن به میز کار")}</button></form>`;
   panel.querySelectorAll("[data-calendar-choice]").forEach(button=>button.onclick=()=>{
    choose(definitions.find(type=>type.key===calendarKey(calendarModel(definition.key),button.dataset.calendarChoice)));
   });
   panel.querySelectorAll("[data-calendar-model]").forEach(button=>button.onclick=()=>choose(definitions.find(type=>type.key===calendarKey(button.dataset.calendarModel,calendarSystem(definition.key)))));
   panel.querySelectorAll("[data-clock-choice]").forEach(button=>button.onclick=()=>choose(definitions.find(type=>type.key===button.dataset.clockChoice)));
   const form=panel.querySelector("form");
   const update=()=>{
    remember();let url=null;
    if(definition.key==="damedast.bookmark")try{const parsed=new URL(draft.values.url);if(["http:","https:"].includes(parsed.protocol) && !parsed.username && !parsed.password)url=parsed;}catch{}
    const configuration={};
    if(hasChart(definition.key))configuration.chartType=draft.chartType;
    if(url){configuration.url=url.href;configuration.title=choices.find(choice=>choice.url===url.href)?.title || url.hostname;}
    if(projectionColumns!==columns){projectionColumns=columns;projected=fitLayout(layout.widgets,definitions,projectionColumns);}
    const placement=firstPosition(projected,{...definition,defaultSize:draft.size},draft.id);
    const valid=!!placement && projected.length<maximumWidgets && (definition.key!=="damedast.bookmark" || !!url);
    panel.querySelector(".widget-create-status").textContent=!placement || projected.length>=maximumWidgets ? bilingual("Not enough room for this size.","برای این اندازه فضای کافی وجود ندارد.") : definition.key==="damedast.bookmark" && draft.values.url && !url ? bilingual("Enter an http or https address.","آدرس معتبر با http یا https وارد کن.") : "";
    form.querySelector('[type="submit"]').disabled=!valid;
    panel.querySelectorAll("[data-widget-size]").forEach(button=>button.setAttribute("aria-pressed",String(button.dataset.widgetSize===draft.size.width+"x"+draft.size.height)));
    const item={...(placement || {positionX:0,positionY:0}),id:draft.id,widgetKey:definition.key,...draft.size,configuration};
    const cw=80,ch=80,gx=8,gy=8;
    const width=cw*item.width+gx*(item.width-1),height=ch*item.height+gy*(item.height-1);
    const bounds=layoutRect(panel.querySelector(".widget-preview")),stage=panel.querySelector(".widget-preview-stage");
    const scale=Math.min(1,Math.max(1,bounds.width-32)/width,Math.max(1,bounds.height-44)/height);
    stage.style.width=width+"px";stage.style.height=height+"px";stage.style.setProperty("--widget-preview-scale",scale);
    stage.innerHTML=`<article class="widget-preview-card${workspaceClockGroup.includes(definition.key) ? " is-clock" : ""}${calendarWidgetTypes.includes(definition.key) && calendarModel(definition.key)==="day" ? " is-day-calendar" : ""}${["damedast.stopwatch","damedast.timer"].includes(definition.key) ? " is-chronometer" : ""}" data-widget-type="${esc(definition.key)}"><div class="product-widget-content">${this.contents?.(definition.key,{...item,preview:true}) || ""}</div></article>`;
    panel.querySelector(".widget-preview-caption").textContent=bilingual("Preview · ","پیش‌نمایش · ")+localizedNumber(item.width)+" × "+localizedNumber(item.height);
    this.previewReady?.(stage);return valid ? item : null;
   };
   panel.querySelectorAll("[data-chart-choice]").forEach(button=>button.onclick=()=>{
    draft.chartType=button.dataset.chartChoice;
    panel.querySelectorAll("[data-chart-choice]").forEach(node=>node.setAttribute("aria-pressed",String(node===button)));
    update();
   });
   form.oninput=update;
   panel.querySelectorAll("[data-widget-size]").forEach(button=>button.onclick=()=>{draft.size=sizes.find(size=>button.dataset.widgetSize===size.width+"x"+size.height);update();});
   panel.querySelectorAll("[data-bookmark-choice]").forEach(button=>button.onclick=()=>{
    const choice=choices[Number(button.dataset.bookmarkChoice)];
    form.elements.url.value=choice.url;
    update();
    panel.querySelectorAll("[data-bookmark-choice]").forEach(node=>node.setAttribute("aria-pressed",String(node===button)));
   });
   form.onsubmit=async event=>{
    event.preventDefault();if(this.saving)return;
    if(this.scope()!==owner){dialog.close();return;}
    const item=update();if(!item)return;
    this.saving=true;form.querySelector('[type="submit"]').disabled=true;
    try{if(!await this.commit(dialog,[...projected,item],projected) && dialog.open)update();}finally{this.saving=false;}
   };
   update();
   if(["damedast.calendar","damedast.gregorian-calendar"].includes(definition.key))panel.querySelector("[data-calendar-choice][aria-pressed='true']")?.focus({preventScroll:true});
  };
  dialog.querySelectorAll("[data-widget-key]").forEach(button=>button.onclick=()=>choose(available.find(type=>type.key===button.dataset.widgetKey)));
  const filterLibrary=()=>{
   const query=dialog.querySelector("[data-widget-search]").value,visible=[];
   dialog.querySelectorAll("[data-widget-key]").forEach(button=>{button.hidden=!matchesWidgetLibrary(button.dataset.widgetKey,button.textContent,category,query);if(!button.hidden)visible.push(button);});
   dialog.querySelector("[data-no-widgets]").hidden=!!visible.length;
   if(!visible.some(button=>button.dataset.widgetKey===clockCatalogKey(calendarCatalogKey(selected?.key)))){
    if(visible[0])choose(available.find(type=>type.key===visible[0].dataset.widgetKey));
    else {remember();selected=null;dialog.querySelector(".widget-manager-detail").textContent=bilingual("No matching widgets","ویجتی پیدا نشد.");}
   }
  };
  dialog.querySelector("[data-widget-search]").oninput=filterLibrary;
  const tabs=[...dialog.querySelectorAll("[data-widget-category-tab]")];
  tabs.forEach(tab=>{
   tab.onclick=()=>{category=tab.dataset.widgetCategoryTab;tabs.forEach(button=>{const active=button===tab;button.setAttribute("aria-selected",String(active));button.tabIndex=active?0:-1;});dialog.querySelector(".widget-library").setAttribute("aria-labelledby",tab.id);filterLibrary();};
   tab.onkeydown=event=>{const next=nextWidgetCategory(categoryCounts,tab.dataset.widgetCategoryTab,event.key,document.documentElement.dir==="rtl");if(!next)return;event.preventDefault();const target=tabs.find(button=>button.dataset.widgetCategoryTab===next);target?.click();target?.focus();};
  });
  const resized=()=>{if(selected)choose(selected);};window.addEventListener("resize",resized);
  dialog.addEventListener("close",()=>{dialog.classList.remove("widget-picker","widget-manager-dialog");window.removeEventListener("resize",resized);(document.querySelector('.workspace-editbar [data-grid="add"]') || [...document.querySelectorAll('[data-platform="add-widget"]')].find(node=>node.getClientRects().length))?.focus({preventScroll:true});},{once:true});
  filterLibrary();dialog.querySelector("[data-widget-search]").focus();
 }
 unplacedDialog(layout,definitions) {
  const dialog=this.dialog(bilingual("Unplaced items","آیتم‌های خارج از چیدمان"),`<div class="widget-library">${layout.widgets.filter(item=>item.positionX<0).map(item=>`<button class="platform-button" data-restore-instance="${item.id}">${esc(item.configuration?.title || platformText(definitions.find(type=>type.key===item.widgetKey)?.displayName || item.widgetKey))}</button>`).join("")}</div>`);
  dialog.onclick=event=>{
   const id=event.target.closest("[data-restore-instance]")?.dataset.restoreInstance;if(!id)return;
   const item=layout.widgets.find(item=>item.id===id),definition=definitions.find(type=>type.key===item.widgetKey);
   const next=firstPosition(layout.widgets,{...definition,defaultSize:{width:item.width,height:item.height}},id);
   if(!next){this.overlapError();return;}
   void this.commit(dialog,layout.widgets.map(old=>old.id===id ? {...item,positionX:next.positionX,positionY:next.positionY} : old),layout.widgets);
  };
 }
 resetDialog() {
  const dialog=this.dialog(bilingual("Default layout","چیدمان پیش‌فرض"),`<p>${bilingual("Restore the default widget layout?","چیدمان پیش‌فرض ویجت‌ها بازیابی شود؟")}</p><button class="platform-button platform-action" data-confirm-reset>${bilingual("Restore layout","بازیابی چیدمان")}</button>`);
  dialog.classList.add("workspace-confirm-dialog");
  dialog.addEventListener("close",()=>dialog.classList.remove("workspace-confirm-dialog"),{once:true});
  dialog.querySelector("[data-confirm-reset]").onclick=()=>this.commit(dialog,null);
 }
 async commit(dialog,items,projection){try{if(items===null)await this.reset();else await this.save(items,projection);dialog?.close();return true;}catch(error){this.error(error);return false;}}
 async remove(layout,id){if(!id || this.dragging)return;this.dragging=true;try{await this.commit(null,layout.widgets.filter(item=>item.id!==id),layout.widgets);document.querySelector(".is-editing [data-instance]")?.focus({preventScroll:true});}finally{this.dragging=false;}}
 applyGeometry(card,item){
  for(const [name,value] of Object.entries({x:item.positionX,y:item.positionY,width:item.width,"compact-width":Math.min(6,item.width),height:item.height}))card.style.setProperty("--widget-"+name,value);
  card.style.gridColumn=(item.positionX+1)+"/span "+item.width;card.style.gridRow=(item.positionY+1)+"/span "+item.height;
 }
 async keyboard(event,layout,definitions){
  if(event.target!==event.currentTarget || this.dragging)return;
  const card=event.currentTarget,id=card.dataset.instance;
  if(["Delete","Backspace"].includes(event.key)){event.preventDefault();await this.remove(layout,id);return;}
  if(event.key==="Escape"){event.preventDefault();this.editing=false;this.render();return;}
  if(!["ArrowLeft","ArrowRight","ArrowUp","ArrowDown"].includes(event.key))return;
  event.preventDefault();event.stopPropagation();
  const item=layout.widgets.find(item=>item.id===id),direction=getComputedStyle(card).direction==="rtl" ? -1 : 1;
  const dx=(event.key==="ArrowRight" ? 1 : event.key==="ArrowLeft" ? -1 : 0)*direction,dy=event.key==="ArrowDown" ? 1 : event.key==="ArrowUp" ? -1 : 0;
  const next=moveWithReflow(layout.widgets,id,item.positionX+dx,item.positionY+dy,definitions);
  if(!next){this.overlapError();return;}
  this.dragging=true;try{await this.commit(null,next,layout.widgets);document.querySelector('[data-instance="'+id+'"]')?.focus();}finally{this.dragging=false;}
 }
 pointer(event,layout,definitions){
  if(!event.isPrimary || event.button!==0 || this.dragging || !this.editing)return;
  const card=event.currentTarget,grid=card.parentElement,item=layout.widgets.find(item=>item.id===card.dataset.instance),owner=this.scope(),style=getComputedStyle(grid);
  const scale=layoutScale(grid),xStep=(parseFloat(style.gridTemplateColumns)+parseFloat(style.columnGap))*scale,
    yStep=(parseFloat(style.gridTemplateRows)+parseFloat(style.rowGap))*scale,direction=style.direction==="rtl" ? -1 : 1;
  const scroller=grid.closest("#view"),startTop=grid.getBoundingClientRect().top;
  let pointer=event;
  const original=new Map([...grid.querySelectorAll("[data-instance]")].map(node=>[node,node.getAttribute("style")]));
  const viewport={width:innerWidth,height:innerHeight};let next=layout.widgets,moved=false,valid=true;
  this.dragging=true;event.preventDefault();card.setPointerCapture(event.pointerId);
  grid.classList.add("is-transforming");card.classList.add("widget-transforming");
  const restore=()=>{for(const [node,css] of original){node.getAnimations?.().forEach(animation=>animation.cancel());node.setAttribute("style",css);}};
  const cleanup=()=>{
   card.onpointermove=card.onpointerup=card.onpointercancel=card.onlostpointercapture=null;
   document.removeEventListener("keydown",escape);window.removeEventListener("resize",resized);
   scroller?.removeEventListener("scroll",update);
   grid.classList.remove("is-transforming");card.classList.remove("widget-transforming","widget-obstructed");
   if(card.hasPointerCapture(event.pointerId))card.releasePointerCapture(event.pointerId);
  };
  const cancel=()=>{cleanup();restore();this.dragging=false;};
  const escape=key=>{if(key.key==="Escape"){key.preventDefault();key.stopPropagation();cancel();}};
  const resized=()=>{if(innerWidth!==viewport.width || innerHeight!==viewport.height)cancel();};
  document.addEventListener("keydown",escape);window.addEventListener("resize",resized);
  const update=()=>{
   const dx=pointer.clientX-event.clientX,dy=pointer.clientY-event.clientY+startTop-grid.getBoundingClientRect().top;
   if(Math.hypot(dx,dy)<4 && !moved)return;moved=true;
   const x=Math.max(0,Math.min(columns-item.width,item.positionX+Math.round(dx*direction/xStep)));
   const y=Math.max(0,Math.min(maxRows-item.height,item.positionY+Math.round(dy/yStep)));
   const candidate=moveWithReflow(layout.widgets,item.id,x,y,definitions);valid=!!candidate;card.classList.toggle("widget-obstructed",!valid);if(!candidate)return;
   const previous=new Map([...grid.querySelectorAll("[data-instance]")].map(node=>[node,layoutRect(node)])),byId=new Map(candidate.map(item=>[item.id,item]));
   for(const node of previous.keys())node.getAnimations?.().forEach(animation=>animation.cancel());
   for(const node of previous.keys())this.applyGeometry(node,byId.get(node.dataset.instance));
   if(!matchMedia("(prefers-reduced-motion:reduce)").matches)for(const [node,before] of previous){
    if(node===card)continue;const after=layoutRect(node),dx=before.left-after.left,dy=before.top-after.top;
    if(Math.abs(dx)+Math.abs(dy)>1)node.animate?.([{transform:`translate(${dx}px,${dy}px)`},{transform:"translate(0,0)"}],{duration:140,easing:"ease-out"});
   }
   next=candidate;
  };
  scroller?.addEventListener("scroll",update,{passive:true});
  card.onpointermove=move=>{pointer=move;update();};
  card.onpointercancel=cancel;card.onlostpointercapture=cancel;
  card.onpointerup=async()=>{
   cleanup();if(!moved || this.scope()!==owner){restore();this.dragging=false;return;}
   if(!valid){restore();this.dragging=false;this.overlapError();return;}
   try{
    if(next.some((item,index)=>item.positionX!==layout.widgets[index].positionX || item.positionY!==layout.widgets[index].positionY))
     if(!await this.commit(null,next,layout.widgets))restore();
    document.querySelector('[data-instance="'+item.id+'"]')?.focus({preventScroll:true});
   }finally{this.dragging=false;}
  };
 }
 overlapError(){this.error(new Error(bilingual("Not enough room for this arrangement.","برای این چیدمان فضای کافی وجود ندارد.")));}
}
