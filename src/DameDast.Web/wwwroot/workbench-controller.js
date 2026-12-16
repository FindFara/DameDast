import { showFeedback } from "./feedback.js";
import { closeIcon } from "./ui-icons.js";
import { workbenchRecord, changeWorkbenchAppearance, defaultWorkbench, standardWorkbench, standardSize, arrangeDeviceWorkbenchWidget, removeWorkbenchWidget, addWorkbenchWidget, validateWorkbench, deviceWorkbench, MAX_DESK_ROWS } from "./workbench.js";
import { addWidgetFields, widgetSettings } from "./workbench-ui.js";
import { t } from "./i18n.js";
import { preferences, savePreferences } from "./preferences.js";
import { prepareDeskImage, MAX_DESK_IMAGES } from "./desk-tools.js";
import { toolOptionFields, optionsFromForm } from "./desk-tool-ui.js";

export class WorkbenchController {
  constructor(callbacks) {
    this.callbacks = callbacks; this.editing = false; this.gesture = null; this.saving = false; this.suppressClickUntil = 0;
    document.addEventListener("pointerdown", event => this.startPointer(event));
    document.addEventListener("pointermove", event => this.movePointer(event));
    document.addEventListener("pointerup", event => void this.finishPointer(event));
    document.addEventListener("pointercancel", () => this.cancelPointer());
    document.addEventListener("touchmove", event => { if(this.gesture?.active)event.preventDefault(); }, {passive:false});
    document.addEventListener("contextmenu", event => { if(this.gesture?.card.contains(event.target))event.preventDefault(); });
    document.addEventListener("dragstart", event => { if(event.target.closest?.(".desk-card"))event.preventDefault(); });
    document.addEventListener("click", event => { if(Date.now()<this.suppressClickUntil && event.target.closest?.(".desk-card")){event.preventDefault();event.stopImmediatePropagation();} },true);
    window.addEventListener("blur", () => this.cancelPointer());
    document.addEventListener("keydown", event => void this.keyDown(event));
    document.addEventListener("click", event => void this.click(event).catch(callbacks.error));
  }
  get isInteracting() { return !!this.gesture || this.saving; }
  attach() {
    this.root = document.querySelector(".workbench-page"); this.board = this.root?.querySelector("#desk-board");
    this.editing = preferences().workbenchEditing;
  }
  current() {
    const context = this.callbacks.context(), record = workbenchRecord(context.records);
    return { context, record, space: context.space, layout: standardWorkbench(record?.data || defaultWorkbench()) };
  }
  async save(layout, base) {
    if (this.callbacks.context().space !== base.space)
      throw Error("This record changed. Reopen the form.");
    validateWorkbench(layout); this.saving = true;
    try { await this.callbacks.save(layout, base); }
    finally { this.saving = false; this.callbacks.refresh(); }
  }
  startPointer(event) {
    const card=event.target.closest?.(".desk-card"), edge=event.target.closest?.("[data-desk-resize]"), handle=event.target.closest?.("[data-desk-drag]");
    if(!this.editing || !card || !this.board?.contains(card) || event.button!==0 || this.isInteracting)return;
    if(!edge && !handle && event.target.closest("input,textarea,select,[contenteditable=true],[data-desk-action]"))return;
    const touch=event.pointerType==='touch';
    const base=this.current(),widget=base.layout.widgets.find(w=>w.id===card.dataset.deskId), device=this.board.dataset.device, view=deviceWorkbench(base.layout,device), shown=view.widgets.find(w=>w.id===widget.id);
    const css=getComputedStyle(this.board),gap=parseFloat(css.columnGap), row=parseFloat(css.gridTemplateRows);
    this.gesture={base,device,id:widget.id,widget,shown,card,handle:edge||handle||card,pointerId:event.pointerId,startX:event.clientX,startY:event.clientY,x:event.clientX,y:event.clientY,scrollY:window.scrollY,edge:edge?.dataset.deskResize,columns:view.columns,viewRows:view.rows,gap,cellX:(this.board.clientWidth+gap)/view.columns,cellY:row+gap,active:false,moved:false,touch};
    if(touch&&!edge&&!handle){this.gesture.timer=setTimeout(()=>this.activatePointer(),450);}
    else if(edge||handle){event.preventDefault();this.activatePointer();}
  }
  activatePointer() {
    const g=this.gesture;if(!g||!g.card.isConnected)return;
    g.active=true;g.handle.setPointerCapture(g.pointerId);g.card.classList.add(g.edge?'desk-resizing':'desk-moving','desk-selected');document.body.classList.add('desk-interacting');
    this.board.style.setProperty('--desk-rows',g.viewRows+8);
    this.suppressClickUntil=Date.now()+700;
    if(!g.edge)this.autoScroll();
  }
  autoScroll() {
    const g=this.gesture;if(!g?.active||g.edge)return;
    const margin=60,delta=g.y<margin?-Math.ceil((margin-g.y)/5):g.y>innerHeight-margin?Math.ceil((g.y-innerHeight+margin)/5):0;
    if(delta){window.scrollBy(0,delta);this.updateMove(g);}
    g.frame=requestAnimationFrame(()=>this.autoScroll());
  }
  movePointer(event) {
    const g=this.gesture;if(!g||g.pointerId!==event.pointerId)return;
    if(!g.card.isConnected){this.cancelPointer();return;}
    g.x=event.clientX;g.y=event.clientY;
    if(!g.active){if(Math.hypot(g.x-g.startX,g.y-g.startY)<=8)return;if(g.touch){this.releasePointer();return;}this.activatePointer();}
    event.preventDefault();
    if(Math.hypot(g.x-g.startX,g.y-g.startY)>5)g.moved=true;
    if(g.edge){
      const dx=Math.round((g.x-g.startX)/g.cellX)*(g.edge==='left'?-1:1),dy=Math.round((g.y-g.startY+window.scrollY-g.scrollY)/g.cellY);
      let width=g.edge==='bottom'||dx===0?g.shown.width:Math.max(g.widget.type==='shortcut'?2:1,Math.min(g.columns,g.shown.width+dx));
      let height=['bottom','corner'].includes(g.edge)?Math.max(g.widget.type==='shortcut'?2:1,Math.min(12,g.shown.height+dy)):g.shown.height;
      if(g.widget.type==='shortcut'){const change=g.edge==='bottom'?dy:g.edge==='corner'?(Math.abs(dx)>Math.abs(dy)?dx:dy):dx;width=Math.max(2,Math.min(g.columns,12,g.shown.width+change));height=width;}
      if(width===g.shown.width&&height===g.shown.height){g.next=null;g.invalid=false;g.card.classList.remove('desk-invalid');this.preview(g.base.layout);return;}
      try{g.next=arrangeDeviceWorkbenchWidget(g.base.layout,g.device,g.id,{width,height,x:g.edge==='left'?g.shown.x+g.shown.width-width:g.shown.x,y:g.shown.y});g.invalid=false;g.card.classList.remove('desk-invalid');this.preview(g.next);}
      catch{g.next=null;g.invalid=true;g.card.classList.add('desk-invalid');this.preview(g.base.layout);}
    }else this.updateMove(g);
  }
  updateMove(g) {
    g.card.style.transform=`translate(${g.x-g.startX}px,${g.y-g.startY+window.scrollY-g.scrollY}px)`;
    const dx=Math.round((g.x-g.startX)/g.cellX),dy=Math.round((g.y-g.startY+window.scrollY-g.scrollY)/g.cellY);
    const x=Math.max(0,Math.min(g.columns-g.shown.width,g.shown.x+dx)),y=Math.max(0,Math.min(MAX_DESK_ROWS*(g.device==='desktop'?1:3)-g.shown.height,g.shown.y+dy));
    g.next=null;g.invalid=false;
    try{if(dx||dy)g.next=arrangeDeviceWorkbenchWidget(g.base.layout,g.device,g.id,{x,y});}
    catch{g.invalid=true;}
    g.card.classList.toggle('desk-invalid',g.invalid);
    let target={...g.shown,x,y};
    if(g.next)target=deviceWorkbench(g.next,this.board.dataset.device).widgets.find(w=>w.id===g.id);
    this.preview(g.next || g.base.layout, g.id);
    if(!g.marker){g.marker=document.createElement('div');g.marker.className='desk-placement-preview';g.marker.setAttribute('aria-hidden','true');this.board.append(g.marker);}
    Object.assign(g.marker.style,{left:`${target.x*g.cellX}px`,top:`${target.y*g.cellY}px`,width:`${target.width*g.cellX-g.gap}px`,height:`${target.height*g.cellY-g.gap}px`});
    g.marker.classList.toggle('desk-invalid',g.invalid);
    this.board.style.setProperty('--desk-rows',Math.max(g.viewRows,target.y+target.height)+8);
  }
  preview(layout, except = null) {
    const view = deviceWorkbench(layout, this.board.dataset.device);
    this.board.style.setProperty("--desk-rows", Math.max(12, view.rows));
    for (const widget of view.widgets) {
      if (widget.id === except) continue;
      const card = this.board.querySelector(`[data-desk-id="${widget.id}"]`);
      if (!card) continue;
      card.style.gridColumn = `${widget.x + 1} / span ${widget.width}`;
      card.style.gridRow = `${widget.y + 1} / span ${widget.height}`;
      card.style.setProperty("--desk-widget-rows", widget.height);
    }
  }
  releasePointer() {
    const g=this.gesture;this.gesture=null;if(!g)return null;
    clearTimeout(g.timer);cancelAnimationFrame(g.frame);
    if(g.handle.hasPointerCapture(g.pointerId))g.handle.releasePointerCapture(g.pointerId);
    g.card.classList.remove('desk-moving','desk-resizing','desk-invalid');g.card.style.removeProperty('transform');g.marker?.remove();document.body.classList.remove('desk-interacting');
    if(g.active)this.suppressClickUntil=Date.now()+500;
    return g;
  }
  async finishPointer(event) {
    if(!this.gesture||this.gesture.pointerId!==event.pointerId)return;
    const g=this.releasePointer();if(!g.active)return;
    try {if(g.moved&&g.invalid)throw Error('That space is occupied. Choose another position or size.');if(g.moved&&g.next)await this.save(g.next,g.base);else this.callbacks.refresh();}
    catch(error){this.callbacks.error(error);this.callbacks.refresh();}
  }
  cancelPointer() { if(this.gesture){const g=this.releasePointer();if(g.active)this.callbacks.refresh();} }
  async keyDown(event) {
    if(event.key==="Escape"&&this.gesture){event.preventDefault();this.cancelPointer();return;}
    const edge=event.target.closest?.('[data-desk-resize]');
    if(this.editing&&edge&&this.board?.contains(edge)&&!this.isInteracting&&['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(event.key)){
      event.preventDefault();const base=this.current(),id=edge.closest('.desk-card').dataset.deskId,device=this.board.dataset.device,view=deviceWorkbench(base.layout,device),w=view.widgets.find(w=>w.id===id);
      const dx=event.key==='ArrowRight'?1:event.key==='ArrowLeft'?-1:0,dy=event.key==='ArrowDown'?1:event.key==='ArrowUp'?-1:0;
      try{await this.save(arrangeDeviceWorkbenchWidget(base.layout,device,id,{width:Math.max(w.type==='shortcut'?2:1,Math.min(view.columns,w.width+dx)),height:Math.max(w.type==='shortcut'?2:1,Math.min(12,w.height+dy))}),base);this.board.querySelector(`[data-desk-id="${id}"] [data-desk-resize="${edge.dataset.deskResize}"]`)?.focus({preventScroll:true});}catch(error){this.callbacks.error(error);}return;
    }
    const handle=event.target.closest?.("[data-desk-drag]");
    if(!this.editing||this.isInteracting||!this.board?.contains(handle)||!["ArrowLeft","ArrowRight","ArrowUp","ArrowDown"].includes(event.key))return;
    event.preventDefault();const base=this.current(),id=handle.dataset.deskDrag,device=this.board.dataset.device,w=deviceWorkbench(base.layout,device).widgets.find(widget=>widget.id===id);
    const dx=event.key==='ArrowRight'?1:event.key==='ArrowLeft'?-1:0,dy=event.key==='ArrowDown'?1:event.key==='ArrowUp'?-1:0;
    try{await this.save(arrangeDeviceWorkbenchWidget(base.layout,device,id,{x:w.x+dx,y:w.y+dy}),base);this.board?.querySelector(`[data-desk-drag="${id}"]`)?.focus({preventScroll:true});}catch(error){this.callbacks.error(error);}
  }
  async click(event) {
    const shortcut=event.target.closest?.(".desk-widget-shortcut .desk-shortcut");
    if(shortcut&&this.editing&&!this.isInteracting){event.preventDefault();this.openDialog("configure",shortcut.closest(".desk-card").dataset.deskId);return;}
    const button=event.target.closest?.("[data-desk-action]");if(!button||this.isInteracting)return;
    const action=button.dataset.deskAction;
    if(action==="toggle-edit"||action==="done"){
      savePreferences({workbenchEditing:action==="toggle-edit"?!this.editing:false});this.callbacks.refresh();return;
    }
    if(!["add","configure","remove"].includes(action))return;
    if(action==="add"&&!this.editing){savePreferences({workbenchEditing:true});this.callbacks.refresh();}
    if(action!=="add"&&!this.editing)return;
    this.openDialog(action,button.dataset.id);
  }
  openDialog(mode,id) {
    const base=this.current(),widget=base.layout.widgets.find(widget=>widget.id===id),dialog=document.querySelector("#workbench-dialog");
    if(mode!=="add"&&!widget)return;
    if(mode==="remove"){this.confirmRemoval(dialog, id, base);return;}
    dialog.innerHTML=`<form id="desk-form"><div class="dialog-heading"><h2>${t(mode==="add"?"Add component":"Card settings")}</h2><button type="button" class="icon-button" data-desk-dialog-close aria-label="${t("Close")}">${closeIcon}</button></div><div class="desk-dialog-fields">${mode==="add"?addWidgetFields(this.callbacks.icon):widgetSettings(widget,base.context)}</div><p id="desk-form-error" role="alert"></p><div class="dialog-actions">${mode==="configure"?`<button type="button" class="text-button negative" data-desk-remove>${t("Remove card")}</button>`:""}<button type="submit" class="primary">${t(mode==="add"?"Add component":"Save")}</button><button type="button" class="secondary" data-desk-dialog-close>${t("Cancel")}</button></div></form>`;
    const form=dialog.querySelector("form");let imageData=widget?.options?.imageData||null,imagePromise=null,generation=0;
    let searchFilter;
    if (mode === "add") {
      const search = form.querySelector("#desk-catalog-search");
      const tabs = [...form.querySelectorAll("[data-component-category]")];
      const groups = [...form.querySelectorAll("[data-component-group]")];
      const submit = form.querySelector('[type="submit"]');
      let category = tabs[0].dataset.componentCategory;
      const normalize = value => value.trim().toLocaleLowerCase().replaceAll("ي", "ی").replaceAll("ك", "ک");
      const filter = () => {
        const query = normalize(search.value);
        let matching = false;
        for (const group of groups) {
          let count = 0;
          for (const item of group.querySelectorAll("[data-component-option]")) {
            item.hidden = !normalize(item.textContent).includes(query) && !normalize(group.querySelector("h3").textContent).includes(query);
            if (!item.hidden) count++;
          }
          group.hidden = query ? !count : group.dataset.componentGroup !== category;
          if (!group.hidden) matching = true;
        }
        const selected = form.querySelector('[name="widgetType"]:checked');
        const canAdd = !!selected && !selected.closest("[hidden]");
        submit.disabled = !canAdd;
        form.querySelector("[data-widget-options]").hidden = !canAdd;
        form.querySelector("[data-component-empty]").hidden = matching;
      };
      searchFilter = filter;
      search.addEventListener("input", filter);
      form.addEventListener("change", event => { if (event.target.name === "widgetType") filter(); });
      for (const tab of tabs) tab.addEventListener("click", () => {
        category = tab.dataset.componentCategory;
        search.value = "";
        tabs.forEach(button => button.setAttribute("aria-pressed", String(button === tab)));
        filter();
        const first = groups.find(group => !group.hidden).querySelector('[name="widgetType"]');
        if (!form.querySelector('[name="widgetType"]:checked')?.closest(`[data-component-group="${category}"]`)) {
          first.checked = true;
          first.dispatchEvent(new Event("change", { bubbles: true }));
        }
      });
    }
    form.addEventListener("change",event=>{
      if(event.target.name==="widgetType"){generation++;imageData=null;imagePromise=null;form.querySelector("[data-widget-options]").innerHTML=toolOptionFields(event.target.value);}
      if(event.target.matches("[data-desk-image-input]")){
        const file=event.target.files[0],current=++generation;if(!file)return;
        form.querySelector('[type="submit"]').disabled=true;
        imagePromise=prepareDeskImage(file).then(data=>{if(current!==generation)return;imageData=data;let preview=form.querySelector(".desk-image-draft");if(!preview){preview=document.createElement("img");preview.className="desk-image-draft";preview.alt="";event.target.after(preview);}preview.src=data;form.querySelector("#desk-form-error").textContent="";})
          .catch(error=>{showFeedback(t(error.message), {type:"error"});}).finally(()=>{if(current===generation){form.querySelector('[type="submit"]').disabled=false;searchFilter?.();}});
      }
    });
    form.querySelectorAll("[data-desk-dialog-close]").forEach(button=>button.onclick=()=>dialog.close());
    const submit=async remove=>{
      const error=form.querySelector("#desk-form-error");error.textContent="";
      try{
        await imagePromise;const values=Object.fromEntries(new FormData(form));let next=structuredClone(base.layout);
        if(remove)next=removeWorkbenchWidget(next,id);
        else if(mode==="add"){
          if(next.widgets.length>=72)throw Error("You can add up to 72 components.");
          if(values.widgetType==="image"&&next.widgets.filter(widget=>widget.type==="image").length>=MAX_DESK_IMAGES)throw Error("You can add up to 4 photos to your workbench.");
          if(values.widgetType==="image"&&!imageData)throw Error("Choose a photo in card settings.");
          const addedId = crypto.randomUUID();
          form.dataset.addedId = addedId;
          next=addWorkbenchWidget(next,{id:addedId,type:values.widgetType,x:0,y:0,...standardSize(values.widgetType),background:null,backgroundArtwork:values.backgroundArtwork||null,title:null,referenceId:null,options:optionsFromForm(values.widgetType,values,{},imageData)});
        }else next.widgets=next.widgets.map(previous=>previous.id===id?{...previous,referenceId:values.referenceId||null,options:optionsFromForm(previous.type,values,previous.options||{},imageData)}:previous);
        if (!remove && mode !== "add") next=changeWorkbenchAppearance(next,id,values.backgroundArtwork||null);
        // Appearance and content edits preserve saved dimensions and device positions.
        form.querySelectorAll("button").forEach(button=>button.disabled=true);await this.save(standardWorkbench(next),base);dialog.close();
        if (form.dataset.addedId) {
          const handle = this.board?.querySelector(`[data-desk-drag="${form.dataset.addedId}"]`);
          handle?.scrollIntoView({ block: "nearest", inline: "nearest" });
          handle?.focus({ preventScroll: true });
        }
      }catch(failure){showFeedback(t(failure.message), {type:"error"});form.querySelectorAll("button").forEach(button=>button.disabled=false);}
    };
    form.onsubmit=event=>{event.preventDefault();void submit(false);};const remove=form.querySelector("[data-desk-remove]");if(remove)remove.onclick=()=>void submit(true);
    dialog.showModal();
  }
  confirmRemoval(dialog, id, base) {
    dialog.innerHTML = `<form><div class="dialog-heading"><h2>${t("Remove this component?")}</h2></div>
      <p>${t("This removes the component from your workbench. Its records stay in the app.")}</p>
      <p role="alert" data-remove-error></p>
      <div class="dialog-actions"><button type="submit" class="danger">${t("Remove card")}</button><button type="button" class="secondary" autofocus>${t("Cancel")}</button></div></form>`;
    const form = dialog.querySelector("form");
    form.querySelector('[type="button"]').onclick = () => dialog.close();
    form.onsubmit = async event => {
      event.preventDefault();
      const button = form.querySelector('[type="submit"]');
      button.disabled = true;
      try {
        await this.save(removeWorkbenchWidget(base.layout, id), base);
        dialog.close();
      } catch (error) {
        form.querySelector("[data-remove-error]").textContent = t(error.message);
        button.disabled = false;
      }
    };
    dialog.showModal();
  }

}
