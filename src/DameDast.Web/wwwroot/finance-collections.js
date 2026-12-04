import {contextHelp} from './context-help.js';
import {cell,collectionTable} from './collection-ui.js';
import { filterPayments, fixedExpenseEntries, emptyPaymentFilters } from "./payment-filters.js";
import { calendarFilterField } from "./persian-date-filter.js";
import { t, localizedNumber } from './i18n.js';
import { escapeHtml as esc, dueDays } from './finance.js';
import { inMonth, solarText, monthControl, jalaliParts } from './calendar.js';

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
export function paymentEntries(records, month, filters = {}, allMonths = false) {
  return [
    ...records.filter(r => !r.deleted && r.kind === 'installment').map(r => ({...r, date:r.data.dueDate, paid:r.data.paid, amount:r.data.amount})),
    ...fixedExpenseEntries(records, month, filters,allMonths),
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
const selected = (c, entries) => c.financeType && c.financeType !== 'all' ? entries.filter(r => r.kind === c.financeType) : entries;
const defaultKind = (c, group) => financeGroups[group].some(([kind]) => kind === c.financeType) ? c.financeType : financeGroups[group][0][0];
const sum = entries => entries.reduce((total,r) => total+r.amount,0);
const empty = () => `<div class="panel empty"><p>${t('No items for this type.')}</p></div>`;

function paymentFilterForm(filters,c,icon) {
  const active=!c.paymentAll&&!!(filters.from||filters.to||filters.minAmount!==''||filters.maxAmount!==''||c.financeType&&c.financeType!=='all');
  const controls = `<div class="payment-filter-view-options"><button type="button" class="icon-button payment-filter-button${active?' has-filter':''}" data-payment-filter-toggle aria-controls="payment-filter-cards" aria-expanded="${!!c.paymentFilterOpen}" aria-label="${t('Filters')}" title="${t('Filters')}">${icon('filter')}</button><button type="button" class="icon-button payment-all-button" data-payment-all aria-pressed="${!!c.paymentAll}" aria-label="${t('All')}" title="${t('All')}">${icon('installments')}<span>${t('All')}</span></button></div>`;
  const content = `<div class="payment-filter-toolbar collection-filter-toolbar"><div class="payment-filter-actions" data-payment-filter-actions ${c.paymentFilterOpen?'':'hidden'}><button type="submit" form="payment-filter-cards" class="primary">${t('Search')}</button><button type="button" class="secondary" data-payment-reset>${t('Clear filters')}</button></div></div>
    <form class="payment-filter-panel" id="payment-filter-cards" data-payment-filters ${c.paymentFilterOpen?'':'hidden'}>
      <div class="payment-filter-cards">
        <fieldset><legend>${t('Month')} / ${t('Year')}</legend>${monthControl(c.month,'filterMonth')}</fieldset>
        <fieldset><legend>${t('Type')}</legend><label class="sr-only" for="payment-filter-type">${t('Type')}</label><select name="filterType" id="payment-filter-type"><option value="all">${t('All types')}</option>${financeGroups.installments.map(([kind,label])=>`<option value="${kind}" ${c.financeType===kind?'selected':''}>${t(label)}</option>`).join('')}</select></fieldset>
        <fieldset><legend>${t('Date')}</legend><div class="payment-filter-grid">${calendarFilterField('From date','from',filters.from)}${calendarFilterField('To date','to',filters.to)}</div></fieldset>
        <fieldset><legend>${t('Amount')}</legend><div class="payment-filter-grid"><label class="field">${t('Minimum amount (toman)')}<input name="minAmount" class="money-input" inputmode="numeric" value="${esc(filters.minAmount)}" placeholder="${t('No minimum')}"></label><label class="field">${t('Maximum amount (toman)')}<input name="maxAmount" class="money-input" inputmode="numeric" value="${esc(filters.maxAmount)}" placeholder="${t('No maximum')}"></label></div></fieldset>
      </div>
      <p role="alert" data-payment-filter-error></p>
    </form>`;
  return {controls,content};
}
export function paymentsPage(c, ui) {
  const {pageHeading, amountCard, icon, number, unit, actionButton:button} = ui;
  const filters={...emptyPaymentFilters(),...c.paymentFilters};
  const applied=c.paymentAll?emptyPaymentFilters():filters,view=c.paymentAll?{...c,financeType:'all'}:c;
  const matched=filterPayments(selected(view,paymentEntries(c.records,c.month,applied,!!c.paymentAll)),applied);
  const entries=c.paymentAll||filters.from||filters.to?matched:matched.filter(row=>inMonth(row.date,c.month));
  const unpaid=entries.filter(r=>!r.paid);
  const pages=Math.max(1,Math.ceil(entries.length/30)), page=Math.min(pages,Math.max(1,c.paymentPage || 1));

  const heading = pageHeading(c,'Installments and fixed expenses',defaultKind(view,'installments'),view.financeType && view.financeType !== 'all' ? null : 'New payment');
  const stats = view.financeType === 'monthlyExpense'
    ? `<div class="stats-grid">${amountCard(filters.from||filters.to?'Expected payments':'Expected this month',entries.reduce((s,r)=>s+r.data.amount,0),'featured')}${amountCard('Recorded payments',sum(entries.filter(r=>r.paid)))}${amountCard('Still to pay',sum(unpaid))}</div>`
    : `<div class="stats-grid">${amountCard('Total remaining',sum(unpaid),'featured')}${amountCard('Due this month',sum(unpaid.filter(r => inMonth(r.date,c.month))))}${amountCard('Overdue',sum(unpaid.filter(r => dueDays(r.date)<0)))}</div>`;
  const filter = paymentFilterForm(filters,c,icon);
  const paymentCell = (caption,content) => cell(caption,content,`class="payment-cell-${caption.toLowerCase().replaceAll(' ','-')}"`);
  const paymentButton = (action,label,attributes,paid) => `<button type="button" class="small-button payment-row-action${paid?' is-paid':''}" data-action="${action}" ${attributes} aria-label="${t(label)}" title="${t(label)}"><span class="payment-action-icon" aria-hidden="true">${icon('check')}</span><span class="payment-action-label">${t(label)}</span></button>`;
  const rows = entries.slice((page-1)*30,page*30).map(r => {
    const payment = r.kind === 'installment' ? paymentButton('paid',r.paid?'Mark unpaid':'Mark paid',`data-id="${r.id}"`,r.paid)
      : r.paid ? paymentButton('edit','View payment',`data-id="${r.payment.id}"`,true) : paymentButton('recurring-pay','Record payment',`data-id="${r.id}" data-month="${r.occurrenceMonth || ''}"`,false);
    const status=r.paid?'Paid':dueDays(r.date)<0?'Overdue':'Unpaid';
    const parts=jalaliParts(r.date), compactDate=[parts.year,parts.month,parts.day].map(value=>localizedNumber(value).replace(/[,٬]/g,'')).join('/');
    return `<tr class="installment-row ${r.paid?'paid':''}" data-finance-record="${r.id}" data-finance-type="${r.kind}" data-payment-status="${status}">${paymentCell('Title',`<div class="collection-name"><span class="asset-row-symbol">${icon(r.kind==='installment'?'installments':'monthlyExpenses')}</span><strong dir="auto">${title(c,r.data.title)}</strong></div>`)}${paymentCell('Type',typeBadge(r.kind))}${paymentCell('Due date',`<time class="payment-date-full" datetime="${r.date}">${solarText(r.date)}</time><time class="payment-date-compact" datetime="${r.date}" title="${solarText(r.date)}" dir="ltr">${compactDate}</time>`)}${paymentCell('Amount',`<span class="payment-row-amount" style="--payment-amount-length:${localizedNumber(r.amount).length}">${number(r.amount)}</span>`)}${paymentCell('Status',`<span class="collection-badge ${status==='Overdue'?'negative':r.paid?'positive':''}">${t(status)}</span>`)}${paymentCell('Actions',`<div class="row-actions">${payment}<button type="button" class="icon-button" data-action="edit" data-id="${r.id}" aria-label="${t('Edit')}">${icon('edit')}</button><button type="button" class="icon-button" data-action="delete" data-id="${r.id}" aria-label="${t('Delete')}">${icon('trash')}</button></div>`)}</tr>`;
  }).join('');
  return heading + stats + `<div class="toolbar">${button('push','Enable reminders','','secondary')}</div>` + collectionTable('Installments and fixed expenses',['Title','Type','Due date','Amount','Status','Actions'],rows,{headingActions:filter.controls,beforeTable:filter.content,className:'installment-list',empty:'No items for this type.'}) + `<nav class="payment-pagination" aria-label="${t('Pages')}"><button type="button" data-payment-page="${page-1}" ${page===1?'disabled':''}>${t('Previous')}</button><span>${localizedNumber(entries.length)} ${t('Results')} · ${localizedNumber(page)} / ${localizedNumber(pages)}</span><button type="button" data-payment-page="${page+1}" ${page===pages?'disabled':''}>${t('Next')}</button></nav>` + `${contextHelp(t('Fixed expenses repeat in the selected date range, or the selected month when no range is entered.'))}${contextHelp(t('Recording a payment creates an expense in the selected account. Reversing it removes that expense.'))}`;
}
