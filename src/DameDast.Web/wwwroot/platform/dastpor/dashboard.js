import { categories, dateText, escapeHtml as esc, today } from "../../finance.js";
import { monthLabel } from "../../calendar.js";
import { localizedNumber, t } from "../../i18n.js";
import { categoryInfo } from "../../planning.js";
import { accountAvatarMarkup } from "../../profile-menu.js";
import { bilingual as label } from "../shared/text.js";
import { financeShortcuts, attachFinanceShortcuts } from "./icons.js";
import { financeSettingsSections } from "./settings.js";
import { overviewData } from "./overview-data.js";
import { cashflowChart, incomeExpenseChart, expenseChart } from "./overview-charts.js";

const groups = [
  ["", "", [["moduleHome", "home", "Overview", "نمای کلی"]]],
  ["Financial management", "مدیریت مالی", [
    ["transactions", "transactions", "Transactions", "تراکنش‌ها"],
    ["accounts", "accounts", "Accounts", "حساب‌ها"],
    ["installments", "installments", "Installments", "اقساط"],
    ["budgets", "budgets", "Budgets", "بودجه‌بندی"],
  ]],
  ["Assets and planning", "دارایی و برنامه‌ریزی", [
    ["savings", "goals", "Financial goals", "اهداف مالی"],
    ["assets", "assets", "Investments", "سرمایه‌گذاری"],
    ["market", "market", "Market", "بازار"],
    ["reports", "reports", "Reports", "گزارش‌ها"],
  ]],
];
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

  navigation(page) {
    const { icon } = this.callbacks;
    const session = this.callbacks.session?.() || {};
    const navLink = (route, href, glyph, title, className = "") => `<a class="${className}" href="${href}" data-dastpor-page="${route}" ${page === route ? 'aria-current="page"' : ""}>${icon(glyph)}<span>${esc(title)}</span></a>`;
    const profile = `<a href="#profile" class="dastpor-profile" data-dastpor-page="financeProfile" ${page === "financeProfile" ? 'aria-current="page"' : ""}>${accountAvatarMarkup(session)}<span><strong dir="auto">${esc(session.name || label("Personal account", "حساب شخصی"))}</strong><small>${session.authenticated ? label("Your account", "حساب شما") : label("Guest", "مهمان")}</small></span></a>`;
    const settings = navLink("financeSettings", "#settings", "settings", t("Settings"), "dastpor-settings-entry");
    const back = `<a href="/" class="dastpor-back">${icon("home")}<span>${label("Back to workspace", "بازگشت به میز کار")}</span></a>`;
    const mainMenu = `${groups.map(([en, fa, links]) => `<div class="dastpor-nav-group">${en ? `<h2>${label(en, fa)}</h2>` : ""}${links.map(([route, glyph, english, persian]) => navLink(route, route === "moduleHome" ? "#home" : `#${route}`, glyph, label(english, persian))).join("")}</div>`).join("")}`;
    const utilities = `<div class="dastpor-nav-group dastpor-settings-links" data-dastpor-main-utilities><h2>${label("General", "عمومی")}</h2>${settings}${back}</div>`;
    const settingsMenu = `<div class="dastpor-nav-group"><h2>${t("Settings")}</h2>${financeSettingsSections.map(([id, glyph, title]) => `<a href="#settings/${id}" data-dastpor-page="financeSettings" data-dastpor-settings-section="${id}">${icon(glyph)}<span>${t(title)}</span></a>`).join("")}</div>`;
    const footer = `<div data-dastpor-menu-context="main">${profile}</div><div data-dastpor-menu-context="settings" hidden>${navLink("moduleHome", "#home", "arrow", label("Back", "بازگشت"), "dastpor-settings-back")}</div>`;
    return `<aside class="dastpor-sidebar" aria-label="${label("DastPor navigation", "منوی دست‌پر")}">
      <a class="dastpor-brand" href="#home"><i>${icon("wallet")}</i><span><strong>${label("DastPor", "دست‌پر")}</strong><small>${label("Your finances, at a glance", "دستیار مالی شما")}</small></span></a>
      <nav class="dastpor-side-navigation" aria-label="${label("Finance sections", "بخش‌های مالی")}">
        <div data-dastpor-menu-context="main">${mainMenu}</div>
        <div data-dastpor-menu-context="settings" hidden>${settingsMenu}</div>
        ${utilities}
      </nav>
      <div class="dastpor-sidebar-footer">${footer}</div>
    </aside>
    <nav class="dastpor-mobile-nav" aria-label="${label("Finance navigation", "منوی دست‌پر")}">
      ${[["moduleHome", "home", label("Overview", "نمای کلی")], ["transactions", "transactions", t("Transactions")], ["accounts", "accounts", t("Accounts")]].map(([route, glyph, title]) => navLink(route, route === "moduleHome" ? "#home" : `#${route}`, glyph, title)).join("")}
      <button type="button" data-dastpor-toggle="quick" aria-haspopup="dialog" aria-controls="dastpor-quick" aria-expanded="false">${icon("plus")}<span>${label("New entry", "ثبت تراکنش")}</span></button>
      <button type="button" data-dastpor-toggle="menu" aria-haspopup="dialog" aria-controls="dastpor-menu" aria-expanded="false">${icon("menu")}<span>${t("More")}</span></button>
    </nav>
    <dialog id="dastpor-menu" class="dastpor-dialog dastpor-mobile-menu"><header><h2>${t("Menu")}</h2><form method="dialog"><button class="icon-button" aria-label="${t("Close")}">${icon("close")}</button></form></header><nav><div data-dastpor-menu-context="main">${mainMenu}</div><div data-dastpor-menu-context="settings" hidden>${settingsMenu}</div>${utilities}<div class="dastpor-mobile-menu-footer">${footer}</div></nav></dialog>
    <dialog id="dastpor-quick" class="dastpor-dialog dastpor-quick"><header><h2>${label("Quick entry", "ثبت سریع")}</h2><form method="dialog"><button class="icon-button" aria-label="${t("Close")}">${icon("close")}</button></form></header>
      ${additions.map(([kind, glyph, en, fa]) => `<button type="button" data-dastpor-create="${kind}">${icon(glyph)}${label(en, fa)}</button>`).join("")}
    </dialog>`;
  }

  updateNavigation(root, page, section = "account") {
    if (!financeSettingsSections.some(([id]) => id === section)) section = "account";
    const context = page === "financeSettings" ? "settings" : "main";
    const nav = root.querySelector(".dastpor-side-navigation");
    const previous = nav?.dataset.context || "main";
    this.menuScroll ||= {};
    if (nav && previous !== context) this.menuScroll[previous] = nav.scrollTop;
    for (const menu of root.querySelectorAll("[data-dastpor-menu-context]")) menu.hidden = menu.dataset.dastporMenuContext !== context;
    for (const utilities of root.querySelectorAll("[data-dastpor-main-utilities]")) utilities.hidden = context === "settings";
    for (const link of root.querySelectorAll("[data-dastpor-page]")) {
      if (link.classList.contains("dastpor-settings-entry")) link.hidden = context === "settings";
      const active = link.dataset.dastporPage === page && (!link.dataset.dastporSettingsSection || link.dataset.dastporSettingsSection === section);
      if (active) link.setAttribute("aria-current", "page");
      else link.removeAttribute("aria-current");
    }
    if (nav) {
      nav.dataset.context = context;
      nav.setAttribute("aria-label", context === "settings" ? t("Settings") : label("Finance sections", "بخش‌های مالی"));
      if (previous !== context) nav.scrollTop = this.menuScroll[context] || 0;
    }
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
          <article class="dastpor-balance"><header><h2><a href="#accounts">${label("Total balance", "موجودی کل")}</a></h2><button type="button" class="icon-button" data-product-action="privacy" aria-pressed="${!c.amountsVisible}" aria-label="${c.amountsVisible ? label("Hide amounts", "پنهان‌کردن مبالغ") : label("Show amounts", "نمایش مبالغ")}">${icon(c.amountsVisible ? "eye" : "eyeOff")}</button></header>
            <a href="#accounts" class="dastpor-balance-value">${amount(data.balance)}<small>${t("toman")}</small></a>
            <div class="dastpor-balance-month"><a href="#transactions"><span>${label("Income this month", "درآمد این ماه")}</span><strong>${amount(data.income)}</strong></a><a href="#transactions"><span>${label("Expenses this month", "هزینهٔ این ماه")}</span><strong>${amount(data.expense)}</strong></a></div>
          </article>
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
    if (!control) {
      if (event.target.matches(".dastpor-dialog")) event.target.close();
      return;
    }
    const { dastporToggle, dastporCreate, dastporEntry } = control.dataset;
    if (dastporToggle) {
      const dialog = document.getElementById(`dastpor-${dastporToggle}`);
      dialog.showModal(); control.setAttribute("aria-expanded", "true");
      dialog.addEventListener("close", () => control.setAttribute("aria-expanded", "false"), { once: true });
    }
    if (control.closest(".dastpor-dialog") && !control.closest("form")) control.closest("dialog").close();
    if (dastporCreate) this.callbacks.financeEntry(dastporCreate, { date: today() });
    if (dastporEntry) this.callbacks.financeEntry("transaction", {}, dastporEntry);
  }
}
