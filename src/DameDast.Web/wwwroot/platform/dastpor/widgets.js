import { financeChart, hasChart } from "./charts.js";
import { decimalText, assetEntries } from "../../assets.js";
import { assetDashboardTotals } from "../../asset-dashboard.js";
import { inMonth, monthOf } from "../../calendar.js";
import { dateText, escapeHtml as esc } from "../../finance.js";
import { localizedNumber, t } from "../../i18n.js";
import { action, amount, empty, link, list } from "../shared/widgets.js";
import { bilingual } from "../shared/text.js";

export function cashForAccount(account, movements) {
  let total = BigInt(account.data.openingBalance);
  for (const { data } of movements) {
    if (data.accountId === account.id) total += data.type === "income" ? BigInt(data.amount) : -BigInt(data.amount);
    if (data.type === "transfer" && data.destinationId === account.id) total += BigInt(data.amount);
  }
  return total;
}

const integerAmount = (value, c) => amount(localizedNumber(value), c.amountsVisible);
const assetAmount = (value, c) => amount(decimalText(value, 2), c.amountsVisible);
const rows = records => [...records].sort((a, b) => b.data.date?.localeCompare(a.data.date));

export function financeWidgets(key, c) {
  if(hasChart("dastpor."+key) && (key.startsWith("year-") || key==="category-expenses" || c.widgetConfiguration?.chartType)) return financeChart(key,c);
  const kind = name => c.records.filter(record => record.kind === name);
  const transactions = kind("transaction");
  const accounts = kind("account");
  const currentMonth = monthOf(c.today);
  const month = transactions.filter(record => inMonth(record.data.date, currentMonth));
  const sum = type => month.filter(record => record.data.type === type).reduce((total, record) => total + BigInt(record.data.amount), 0n);
  const outstanding = kind("installment").filter(record => !record.data.paid);
  switch (key) {
    case "net-worth":
    case "investments": {
      const assets = assetEntries(c.records, c.connectedSnapshots || [], c.marketData || {}, new Date(c.now));
      const tracked = c.records.filter(row => row.kind === "locked" && !row.data.released || row.kind === "receivable")
        .map(row => ({ ...row, amount: row.kind === "receivable" ? row.data.amount - row.data.returned : row.data.amount }));
      const summary = assetDashboardTotals(assets, tracked);
      const cash = accounts.reduce((total, account) => total + cashForAccount(account, transactions), 0n) * 100n;
      const debt = outstanding.reduce((total, row) => total + BigInt(row.data.amount), 0n) * 100n;
      const latest = assets.map(asset => asset.asOf).filter(Boolean).sort().at(-1);
      return key === "net-worth"
        ? `${assetAmount(cash + summary.total - debt, c)}<p>${bilingual("Recorded assets minus unpaid installments", "دارایی‌های ثبت‌شده منهای اقساط پرداخت‌نشده")}</p>${link(t("Reports"), "reports")}`
        : `${summary.valued ? assetAmount(summary.holdings, c) : empty()}${latest ? `<p>${bilingual("Last valuation", "آخرین ارزش‌گذاری")} · ${dateText(latest.slice(0, 10), true)}</p>` : ""}${action(t("Add asset"), "assetPosition")}`;
    }
    case "accounts":
      return `${accounts.length ? `<ul class="widget-list">${accounts.slice(0, 4).map(account => `<li><span dir="auto">${esc(account.data.name)}</span><span>${integerAmount(cashForAccount(account, transactions), c)}</span></li>`).join("")}</ul>` : empty()}${action(t("New account"), "account")} ${action(bilingual("Quick entry", "ثبت سریع"), "finance-quick")}`;
    case "monthly-income": return `${integerAmount(sum("income"), c)}<p>${action(t("Income"), "income")}</p>`;
    case "monthly-expenses": return `${integerAmount(sum("expense"), c)}<p>${action(t("Expense"), "expense")}</p>`;
    case "cash-flow": {
      const income = sum("income"), expense = sum("expense"), maximum = income > expense ? income : expense;
      return `${integerAmount(income - expense, c)}${maximum && c.amountsVisible ? `<div class="cashflow-bars"><label>${t("Income")}<progress max="100" value="${income * 100n / maximum}"></progress></label><label>${t("Expense")}<progress max="100" value="${expense * 100n / maximum}"></progress></label></div>` : ""}`;
    }
    case "installments":
      return list(outstanding.sort((a, b) => a.data.dueDate.localeCompare(b.data.dueDate)), row => `${row.data.title} · ${dateText(row.data.dueDate)}`) + action(t("New installment"), "installment");
    case "budget": {
      const budgets = kind("budget").filter(row => row.data.fixed || row.data.month === currentMonth || row.data.calendar === "gregory" && row.data.month === c.today.slice(0, 7));
      return (budgets.length ? `<ul class="widget-list">${budgets.slice(0, 3).map(row => {
        const used = month.filter(item => item.data.type === "expense" && item.data.category === row.data.category).reduce((total, item) => total + BigInt(item.data.amount), 0n);
        return `<li><span>${esc(t(row.data.category))}</span>${c.amountsVisible ? `<progress max="${row.data.limit}" value="${used}"></progress>` : ""}</li>`;
      }).join("")}</ul>` : empty()) + link(t("Budgets"), "budgets");
    }
    case "recent-transactions":
      return list(rows(transactions), item => item.data.note || t(item.data.category)) + link(t("Transactions"), "transactions");
    case "savings-goals":
      return list(kind("goal")) + link(t("Savings goals"), "savings");
    default: return "";
  }
}
