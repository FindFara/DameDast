import { t } from "./i18n.js";
import { icon } from "./ui.js";

const add = '.page-heading [data-action="add"],.page-heading [data-action="task-add"],.page-heading [data-planner-action="new"]';
// Context actions live in the bottom create menu; filters remain in the page.
export const pageToolbarConfig = {
  market: {command:'.page-heading [data-action="market-refresh"]',icon:"refresh"},
  suggestions: {commands:[{command:add,icon:"plus"},{command:'[data-action="benchmarks-refresh"]',icon:"refresh"}]},
  workoutPrograms: { command: add, icon: "plus" },
  learning: { commands: [
    { command: '.page-heading [data-action="development-add"]', icon: "plus" },
    { command: '.page-heading [data-action="learning-week-add"]', icon: "calendarPlus" },
  ] },
  developmentExercise: { command: '.page-heading [data-action="development-add"]', icon: "plus" },
  languageEssays: { command: '.page-heading [data-lang-action="new-essay"]', icon: "plus" },
  languageLessons: { command: '.page-heading [data-lang-action="import"]', icon: "upload" },
  languageVocabulary: { command: '.page-heading [data-lang-action="edit-vocabulary"]', icon: "edit" },
  overview: { inline: ".overview-heading .dashboard-controls", command: add, icon:"plus" },
  notes: { inline: ".keep-app .heading-actions" },
  transactions: { commands: [{ command: add, icon: "plus" }, { command: '[data-action="csv"]', icon: "download" }] },
  accounts: { command: add, icon: "plus" },
  calendar: { command: '.page-heading [data-planner-action="new"]', icon: "plus" },
  tasks: { command: add, icon: "plus" },
  projects: { command: add, icon: "plus" },
  habits: { command: add, icon: "plus" },
  bookmarks: { command: add, icon: "plus" },
  goals: { command: add, icon: "plus" },
  budgets: { command: add, icon: "plus" },
  reminders: { command: add, icon: "plus" },
  installments: { commands: [{command:add,icon:"plus"},{command:'[data-action="push"]',icon:"bell"}] },
  receivables: { command: add, icon: "plus" },
  locked: { command: add, icon: "plus" },
  assets: { command: `${add},.page-heading [data-action="asset-add"]`, icon: "plus" },
  monthlyPlan: { command: add, icon: "plus" },
  monthlyExpenses: { command: add, icon: "plus" },
};

export class PageToolbarController {
  constructor() {
    this.portals=[];this.commands=[];
    this.observer=new MutationObserver(()=>this.syncCommandState());
  }
  restore() {
    this.observer.disconnect();
    for(const {node,placeholder} of this.portals){if(placeholder.isConnected)placeholder.replaceWith(node);else node.remove();}
    for(const {source} of this.commands)source.classList.remove('page-toolbar-source');
    document.querySelectorAll('.page-toolbar-heading-empty').forEach(el=>el.classList.remove('page-toolbar-heading-empty'));
    this.portals=[];this.commands=[];
  }
  move(node,target) {
    const placeholder=document.createComment('floating page control');node.before(placeholder);target.append(node);this.portals.push({node,placeholder});
  }
  command(source,glyph) {
    const label=source.getAttribute('aria-label')||source.textContent.trim()||source.title,button=document.createElement('button');
    button.type='button';button.className='floating-page-command';button.dataset.pageCommand=source.dataset.action||source.dataset.plannerAction||source.dataset.langAction;
    button.setAttribute('aria-label',label);button.title=label;button.innerHTML=icon(glyph);
    const text=document.createElement('span');text.textContent=label;button.append(text);
    button.onclick=()=>{if(source.disabled||!source.isConnected)return;source.click();document.dispatchEvent(new Event('damedast:close-create'));};
    source.classList.add('page-toolbar-source');this.commands.push({source,button});
    this.observer.observe(source,{attributes:true,attributeFilter:['disabled','aria-pressed','aria-expanded']});return button;
  }
  syncCommandState() {
    for(const {source,button} of this.commands){button.disabled=!!source.disabled;for(const name of ['aria-pressed','aria-expanded']){if(source.hasAttribute(name))button.setAttribute(name,source.getAttribute(name));else button.removeAttribute(name);}}
  }
  update(page,fallbackTitle) {
    this.restore();
    const title=document.querySelector('#mobile-page-title'),holder=document.querySelector('#global-create #page-toolbar-actions'),view=document.querySelector('#view');
    if(title){title.textContent=view?.querySelector('.page-heading h1,h1')?.textContent||fallbackTitle;title.title=title.textContent;}
    if(!holder||!view)return;
    holder.replaceChildren();holder.hidden=true;
    const config=pageToolbarConfig[page];if(!config)return;
    const inline=config.inline&&view.querySelector(config.inline),commands=(config.commands||(config.command?[config]:[])).map(c=>({source:view.querySelector(c.command),icon:c.icon})).filter(c=>c.source);
    if(!inline&&!commands.length)return;
    const heading=document.createElement('p');heading.className='floating-actions-heading';heading.textContent=t('Page actions');holder.append(heading);
    const contents=document.createElement('div');contents.className='floating-page-commands';holder.append(contents);
    for(const {source,icon} of commands)contents.append(this.command(source,icon));
    if(inline){const controls=document.createElement('div');controls.className='floating-page-controls';holder.append(controls);this.move(inline,controls);}
    for(const heading of view.querySelectorAll('.page-heading'))if(!heading.querySelector('button:not(.page-toolbar-source),a,input:not([type="hidden"]),select'))heading.classList.add('page-toolbar-heading-empty');
    holder.hidden=false;this.syncCommandState();
  }
}
let controller;
export function resetPageToolbar(){controller?.restore();}
export function synchronizePageToolbar(page,title){(controller??=new PageToolbarController()).update(page,title);}
