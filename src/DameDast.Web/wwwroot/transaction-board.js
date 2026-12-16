import {cell,tableMarkup} from './collection-ui.js';
import {amountText} from './privacy.js';
import { money, dateText } from "./finance.js";
import { t } from "./i18n.js";
import { plainNumeric } from "./number-inputs.js";
import { monthBounds, monthOf } from "./calendar.js";
import { shiftDay, shiftCalendarMonth } from "./planner.js";

export function thisMonthTransactionFilters(date, calendar) {
  const start = date.slice(0, 7) + "-01";
  const range = calendar === "gregory"
    ? { start, end: shiftCalendarMonth(start, 1, calendar) }
    : monthBounds(monthOf(date));
  return { dateFrom: range.start, dateTo: shiftDay(range.end, -1) };
}

export function normalizeTransactionFilters(values = {}) {
  const filters = Object.fromEntries(["search", "type", "group", "minAmount", "maxAmount", "dateFrom", "dateTo"].map(key => [key, String(values[key] || "").trim()]));
  filters.sort = ["date-desc", "date-asc", "amount-desc", "amount-asc"].includes(values.sort) ? values.sort : "date-desc";
  for (const field of ["minAmount", "maxAmount"]) if (filters[field]) {
    filters[field] = plainNumeric(filters[field]);
    if (!/^\d+(?:\.\d+)?$/.test(filters[field]) || !Number.isFinite(Number(filters[field]))) throw Error("Enter a valid amount range.");
  }
  if (filters.minAmount && filters.maxAmount && Number(filters.minAmount) > Number(filters.maxAmount)) throw Error("Minimum amount must not exceed maximum amount.");
  if (filters.dateFrom && filters.dateTo && filters.dateFrom > filters.dateTo) throw Error("Start date must not follow end date.");
  return filters;
}
export function filterTransactions(records, filters = {}, searchText = record => `${record.data.note || ""} ${record.data.category || ""}`) {
  const query = (filters.search || "").toLowerCase();
  return records.filter(record => !record.deleted && record.kind === "transaction")
    .filter(({data}) => (!filters.type || data.type === filters.type) && (!filters.group || (filters.group === "__uncategorized" ? !data.category : data.category === filters.group))
      && (!filters.minAmount || data.amount >= Number(filters.minAmount)) && (!filters.maxAmount || data.amount <= Number(filters.maxAmount))
      && (!filters.dateFrom || data.date >= filters.dateFrom) && (!filters.dateTo || data.date <= filters.dateTo))
    .filter(record => !query || searchText(record).toLowerCase().includes(query))
    .sort((a,b)=> {
      const byDate = b.data.date.localeCompare(a.data.date);
      if (filters.sort === "amount-desc") return b.data.amount - a.data.amount || byDate;
      if (filters.sort === "amount-asc") return a.data.amount - b.data.amount || byDate;
      return filters.sort === "date-asc" ? -byDate : byDate;
    });
}
export function transactionBoard(c,records,{icon,categoryTitle,accountName,dataText,compact=false}) {
  const transactionCell = (caption, content) => cell(caption, content, `class="transaction-cell-${caption.toLowerCase()}"`);
  const headers=compact?['Transaction','Account','Date','Amount']:['Transaction','Account','Category','Type','Date','Amount','Actions'];
  const rows=records.map(record=>{const d=record.data,type=t(d.lockedAssetId?'Asset release':{income:'Income',expense:'Expense',transfer:'Transfer'}[d.type]);
    return `<tr class="transaction-row" data-transaction-id="${record.id}">${transactionCell('Transaction',`<strong dir="auto">${dataText(c,d.note||categoryTitle(c,d.category))}</strong>`)}${transactionCell('Account',`<span dir="auto">${dataText(c,accountName(c,d.accountId))}${d.destinationId?` ← ${dataText(c,accountName(c,d.destinationId))}`:''}</span>`)}${compact?'':transactionCell('Category',dataText(c,categoryTitle(c,d.category)))+transactionCell('Type',`<span class="collection-badge">${type}</span>`)}${transactionCell('Date',`<time datetime="${d.date}">${dateText(d.date)}</time>`)}${transactionCell('Amount',`<bdi style="--transaction-amount-length:${amountText(d.amount,c).length+1}" class="${d.type==='income'||d.lockedAssetId?'positive':d.type==='expense'?'negative':''}" dir="ltr">${d.type==='income'||d.lockedAssetId?'+':d.type==='expense'?'−':''}${amountText(d.amount,c)}</bdi>`)}${compact?'':transactionCell('Actions',d.lockedAssetId?`<span class="muted">${t('Asset release')}</span>`:`<div class="row-actions">${d.type==='transfer'&&!d.assetPositionId?'':`<button type="button" class="icon-button" data-action="edit" data-id="${record.id}" aria-label="${t('Edit')}">${icon('edit')}</button>`}<button type="button" class="icon-button" data-action="delete" data-id="${record.id}" aria-label="${t('Delete')}">${icon('trash')}</button></div>`)}</tr>`;
  }).join('');
  return `<div class="transaction-board" role="region" aria-label="${t('Transactions')}"><small class="asset-table-unit collection-currency">${t("Amounts in toman")}</small>${tableMarkup(headers,rows,{empty:'No transactions',className:`transaction-table${compact?' transaction-table-compact':''}`})}</div>`;
}
