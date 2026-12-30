import { escapeHtml as esc } from '../../finance.js';
import { localizedNumber } from '../../i18n.js';
import { bilingual } from './text.js';
import { workspaceIcon } from './workspace-icons.js';

export const companionLink = (page,title) => `<a class="companion-link" href="#${esc(page)}"><span>${esc(title)}</span>${workspaceIcon(bilingual('chevronRight','chevronLeft'))}</a>`;
export const companionAction = (key,title,symbol="plus") => `<button type="button" class="companion-add" data-product-action="${esc(key)}" aria-label="${esc(title)}" title="${esc(title)}">${workspaceIcon(symbol)}</button>`;
export function companionEmpty(icon,title,detail,page,action) {
  return `<div class="companion-empty"><span class="companion-empty-icon">${workspaceIcon(icon)}</span><strong>${esc(title)}</strong>${detail?`<p>${esc(detail)}</p>`:''}${page?companionLink(page,action):''}</div>`;
}
export function progressRing(percent, text) {
  const value=Math.max(0,Math.min(100,Number(percent)||0));
  return `<span class="companion-ring" role="progressbar" aria-label="${esc(text)}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(value)}" style="--completion:${value}%"><span>${localizedNumber(Math.round(value))}<small>%</small></span></span>`;
}
export const progressTrack = value => `<span class="companion-track" aria-hidden="true"><i style="width:${Math.max(0,Math.min(100,Number(value)||0))}%"></i></span>`;
export function previousDays(today,count=7) {
  const date=new Date(`${today}T12:00:00Z`);
  return Array.from({length:count},(_,i)=>{const day=new Date(date);day.setUTCDate(day.getUTCDate()-count+1+i);return day.toISOString().slice(0,10);});
}
