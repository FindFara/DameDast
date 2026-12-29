import { bilingual } from "../shared/text.js";
import { localizedNumber } from "../../i18n.js";
import { validMarketSymbols } from "../../desk-markets.js";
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
   if(!menu||!form)continue;
   const close=()=>{menu.open=false;open.setAttribute('aria-expanded','false');if(form.matches(':popover-open'))form.hidePopover();};
   const place=()=>{
    const trigger=menu.getBoundingClientRect?.();if(!trigger)return;
    const visual=globalThis.visualViewport,viewport={left:visual?.offsetLeft||0,top:visual?.offsetTop||0,width:visual?.width||globalThis.innerWidth,height:visual?.height||globalThis.innerHeight};
    if(!viewport.width||!viewport.height)return;
    form.style.maxWidth=Math.max(0,viewport.width-16)+'px';form.style.maxHeight='';
    const point=pricePopoverPosition(trigger,form.getBoundingClientRect(),viewport);
    Object.assign(form.style,{left:point.left+'px',top:point.top+'px',maxHeight:point.maxHeight+'px'});
   };
   const reveal=()=>{
    menus.filter(item=>item.menu!==menu).forEach(item=>item.close());
    menu.open=true;open.setAttribute('aria-expanded','true');if(!form.matches(':popover-open'))form.showPopover();place();search.focus();
   };
   menus.push({menu,form,close});
   const inputs=()=>[...form.querySelectorAll('input[name="symbols"]')];
   const update=()=>{
    const count=inputs().filter(input=>input.checked).length;
    node.querySelector('[data-price-count]').textContent=localizedNumber(count)+' / '+localizedNumber(8);
    inputs().forEach(input=>input.disabled=!input.checked&&count>=8);
    const words=normalizePriceSearch(search.value).split(' ').filter(Boolean);let visible=0;
    for(const choice of form.querySelectorAll('[data-price-search-text]')){choice.hidden=!words.every(word=>normalizePriceSearch(choice.dataset.priceSearchText).includes(word));if(!choice.hidden)visible++;}
    for(const group of form.querySelectorAll('[data-price-option-group]'))group.hidden=![...group.querySelectorAll('[data-price-search-text]')].some(choice=>!choice.hidden);
    node.querySelector('[data-price-no-results]').hidden=visible>0;
   };
   open.onclick=event=>{event.preventDefault();event.stopPropagation();reveal();};
   menu.ontoggle=()=>menu.open?reveal():close();
   menu.onkeydown=event=>{if(event.key==='Escape'){event.preventDefault();event.stopPropagation();close();menu.querySelector('summary').focus();}};
   search.oninput=update;search.onkeydown=event=>{if(event.key==='Enter')event.preventDefault();};form.onchange=update;
   node.querySelector('[data-price-clear]').onclick=event=>{event.preventDefault();inputs().forEach(input=>input.checked=false);update();};
   form.onsubmit=event=>{
    event.preventDefault();event.stopPropagation();if(owner!==this.scope()){close();return;}
    const symbols=inputs().filter(input=>input.checked).map(input=>input.value).join(',');
    if(!validMarketSymbols(symbols,{allowEmpty:true})){node.querySelector('[data-price-error]').textContent=bilingual('Choose up to 8 currencies.','حداکثر ۸ مورد انتخاب کن.');return;}
    const id=node.closest('[data-instance]')?.dataset.instance || node.dataset.deskId;
    if(!id)return;close();this.save(id,symbols);this.render();
   };
   update();
  }
  if(!menus.length)return;
  const outside=event=>menus.forEach(item=>{if(!item.menu.contains(event.target)&&!item.menu.parentElement.contains(event.target))item.close();});
  const closeAll=()=>menus.forEach(item=>item.close());
  const scroll=event=>{if(!menus.some(item=>item.form.contains(event.target)))closeAll();};
  document.addEventListener('pointerdown',outside);document.addEventListener('scroll',scroll,true);
  globalThis.addEventListener?.('resize',closeAll);globalThis.visualViewport?.addEventListener('resize',closeAll);
  this.cleanup=()=>{closeAll();document.removeEventListener('pointerdown',outside);document.removeEventListener('scroll',scroll,true);globalThis.removeEventListener?.('resize',closeAll);globalThis.visualViewport?.removeEventListener('resize',closeAll);};
 }
}
