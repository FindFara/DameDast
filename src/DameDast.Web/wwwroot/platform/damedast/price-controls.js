import { bilingual } from "../shared/text.js";
import { localizedNumber } from "../../i18n.js";
import { validMarketSymbols } from "../../desk-markets.js";
export const normalizePriceSearch=value=>value.toLocaleLowerCase().replace(/ي/g,'ی').replace(/ك/g,'ک').replace(/\u200c/g,' ').replace(/\s+/g,' ').trim();
export class PriceControls {
 constructor({scope,save,render}){Object.assign(this,{scope,save,render});}
 attach(root){
  this.cleanup?.();
  const widgets=[...root.querySelectorAll('[data-price-widget]')].filter(node=>!node.closest('[inert],.widget-preview'));
  const menus=[];
  for(const node of widgets){
   const owner=this.scope(),menu=node.querySelector('.prices-menu'),form=node.querySelector('[data-price-form]'),search=node.querySelector('[data-price-search]'),open=node.querySelector('[data-price-open]');
   if(!menu||!form)continue;menus.push(menu);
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
   open.onclick=event=>{event.preventDefault();event.stopPropagation();menu.open=true;open.setAttribute('aria-expanded','true');search.focus();};
   menu.ontoggle=()=>{
    open.setAttribute('aria-expanded',String(menu.open));
    if(menu.open){
     menus.filter(other=>other!==menu).forEach(other=>other.open=false);
     const panel=form;panel.style.transform='';panel.style.top='';panel.style.bottom='';panel.style.maxHeight='';
     const bounds=panel.getBoundingClientRect?.(),viewport=root.getBoundingClientRect?.(),trigger=menu.getBoundingClientRect?.();
     if(bounds&&viewport&&trigger){
      const below=viewport.bottom-trigger.bottom-8,above=trigger.top-viewport.top-8,up=below<bounds.height&&above>below;
      panel.style.maxHeight=Math.min(480,Math.max(100,up?above:below))+'px';
      if(up){panel.style.top='auto';panel.style.bottom='calc(100% + 6px)';}
     }
     if(bounds&&viewport){const shift=bounds.right>viewport.right-6?viewport.right-6-bounds.right:bounds.left<viewport.left+6?viewport.left+6-bounds.left:0;panel.style.transform=`translateX(${shift}px)`;}
    }
   };
   menu.onkeydown=event=>{if(event.key==='Escape'){event.preventDefault();event.stopPropagation();menu.open=false;menu.querySelector('summary').focus();}};
   search.oninput=update;search.onkeydown=event=>{if(event.key==='Enter')event.preventDefault();};form.onchange=update;
   node.querySelector('[data-price-clear]').onclick=event=>{event.preventDefault();inputs().forEach(input=>input.checked=false);update();};
   form.onsubmit=event=>{
    event.preventDefault();event.stopPropagation();if(owner!==this.scope())return;
    const symbols=inputs().filter(input=>input.checked).map(input=>input.value).join(',');
    if(!validMarketSymbols(symbols,{allowEmpty:true})){node.querySelector('[data-price-error]').textContent=bilingual('Choose up to 8 currencies.','حداکثر ۸ مورد انتخاب کن.');return;}
    const id=node.closest('[data-instance]')?.dataset.instance || node.dataset.deskId;
    if(!id)return;this.save(id,symbols);this.render();
   };
   update();
  }
  if(!menus.length)return;
  const outside=event=>menus.forEach(menu=>{if(!menu.contains(event.target)&&!menu.parentElement.contains(event.target))menu.open=false;});
  document.addEventListener('pointerdown',outside);
  this.cleanup=()=>document.removeEventListener('pointerdown',outside);
 }
}
