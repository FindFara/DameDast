import { t } from './i18n.js';
import { escapeHtml } from './finance.js';
import { layoutRect, layoutScale } from './platform/shared/ui-scale.js';

export function contextHelp(content, { label = t('More info'), html = false } = {}) {
  if (!content) return '';
  return `<span class="context-help"><button type="button" class="context-help-button" data-context-help aria-expanded="false" aria-label="${escapeHtml(label)}" title="${escapeHtml(label)}"><span aria-hidden="true">!</span></button><template data-context-help-content>${html ? content : escapeHtml(content)}</template></span>`;
}

export function helpPosition(anchor, size, width, height, rtl = true) {
  const clamp=(value,min,max)=>Math.max(min,Math.min(max,value));
  const left=rtl?anchor.right-size.width:anchor.left;
  const below=anchor.bottom+8;
  const top=below+size.height<=height-12?below:anchor.top-size.height-8;
  return {left:clamp(left,12,Math.max(12,width-size.width-12)),top:clamp(top,12,Math.max(12,height-size.height-12))};
}
let helpId=0;
export function installContextHelp(root) {
  const doc=root.ownerDocument || root,view=doc.defaultView;
  let active=null;
  const close=(restore=false)=>{
    if(!active)return;
    const {button,panel}=active;active=null;
    button.setAttribute('aria-expanded','false');
    button.removeAttribute('aria-controls');button.removeAttribute('aria-describedby');
    try{panel.hidePopover?.();}catch{}
    panel.remove();
    if(restore&&button.isConnected)button.focus({preventScroll:true});
  };
  const click=event=>{
    const button=event.target.closest?.('button[data-context-help]');
    if(!button || button.disabled){if(active&&!active.panel.contains(event.target))close();return;}
    const source=button.closest('.context-help')?.querySelector('template[data-context-help-content]');
    if(!source)return;
    event.preventDefault();event.stopPropagation();
    if(active?.button===button){close(true);return;}
    close();
    const panel=doc.createElement('div');panel.className='context-help-popover';panel.id=`context-help-${++helpId}`;
    panel.setAttribute('role','note');panel.setAttribute('aria-label',button.getAttribute('aria-label'));
    panel.setAttribute('popover','manual');panel.innerHTML=source.innerHTML;
    (button.closest('dialog[open]') || doc.body).append(panel);
    active={button,panel};
    if(typeof panel.showPopover==='function')panel.showPopover();else panel.removeAttribute('popover');
    const scale=layoutScale(panel);
    const position=helpPosition(layoutRect(button),layoutRect(panel),(view.innerWidth || 320)/scale,(view.innerHeight || 640)/scale,doc.documentElement.dir!=='ltr');
    panel.style.left=`${position.left}px`;panel.style.top=`${position.top}px`;
    button.setAttribute('aria-expanded','true');button.setAttribute('aria-controls',panel.id);button.setAttribute('aria-describedby',panel.id);
  };
  const keydown=event=>{if(active&&event.key==='Escape'){event.preventDefault();event.stopPropagation();close(true);}};
  const scroll=event=>{if(active&&!active.panel.contains(event.target))close();};
  const focus=event=>{if(active&&event.target!==active.button&&!active.panel.contains(event.target))close();};
  const resize=()=>close();
  root.addEventListener('click',click,true);root.addEventListener('keydown',keydown,true);
  root.addEventListener('scroll',scroll,true);root.addEventListener('focusin',focus,true);view.addEventListener('resize',resize);
  const observer=new view.MutationObserver(()=>{if(active&&!active.button.isConnected)close();});
  observer.observe(doc.body,{childList:true,subtree:true});
  return ()=>{close();observer.disconnect();root.removeEventListener('click',click,true);root.removeEventListener('keydown',keydown,true);root.removeEventListener('scroll',scroll,true);root.removeEventListener('focusin',focus,true);view.removeEventListener('resize',resize);};
}
