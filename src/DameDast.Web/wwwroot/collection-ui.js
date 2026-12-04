import {contextHelp} from './context-help.js';
import { t, localizedNumber } from './i18n.js';
import { escapeHtml as esc } from './finance.js';

export const cell=(caption,content,attributes='')=>`<td${caption?` data-caption="${esc(t(caption))}"`:''}${attributes?' '+attributes:''}>${content}</td>`;
export function tableMarkup(headers,rows,{className='',empty='Nothing here yet.'}={}) {
  return `<div class="collection-table-scroll"><table class="collection-table ${className}"><thead><tr>${headers.map(h=>`<th scope="col">${t(h)}</th>`).join('')}</tr></thead><tbody>${rows||`<tr><td colspan="${headers.length}" class="collection-empty">${t(empty)}</td></tr>`}</tbody></table></div>`;
}
export function collectionTable(title,headers,rows,{caption='Amounts in toman',count=null,className='',empty,headingActions='',beforeTable=''}={}) {
  return `<section class="asset-dash-panel collection-table-panel ${className}"><div class="asset-panel-heading"><div><h2>${t(title)}</h2>${caption?`<small class="asset-table-unit">${t(caption)}</small>`:''}</div>${headingActions || (count!==null?`<small>${localizedNumber(count)} ${t('Rows')}</small>`:'')}</div>${beforeTable}${tableMarkup(headers,rows,{empty})}</section>`;
}
export function collectionMetric(label,value,caption='',symbol='') {
  return `<article class="asset-metric"><div><span>${t(label)}</span>${symbol}</div><strong>${value}</strong>${caption?(caption===t('toman')?`<small>${caption}</small>`:contextHelp(caption)):''}</article>`;
}
export const collectionMetrics=items=>`<div class="asset-metrics collection-metrics" style="--metric-count:${items.length}">${items.join('')}</div>`;
const glyphs={edit:'<path d="m15 4 5 5M4 20l5-1L21 7l-5-5L4 14Z"/>',trash:'<path d="M3 6h18M9 6V3h6v3M6 6l1 15h10l1-15M10 10v6m4-6v6"/>'};
export const collectionActions=id=>`<div class="row-actions"><button type="button" class="icon-button" data-action="edit" data-id="${esc(id)}" aria-label="${t('Edit')}"><svg viewBox="0 0 24 24" aria-hidden="true">${glyphs.edit}</svg></button><button type="button" class="icon-button" data-action="delete" data-id="${esc(id)}" aria-label="${t('Delete')}"><svg viewBox="0 0 24 24" aria-hidden="true">${glyphs.trash}</svg></button></div>`;
