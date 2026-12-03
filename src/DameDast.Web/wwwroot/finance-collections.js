import {contextHelp} from './context-help.js';
import {cell,collectionTable} from './collection-ui.js';
import { filterPayments, fixedExpenseEntries, emptyPaymentFilters } from "./payment-filters.js";
import { calendarFilterField } from "./persian-date-filter.js";
import { t, localizedNumber } from './i18n.js';
import { escapeHtml as esc, dueDays } from './finance.js';
import { inMonth, solarText } from './calendar.js';

export const financeGroups = {
  installments: [['installment', 'Installment'], ['monthlyExpense', 'Monthly expense']],
  assets: [['assetPosition', 'Asset'], ['receivable', 'Money lent'], ['locked', 'Locked asset']],
};
export const financeGroup = kind => Object.keys(financeGroups).find(group => financeGroups[group].some(([value]) => value === kind));
export function financeTypeField(kind, editing = false, sourceKey = null) {
  const group = financeGroup(kind);
  try { if (kind === "assetPosition" && JSON.parse(sourceKey)?.[0] === "locked") return ""; } catch {}
  if (group === 'assets') {
    const labels = {assetPosition:'Assets', receivable:'Money lent', locked:'Locked assets'};
    return `<div class="asset-entry-tabs" role="tablist" aria-label="${t('Type')}">
      ${financeGroups.assets.map(([value])=>`<button type="button" role="tab" data-action="finance-tab" data-finance-tab="${value}" aria-selected="${value===kind}" tabindex="${value===kind?0:-1}">${t(labels[value])}</button>`).join('')}
      <select data-finance-kind data-native-select hidden aria-hidden="true" tabindex="-1">${financeGroups.assets.map(([value,label])=>`<option value="${value}" ${value===kind?'selected':''}>${t(label)}</option>`).join('')}</select>
    </div>`;
  }
  return group ? `<label class="field">${t('Type')}<select data-finance-kind ${editing && group !== 'assets' ? 'disabled' : ''}>${financeGroups[group].map(([value, label]) => `<option value="${value}" ${value === kind ? 'selected' : ''}>${t(label)}</option>`).join('')}</select></label>` : '';
}
export function paymentEntries(records, month, filters = {}) {
  return [
    ...records.filter(r => !r.deleted && r.kind === 'installment').map(r => ({...r, date:r.data.dueDate, paid:r.data.paid, amount:r.data.amount})),
    ...fixedExpenseEntries(records, month, filters),
  ].sort((a,b) => a.date.localeCompare(b.date) || a.id.localeCompare(b.id));
}
export function receivableEntries(records) {
  return records.filter(r => !r.deleted && ['receivable','locked'].includes(r.kind) && (r.kind!=='locked'||!r.data.released)).map(r => ({...r,
    date:r.kind === 'locked' ? r.data.releaseDate : r.data.dueDate,
    amount:r.kind === 'locked' ? r.data.amount : r.data.amount-r.data.returned,
  })).sort((a,b) => (a.date || '9999').localeCompare(b.date || '9999') || a.id.localeCompare(b.id));
}
const typeLabel = kind => financeGroups[financeGroup(kind)].find(([value]) => value === kind)[1];
const typeBadge = kind => `<span class="badge finance-type">${t(typeLabel(kind))}</span>`;
const title = (c, value) => esc(c.space === 'demo' ? t(value) : value);
const typeFilter = (group, value) => `<div class="toolbar"><label class="field finance-type-filter">${t('Type')}<select data-finance-filter><option value="all" ${value === 'all' ? 'selected' : ''}>${t('All types')}</option>${financeGroups[group].map(([kind,label]) => `<option value="${kind}" ${value === kind ? 'selected' : ''}>${t(label)}</option>`).join('')}</select></label></div>`;
const selected = (c, entries) => c.financeType && c.financeType !== 'all' ? entries.filter(r => r.kind === c.financeType) : entries;
const defaultKind = (c, group) => financeGroups[group].some(([kind]) => kind === c.financeType) ? c.financeType : financeGroups[group][0][0];
const sum = entries => entries.reduce((total,r) => total+r.amount,0);
const empty = () => `<div class="panel empty"><p>${t('No items for this type.')}</p></div>`;

function paymentFilterForm(filters, c, icon) {
  const open=c.paymentFilterOpen || {}, anyOpen=open.date || open.amount;
  const toggle=(key,label,glyph,active)=>`<button type="button" class="payment-filter-toggle${active?' has-filter':''}" data-payment-filter-toggle="${key}" aria-controls="payment-filter-${key}" aria-expanded="${!!open[key]}" title="${t(label)}" aria-label="${t(label)}">${icon(glyph)}<span>${t(key==='date'?'Date':'Amount')}</span></button>`;
  return `<form class="payment-filter-panel" data-payment-filters><div class="payment-filter-toolbar">${typeFilter('installments',c.financeType || 'all')}<div class="payment-filter-toggles">${toggle('date','Date filters','calendar',filters.from||filters.to)}${toggle('amount','Amount filters','filter',filters.minAmount!==''||filters.maxAmount!=='')}</div></div><div class="payment-filter-sections"><fieldset id="payment-filter-date" ${open.date?'':'hidden'}><legend>${t('Date filters')}</legend><div class="payment-filter-grid">${calendarFilterField('From date','from',filters.from)}${calendarFilterField('To date','to',filters.to)}</div></fieldset><fieldset id="payment-filter-amount" ${open.amount?'':'hidden'}><legend>${t('Amount filters')}</legend><div class="payment-filter-grid"><label class="field">${t('Minimum amount (toman)')}<input name="minAmount" class="money-input" inputmode="numeric" value="${esc(filters.minAmount)}" placeholder="${t('No minimum')}"></label><label class="field">${t('Maximum amount (toman)')}<input name="maxAmount" class="money-input" inputmode="numeric" value="${esc(filters.maxAmount)}" placeholder="${t('No maximum')}"></label></div></fieldset></div><p role="alert" data-payment-filter-error></p><div class="payment-filter-actions" ${anyOpen?'':'hidden'}><button type="submit" class="primary">${t('Search')}</button><button type="button" class="secondary" data-payment-reset>${t('Clear filters')}</button></div></form>`;
}
export function paymentsPage(c, ui) {
  const {pageHeading, amountCard, icon, number, unit, actionButton:button} = ui;
  const filters={...emptyPaymentFilters(),...c.paymentFilters};
  const entries=filterPayments(selected(c,paymentEntries(c.records,c.month,filters)),filters), unpaid=entries.filter(r=>!r.paid);
  const pages=Math.max(1,Math.ceil(entries.length/30)), page=Math.min(pages,Math.max(1,c.paymentPage || 1));

  const heading = pageHeading(c,'Installments and fixed expenses',defaultKind(c,'installments'),c.financeType && c.financeType !== 'all' ? null : 'New payment');
  const stats = c.financeType === 'monthlyExpense'
    ? `<div class="stats-grid">${amountCard(filters.from||filters.to?'Expected payments':'Expected this month',entries.reduce((s,r)=>s+r.data.amount,0),'featured')}${amountCard('Recorded payments',sum(entries.filter(r=>r.paid)))}${amountCard('Still to pay',sum(unpaid))}</div>`
    : `<div class="stats-grid">${amountCard('Total remaining',sum(unpaid),'featured')}${amountCard('Due this month',sum(unpaid.filter(r => inMonth(r.date,c.month))))}${amountCard('Overdue',sum(unpaid.filter(r => dueDays(r.date)<0)))}</div>`;
  const rows = entries.slice((page-1)*30,page*30).map(r => {
    const payment = r.kind === 'installment' ? button('paid',r.paid?'Mark unpaid':'Mark paid',`data-id="${r.id}"`,'small-button')
      : r.paid ? button('edit','View payment',`data-id="${r.payment.id}"`,'small-button') : button('recurring-pay','Record payment',`data-id="${r.id}" data-month="${r.occurrenceMonth || ''}"`,'small-button');
    const status=r.paid?'Paid':dueDays(r.date)<0?'Overdue':'Unpaid';
    return `<tr class="installment-row ${r.paid?'paid':''}" data-finance-record="${r.id}" data-finance-type="${r.kind}">${cell('Title',`<div class="collection-name"><span class="asset-row-symbol">${icon(r.kind==='installment'?'installments':'monthlyExpenses')}</span><strong dir="auto">${title(c,r.data.title)}</strong></div>`)}${cell('Type',typeBadge(r.kind))}${cell('Due date',solarText(r.date))}${cell('Amount',number(r.amount))}${cell('Status',`<span class="collection-badge ${status==='Overdue'?'negative':r.paid?'positive':''}">${t(status)}</span>`)}${cell('Actions',`<div class="row-actions">${payment}<button type="button" class="icon-button" data-action="edit" data-id="${r.id}" aria-label="${t('Edit')}">${icon('edit')}</button><button type="button" class="icon-button" data-action="delete" data-id="${r.id}" aria-label="${t('Delete')}">${icon('trash')}</button></div>`)}</tr>`;
  }).join('');
  return heading + paymentFilterForm(filters,c,icon) + stats + `<div class="toolbar">${button('push','Enable reminders','','secondary')}</div>` + collectionTable('Installments and fixed expenses',['Title','Type','Due date','Amount','Status','Actions'],rows,{count:entries.length,className:'installment-list',empty:'No items for this type.'}) + `<nav class="payment-pagination" aria-label="${t('Pages')}"><button type="button" data-payment-page="${page-1}" ${page===1?'disabled':''}>${t('Previous')}</button><span>${localizedNumber(entries.length)} ${t('Results')} · ${localizedNumber(page)} / ${localizedNumber(pages)}</span><button type="button" data-payment-page="${page+1}" ${page===pages?'disabled':''}>${t('Next')}</button></nav>` + `${contextHelp(t('Fixed expenses repeat in the selected date range, or the selected month when no range is entered.'))}${contextHelp(t('Recording a payment creates an expense in the selected account. Reversing it removes that expense.'))}`;
}
