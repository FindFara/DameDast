import { t, getLanguage, localizedNumber } from './i18n.js';
import { escapeHtml as esc } from './finance.js';
import { groupedNumeric } from './number-inputs.js';
import { PROVIDERS } from './extension/shared/portfolio.js';
const number=value=>value==null?'—':`<bdi dir="ltr">${esc(groupedNumeric(value,getLanguage()))}</bdi>`;
export function assetImportPicker(draft) {
  if(!draft)return '';
  const total=draft.snapshots.reduce((n,s)=>n+s.items.length,0),count=draft.selected.size;
  return `<details class="asset-import-picker" id="asset-import-picker" ${draft.open?'open':''}><summary>${t('Received assets')}<span data-import-count>${localizedNumber(count)} / ${localizedNumber(total)}</span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m7 10 5 5 5-5"/></svg></summary><div class="asset-import-dropdown"><header><label><input type="checkbox" data-import-all ${count===total?'checked':''} ${draft.busy?'disabled':''}>${t('Select all')}</label><small>${t('Amounts in toman')}</small></header><div class="asset-import-columns"><span>${t('Asset')}</span><span>${t('Quantity')}</span><span>${t('Total value')}</span></div><div class="asset-import-rows">${draft.snapshots.map((s,index)=>s.items.map((item,i)=>`<label class="asset-import-row"><input type="checkbox" data-import-row="${index}:${i}" ${draft.selected.has(`${index}:${i}`)?'checked':''} ${draft.busy?'disabled':''}><span><strong dir="auto">${esc(item.label)}</strong><small>${esc(getLanguage()==='fa'?PROVIDERS[s.provider].fa:PROVIDERS[s.provider].name)} · ${esc(s.account)}</small></span><span>${number(item.quantity)}</span><span>${number(item.valueToman)}</span></label>`).join('')).join('')}</div><footer><button type="button" class="primary" data-action="asset-import-save" ${!count||draft.busy?'disabled':''}>${t('Add selected assets')}</button><button type="button" class="text-button" data-action="asset-import-cancel" ${draft.busy?'disabled':''}>${t('Cancel')}</button></footer></div></details>`;
}
