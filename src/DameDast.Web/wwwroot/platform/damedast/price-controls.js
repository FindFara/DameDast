import { bilingual } from "../shared/text.js";
import { layoutRect, layoutScale } from "../shared/ui-scale.js";
import { validMarketSymbols, maximumMarketSymbols } from "../../desk-markets.js";
export const normalizePriceSearch=value=>value.toLocaleLowerCase().replace(/ي/g,'ی').replace(/ك/g,'ک').replace(/\u200c/g,' ').replace(/\s+/g,' ').trim();
export function pricePopoverPosition(trigger,panel,viewport){
 const edge=8,gap=6,leftEdge=viewport.left+edge,rightEdge=viewport.left+viewport.width-edge;
 const topEdge=viewport.top+edge,bottomEdge=viewport.top+viewport.height-edge;
 const below=Math.max(0,bottomEdge-trigger.bottom-gap),above=Math.max(0,trigger.top-gap-topEdge),up=panel.height>below&&above>below;
 const maxHeight=Math.min(480,up?above:below),height=Math.min(panel.height,maxHeight);
 return {left:Math.max(leftEdge,Math.min(trigger.left,rightEdge-panel.width)),top:Math.max(topEdge,Math.min(up?trigger.top-gap-height:trigger.bottom+gap,bottomEdge-height)),maxHeight};
}
export class PriceControls {
 constructor({scope,save,render}){Object.assign(this,{scope,save,render});}
 attach(root){
  this.cleanup?.();this.cleanup=null;
  const widgets=[...root.querySelectorAll('[data-price-widget]')].filter(node=>!node.closest('[inert],.widget-preview')),menus=[];
  for(const node of widgets){
   const owner=this.scope(),menu=node.querySelector('.prices-menu'),form=node.querySelector('[data-price-form]'),search=node.querySelector('[data-price-search]'),open=node.querySelector('[data-price-open]');
   const summary=menu?.querySelector('summary');
   if(!menu||!form||!search||!open||!summary)continue;
   let active=true;
   const current=()=>active&&owner===this.scope()&&node.isConnected!==false&&form.isConnected!==false&&!node.closest('[inert],.widget-preview');
   const visible=()=>{try{return form.matches(':popover-open');}catch{return false;}};
   const expanded=value=>{menu.open=value;open.setAttribute('aria-expanded',String(value));summary.setAttribute('aria-expanded',String(value));};
   const close=()=>{
    // Hide the top-layer surface before collapsing its details ancestor.
    if(form.isConnected!==false&&visible()){
     try{form.hidePopover();}
     catch{
      // A render/native dismissal may have changed popover state in the same frame.
      try{form.removeAttribute('popover');form.setAttribute('popover','manual');}catch{}
     }
    }
    expanded(false);
   };
   const place=()=>{
    if(!current()){close();return;}
    if(!menu.getBoundingClientRect)return;
    const trigger=layoutRect(menu),scale=layoutScale(form),visual=globalThis.visualViewport;
    const viewport={left:(visual?.offsetLeft||0)/scale,top:(visual?.offsetTop||0)/scale,width:(visual?.width||globalThis.innerWidth)/scale,height:(visual?.height||globalThis.innerHeight)/scale};
    if(!viewport.width||!viewport.height)return;
    form.style.maxWidth=Math.max(0,viewport.width-16)+'px';form.style.maxHeight='';
    const point=pricePopoverPosition(trigger,layoutRect(form),viewport);
    Object.assign(form.style,{left:point.left+'px',top:point.top+'px',maxHeight:point.maxHeight+'px'});
   };
   const reveal=()=>{
    if(!current())return;
    menus.filter(item=>item.menu!==menu).forEach(item=>item.close());
    expanded(true);
    try{if(!visible())form.showPopover();}
    catch{close();return;}
    if(!visible()){expanded(false);return;}
    place();search.focus({preventScroll:true});
   };
   const toggle=event=>{event.preventDefault();event.stopPropagation();if(!current())return;if(visible())close();else reveal();};
   const inputs=()=>[...form.querySelectorAll('input[name="symbols"]')];
   const update=()=>{
    if(!current())return;
    const count=inputs().filter(input=>input.checked).length;
    inputs().forEach(input=>input.disabled=!input.checked&&count>=maximumMarketSymbols);
    const words=normalizePriceSearch(search.value).split(' ').filter(Boolean);let shown=0;
    for(const choice of form.querySelectorAll('[data-price-search-text]')){choice.hidden=!words.every(word=>normalizePriceSearch(choice.dataset.priceSearchText).includes(word));if(!choice.hidden)shown++;}
    for(const group of form.querySelectorAll('[data-price-option-group]'))group.hidden=![...group.querySelectorAll('[data-price-search-text]')].some(choice=>!choice.hidden);
    node.querySelector('[data-price-no-results]').hidden=shown>0;
   };
   // Both triggers use one synchronous path; queued details toggle events never reopen it.
   open.onclick=toggle;summary.onclick=toggle;menu.ontoggle=null;
   form.ontoggle=()=>{if(!active)return;if(current())expanded(visible());else close();};
   menu.onkeydown=event=>{if(event.key==='Escape'){event.preventDefault();event.stopPropagation();close();if(current())summary.focus();}};
   search.oninput=update;search.onkeydown=event=>{if(event.key==='Enter')event.preventDefault();};form.onchange=update;
   const clear=node.querySelector('[data-price-clear]');
   clear.onclick=event=>{event.preventDefault();if(!current())return;inputs().forEach(input=>input.checked=false);update();};
   form.onsubmit=event=>{
    event.preventDefault();event.stopPropagation();if(!current()){close();return;}
    const symbols=inputs().filter(input=>input.checked).map(input=>input.value).join(',');
    if(!validMarketSymbols(symbols,{allowEmpty:true})){node.querySelector('[data-price-error]').textContent=bilingual('Remove extra selections.','انتخاب‌های اضافه را حذف کن.');return;}
    const id=node.closest('[data-instance]')?.dataset.instance || node.dataset.deskId;
    if(!id)return;close();this.save(id,symbols);this.render();
   };
   const dispose=()=>{
    active=false;open.onclick=null;summary.onclick=null;menu.ontoggle=null;menu.onkeydown=null;
    form.ontoggle=null;form.onchange=null;form.onsubmit=null;search.oninput=null;search.onkeydown=null;clear.onclick=null;
    close();
   };
   menus.push({menu,form,visible,place,close,dispose});
   update();
  }
  if(!menus.length)return;
  const outside=event=>menus.forEach(item=>{if(!item.menu.contains(event.target)&&!item.menu.parentElement.contains(event.target))item.close();});
  const closeAll=()=>menus.forEach(item=>item.close());
  const scroll=event=>{if(!menus.some(item=>item.form.contains(event.target)))closeAll();};
  // In particular, showing the mobile keyboard resizes the visual viewport.
  const resize=()=>menus.forEach(item=>{if(item.visible())item.place();});
  document.addEventListener('pointerdown',outside);document.addEventListener('scroll',scroll,true);
  globalThis.addEventListener?.('resize',resize);globalThis.visualViewport?.addEventListener('resize',resize);globalThis.visualViewport?.addEventListener('scroll',resize);
  this.cleanup=()=>{
   document.removeEventListener('pointerdown',outside);document.removeEventListener('scroll',scroll,true);
   globalThis.removeEventListener?.('resize',resize);globalThis.visualViewport?.removeEventListener('resize',resize);globalThis.visualViewport?.removeEventListener('scroll',resize);
   menus.forEach(item=>item.dispose());
  };
 }
}
