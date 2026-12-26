import { categories, dateText, escapeHtml as esc, today } from "../../finance.js";
import { monthLabel } from "../../calendar.js";
import { localizedNumber, t } from "../../i18n.js";
import { categoryInfo } from "../../planning.js";
import { bilingual as label } from "../shared/text.js";
import { financeShortcuts, attachFinanceShortcuts } from "./icons.js";
import { overviewData } from "./overview-data.js";
import { cashflowChart, incomeExpenseChart, expenseChart } from "./overview-charts.js";

const additions = [
  ["expense", "expense", "New expense", "خرج جدید"],
  ["income", "income", "New income", "درآمد جدید"],
  ["transfer", "transactions", "Transfer", "انتقال"],
  ["receivable", "receivables", "New loan", "وام یا طلب جدید"],
  ["monthlyExpense", "refresh", "Recurring payment", "پرداخت دوره‌ای"],
  ["budget", "budgets", "New budget", "بودجهٔ جدید"],
  ["account", "accounts", "New account", "حساب جدید"],
];
const categoryIcons = { Transport: "car", Shopping: "shopping", "Food & drinks": "food", Salary: "income", Home: "home" };

export class DastporDashboard {
  constructor(callbacks) { this.callbacks = callbacks; }

  deactivate() { this.detachShortcuts?.(); this.detachShortcuts = null; }

  quickMenu() {
    const { icon } = this.callbacks;
    return `<dialog id="module-quick" class="module-dialog module-quick"><header><h2>${label("Quick entry", "ثبت سریع")}</h2><form method="dialog"><button class="icon-button" aria-label="${t("Close")}">${icon("close")}</button></form></header>
      ${additions.map(([kind, glyph, en, fa]) => `<button type="button" data-dastpor-create="${kind}">${icon(glyph)}${label(en, fa)}</button>`).join("")}
    </dialog>`;
  }

  render(root, c, pages) {
    const { icon } = this.callbacks;
    const date = c.today || today();
    const data = overviewData(c.records, date);
    const amount = value => c.amountsVisible ? `<bdi>${esc(localizedNumber(value))}</bdi>` : `<span aria-label="${label("Hidden amount", "مبلغ پنهان")}">••••••</span>`;
    const categoryName = category => { const item = categoryInfo(c.records, categories, category); return item.builtin ? t(item.name) : item.name; };
    const byDate = new Map();
    for (const row of data.activities) {
      const entries = byDate.get(row.data.date) || [];
      entries.push(row); byDate.set(row.data.date, entries);
    }
    root.innerHTML = `<section class="dastpor-dashboard">
      <div class="dastpor-dashboard-content">
        <header class="dastpor-heading"><div><h1>${label("Overview", "نمای کلی")}</h1><p>${label("A summary of your finances", "خلاصهٔ وضعیت مالی شما")}</p></div>
          <div class="dastpor-heading-tools"><span class="dastpor-period">${icon("calendar")}<span>${esc(monthLabel(data.month))}</span></span><button type="button" class="primary" data-dastpor-create="expense">${icon("plus")}${label("New transaction", "ثبت تراکنش")}</button></div>
        </header>
        ${financeShortcuts(pages)}
        <div class="dastpor-overview-grid">
          <section class="dastpor-balance-summary" aria-label="${label("Financial summary", "خلاصهٔ مالی")}">
            <article class="dastpor-balance"><header><h2><a href="#accounts">${label("Total balance", "موجودی کل")}</a></h2><button type="button" class="icon-button" data-product-action="privacy" aria-pressed="${!c.amountsVisible}" aria-label="${c.amountsVisible ? label("Hide amounts", "پنهان‌کردن مبالغ") : label("Show amounts", "نمایش مبالغ")}">${icon(c.amountsVisible ? "eye" : "eyeOff")}</button></header>
              <a href="#accounts" class="dastpor-balance-value">${amount(data.balance)}<small>${t("toman")}</small></a>
            </article>
            <div class="dastpor-balance-month">
              <article class="dastpor-balance-stat" data-balance-stat="income"><a href="#transactions"><span>${icon("income")}${label("Income this month", "درآمد این ماه")}</span><strong>${amount(data.income)}</strong><small>${t("toman")}</small></a></article>
              <article class="dastpor-balance-stat" data-balance-stat="expense"><a href="#transactions"><span>${icon("expense")}${label("Expenses this month", "خرج این ماه")}</span><strong>${amount(data.expense)}</strong><small>${t("toman")}</small></a></article>
            </div>
          </section>
          <article class="dastpor-chart-card"><header><h2>${label("Cash flow", "جریان نقدی")}</h2><span>${label("Last 6 months", "۶ ماه اخیر")}</span></header>${cashflowChart(data.months, c.amountsVisible)}</article>
          <article class="dastpor-chart-card"><header><h2>${label("Income and expenses", "درآمد و هزینه")}</h2><div class="dastpor-series-legend"><span><i></i>${t("Income")}</span><span><i></i>${t("Expense")}</span></div></header>${incomeExpenseChart(data.months, c.amountsVisible)}</article>
          <article class="dastpor-chart-card"><header><h2>${label("Expense breakdown", "تفکیک هزینه‌ها")}</h2><span>${esc(monthLabel(data.month))}</span></header>${expenseChart(data.breakdown, c.amountsVisible, categoryName)}</article>
        </div>
      </div>
      <aside class="dastpor-activity" aria-label="${label("Recent activities", "فعالیت‌های اخیر")}"><header><h2>${label("Recent activities", "فعالیت‌های اخیر")}</h2><a href="#transactions">${t("View all")}</a></header>
        <div class="dastpor-activity-feed">${byDate.size ? [...byDate].map(([day, entries]) => `<section><h3>${day === date ? label("Today", "امروز") : esc(dateText(day))}</h3><ul>${entries.map(row => {
          const { type, note, accountId, destinationId, installmentId, category } = row.data;
          const account = data.accounts.find(item => item.id === accountId)?.data.name || "";
          const destination = type === "transfer" ? data.accounts.find(item => item.id === destinationId)?.data.name : "";
          const title = note || (type === "transfer" ? t("Transfer") : categoryName(category));
          const glyph = installmentId ? "installments" : type === "transfer" ? "transactions" : type === "income" ? "income" : categoryIcons[category] || "expense";
          return `<li data-tone="${esc(type)}"><i>${icon(glyph)}</i><button type="button" class="dastpor-entry" data-dastpor-entry="${esc(row.id)}"><strong dir="auto">${esc(title)}</strong><small dir="auto">${esc([account, destination].filter(Boolean).join(" ← "))}${installmentId ? " · " + label("Installment payment", "پرداخت قسط") : ""}</small></button><b class="dastpor-activity-amount">${c.amountsVisible ? type === "income" ? "+" : type === "expense" ? "−" : "" : ""}${amount(row.data.amount)}</b></li>`;
        }).join("")}</ul></section>`).join("") : `<div class="dastpor-empty">${icon("transactions")}<p>${label("No activity yet. Add your first transaction.", "هنوز فعالیتی ثبت نشده است. اولین تراکنش را اضافه کنید.")}</p><button type="button" class="text-button" data-dastpor-create="expense">${label("New transaction", "ثبت تراکنش")}</button></div>`}</div><footer>${label("Amounts in toman", "مبالغ به تومان")}</footer>
      </aside>
    </section>`;
    this.detachShortcuts?.();
    this.detachShortcuts = attachFinanceShortcuts(root);
  }

  handle(event) {
    const control = event.target.closest("button, a");
    if (!control) return;
    const { dastporCreate, dastporEntry } = control.dataset;
    if (dastporCreate) this.callbacks.financeEntry(dastporCreate, { date: today() });
    if (dastporEntry) this.callbacks.financeEntry("transaction", {}, dastporEntry);
  }
}
