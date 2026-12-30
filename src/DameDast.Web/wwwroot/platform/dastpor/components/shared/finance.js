import { financeChart, hasChart } from "../../charts.js";
import { decimalText, assetEntries } from "../../../../assets.js";
import { assetDashboardTotals } from "../../../../asset-dashboard.js";
import { inMonth, monthOf } from "../../../../calendar.js";
import { localizedNumber } from "../../../../i18n.js";
import { amount } from "../../../shared/widgets.js";

export function cashForAccount(account, movements) {
  let total = BigInt(account.data.openingBalance);
  for (const { data } of movements) {
    if (data.accountId === account.id) total += data.type === "income" ? BigInt(data.amount) : -BigInt(data.amount);
    if (data.type === "transfer" && data.destinationId === account.id) total += BigInt(data.amount);
  }
  return total;
}

export const integerAmount = (value, c) => amount(localizedNumber(value), c.amountsVisible);
export const assetAmount = (value, c) => amount(localizedNumber(decimalText(value, 2), 2), c.amountsVisible);
export const rows = records => [...records].sort((a, b) => b.data.date?.localeCompare(a.data.date));


export function financeContext(c) {
  const kind = name => c.records.filter(record => record.kind === name);
  const transactions = kind("transaction");
  const accounts = kind("account");
  const currentMonth = monthOf(c.today);
  const month = transactions.filter(record => inMonth(record.data.date, currentMonth));
  const sum = type => month.filter(record => record.data.type === type).reduce((total, record) => total + BigInt(record.data.amount), 0n);
  const outstanding = kind("installment").filter(record => !record.data.paid);

return {kind,transactions,accounts,currentMonth,month,sum,outstanding};
}
export function assetSummary(c,{accounts,transactions,outstanding}) {
const assets = assetEntries(c.records, c.connectedSnapshots || [], c.marketData || {}, new Date(c.now));
      const tracked = c.records.filter(row => row.kind === "locked" && !row.data.released || row.kind === "receivable")
        .map(row => ({ ...row, amount: row.kind === "receivable" ? row.data.amount - row.data.returned : row.data.amount }));
      const summary = assetDashboardTotals(assets, tracked);
      const cash = accounts.reduce((total, account) => total + cashForAccount(account, transactions), 0n) * 100n;
      const debt = outstanding.reduce((total, row) => total + BigInt(row.data.amount), 0n) * 100n;
      const latest = assets.map(asset => asset.asOf).filter(Boolean).sort().at(-1);

return {summary,cash,debt,latest};
}
export function maybeFinanceChart(key,c) {
 if(hasChart("dastpor."+key) && (key.startsWith("year-") || key==="category-expenses" || c.widgetConfiguration?.chartType))return financeChart(key,c);
 return null;
}
