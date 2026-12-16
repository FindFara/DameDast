import { t } from "./i18n.js";
import { icon } from "./ui.js";
import { preferences } from "./preferences.js";

const add = '.page-heading [data-action="add"],.page-heading [data-action="task-add"],.page-heading [data-planner-action="new"]';
// Only the current page actions enter the horizontal strip.
export const pageToolbarConfig = {
  market: {commands:[
    {command:'.page-heading [data-action="market-refresh"]',icon:"refresh"},
    {command:'[data-action="market-request"]',icon:"plus"},
  ]},
  suggestions: {commands:[{command:add,icon:"plus"},{command:'[data-action="benchmarks-refresh"]',icon:"refresh"}]},
  learning: { commands: [
    { command: '.page-heading [data-action="development-add"]', icon: "plus" },
    { command: '.page-heading [data-action="learning-week-add"]', icon: "calendarPlus" },
  ] },
  languageEssays: { command: '.page-heading [data-lang-action="new-essay"]', icon: "plus" },
  languageLessons: { commands: [{command:'.page-heading [data-lang-action="import"]', icon:"upload"}, {command:'.page-heading [data-lang-action="new-lesson"]', icon:"plus"}] },
  languageVocabulary: { command: '.page-heading [data-lang-action="edit-vocabulary"]', icon: "edit" },
  overview: { inline: ".overview-heading .dashboard-controls", command: add, icon:"transactions" },
  notes: { inline: ".keep-app .heading-actions" },
  transactions: { commands: [{ command: add, icon: "plus" }, { command: '[data-action="csv"]', icon: "download" }] },
  accounts: { command: add, icon: "plus" },
  calendar: { command: '.page-heading [data-planner-action="new"]', icon: "plus" },
  tasks: { command: add, icon: "plus" },
  projects: { command: add, icon: "plus" },
  habits: { command: add, icon: "plus" },
  bookmarks: { command: add, icon: "plus" },
  goals: { command: add, icon: "plus" },
  budgets: { commands: [
    {command:'.page-heading [data-kind="budget"]',icon:"plus"},
  ] },
  reminders: { command: add, icon: "plus" },
  installments: { commands: [{command:add,icon:"plus"},{command:'[data-action="push"]',icon:"bell"}] },
  receivables: { command: add, icon: "plus" },
  locked: { command: add, icon: "plus" },
  assets: { command: `${add},.page-heading [data-action="asset-add"]`, icon: "plus" },
  monthlyExpenses: { command: add, icon: "plus" },
};

export class PageToolbarController {
  constructor() {
    this.portals=[];this.commands=[];this.inlineButtons=[];
    this.observer=new MutationObserver(()=>this.syncCommandState());
  }
  restore() {
    this.observer.disconnect();
    for(const {node,placeholder} of this.portals){if(placeholder.isConnected)placeholder.replaceWith(node);else node.remove();}
    for(const {source} of this.commands)source.classList.remove('page-toolbar-source');
    for(const {button,label,title} of this.inlineButtons){button.classList.remove('fan-action');button.removeAttribute('data-fan-label');button.querySelector('.fan-command-symbol')?.remove();if(label===null)button.removeAttribute('aria-label');else button.setAttribute('aria-label',label);if(title===null)button.removeAttribute('title');else button.title=title;}
    document.querySelectorAll('.page-toolbar-heading-empty').forEach(el=>el.classList.remove('page-toolbar-heading-empty'));
    this.portals=[];this.commands=[];this.inlineButtons=[];
  }
  move(node,target) {
    const placeholder=document.createComment('floating page control');node.before(placeholder);target.append(node);this.portals.push({node,placeholder});
  }
  command(source,glyph) {
    const label=source.getAttribute('aria-label')||source.textContent.trim()||source.title,button=document.createElement('button');
    button.type='button';button.className='fan-action floating-page-command';button.dataset.pageCommand=source.dataset.action||source.dataset.plannerAction||source.dataset.langAction;
    button.setAttribute('aria-label',label);button.dataset.fanLabel=label;button.title=label;button.innerHTML=icon(glyph);
    button.onclick=()=>{if(source.disabled||!source.isConnected)return;source.click();document.dispatchEvent(new Event('damedast:close-create'));};
    source.classList.add('page-toolbar-source');this.commands.push({source,button});
    this.observer.observe(source,{attributes:true,attributeFilter:['disabled','aria-pressed','aria-expanded']});return button;
  }
  syncCommandState() {
    for(const {source,button} of this.commands){button.disabled=!!source.disabled;for(const name of ['aria-pressed','aria-expanded']){if(source.hasAttribute(name))button.setAttribute(name,source.getAttribute(name));else button.removeAttribute(name);}}
  }
  syncLauncher(holder) {
    const launcher = holder.closest('.create-launcher');
    if (!launcher) return;
    launcher.hidden = !launcher.querySelector('.fan-action');
  }
  update(page,fallbackTitle) {
    this.restore();
    const title=document.querySelector('#mobile-page-title'),holder=document.querySelector('#global-create #page-toolbar-actions'),view=document.querySelector('#view');
    if(title){title.textContent=view?.querySelector('.page-heading h1,h1')?.textContent||fallbackTitle;title.title=title.textContent;}
    if(!holder||!view)return;
    holder.replaceChildren();holder.hidden=true;this.syncLauncher(holder);
    if(page==='workbench'){
      const editing=preferences().workbenchEditing;
      for(const [action,glyph,label] of [['toggle-edit',editing?'check':'edit',editing?'Finish editing':'Edit workbench'],['add','plus','Add component']]){
        const button=document.createElement('button');button.type='button';button.className='fan-action';button.dataset.deskAction=action;button.dataset.fanLabel=t(label);button.setAttribute('aria-label',t(label));button.title=t(label);button.innerHTML=icon(glyph);button.addEventListener('click',()=>document.dispatchEvent(new Event('damedast:close-create')));holder.append(button);
      }
      const themeButton = document.createElement('button');
      themeButton.type = 'button';
      themeButton.className = 'fan-action';
      themeButton.dataset.action = 'theme-gallery';
      themeButton.dataset.fanLabel = t('Theme');
      themeButton.setAttribute('aria-label', t('Theme'));
      themeButton.innerHTML = icon('sun');
      themeButton.addEventListener('click', () => document.dispatchEvent(new Event('damedast:close-create')));
      holder.append(themeButton);
      holder.hidden=false;this.syncLauncher(holder);return;
    }
    const config=pageToolbarConfig[page];if(!config)return;
    const inline=config.inline&&view.querySelector(config.inline),commands=(config.commands||(config.command?[config]:[])).map(c=>({source:view.querySelector(c.command),icon:c.icon})).filter(c=>c.source);
    if(!inline&&!commands.length)return;
    const contents=document.createElement('div');contents.className='floating-page-commands';holder.append(contents);
    for(const {source,icon} of commands)contents.append(this.command(source,icon));
    if(inline){
      const controls=document.createElement('div');controls.className='floating-page-controls';holder.append(controls);this.move(inline,controls);
      for(const button of inline.querySelectorAll('button')){
        this.inlineButtons.push({button,label:button.getAttribute('aria-label'),title:button.getAttribute('title')});
        const label=button.getAttribute('aria-label')||button.title||button.textContent.trim();
        button.setAttribute('aria-label',label);button.title=label;button.dataset.fanLabel=label;button.classList.add('fan-action');
        if(!button.querySelector('svg')){const symbol=document.createElement('span');symbol.className='fan-command-symbol';symbol.innerHTML=icon(button.dataset.action==='dashboard-customize'?'settings':'calendar');button.prepend(symbol);}
      }
    }
    for(const heading of view.querySelectorAll('.page-heading'))if(!heading.querySelector('button:not(.page-toolbar-source),a,input:not([type="hidden"]),select'))heading.classList.add('page-toolbar-heading-empty');
    holder.hidden=false;this.syncCommandState();
    this.syncLauncher(holder);
  }
}
let controller;
export function resetPageToolbar(){controller?.restore();}
export function synchronizePageToolbar(page,title){(controller??=new PageToolbarController()).update(page,title);}
