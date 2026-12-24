import { categories, escapeHtml as esc, today } from "../../finance.js";
import { localizedNumber, t } from "../../i18n.js";
import { categoryInfo, categoryList } from "../../planning.js";
import { bilingual as label } from "../shared/text.js";
import { financeShortcuts } from "./icons.js";
import { cashForAccount } from "./widgets.js";

const tabs = [
  ["workspace", "home", "Home", "دخل‌وخرج"],
  ["transactions", "transactions", "Transactions", "تراکنش‌ها"],
  ["accounts", "accounts", "Accounts", "حساب‌ها"],
  ["reports", "reports", "Reports", "آمار"],
];

const dockTabs = [
  ...tabs.filter(([route]) => route !== "accounts"),
  ["financeSettings", "settings", "Settings", "تنظیمات"],
];

const additions = [
  ["expense", "expense", "New expense", "خرج جدید"],
  ["income", "income", "New income", "درآمد جدید"],
  ["receivable", "receivables", "New loan", "وام یا طلب جدید"],
  ["monthlyExpense", "refresh", "Recurring payment", "پرداخت دوره‌ای"],
  ["budget", "budgets", "New budget", "برنامه‌ریزی خرج"],
  ["account", "accounts", "New account", "حساب جدید"],
];

const categoryIcons = { Transport: "car", Shopping: "shopping", "Food & drinks": "food", Salary: "wallet", "Other income": "income" };
const featuredCategories = Object.keys(categoryIcons);
const total = rows => rows.reduce((sum, row) => sum + BigInt(row.data.amount), 0n);

export class DastporDashboard {
  categoriesOpen = false;

  constructor(callbacks) {
    this.callbacks = callbacks;
  }

  navigation(page) {
    const { icon } = this.callbacks;
    const activePage = page === "moduleHome" ? "workspace" : page;
    const quickTitle = label("Quick entry", "ثبت سریع");
    return `<div class="workspace-dock-shell dastpor-dock-shell">
      <nav class="workspace-dock dastpor-dock" aria-label="${label("Finance navigation", "منوی دست‌پر")}">
        ${dockTabs.map(([route, glyph, english, persian]) =>
          `<a href="#${route === "workspace" ? "home" : route}" ${route === activePage ? 'aria-current="page"' : ""}>${icon(glyph)}<span>${esc(label(english, persian))}</span></a>`).join("")}
        <button type="button" class="dastpor-quick-trigger" data-dastpor-toggle="quick" aria-haspopup="dialog" aria-controls="dastpor-quick" aria-expanded="false" aria-label="${quickTitle}">${icon("plus")}</button>
      </nav>
    </div>
    <dialog id="dastpor-quick" class="dastpor-dialog dastpor-quick">
      <header><h2>${label("Quick entry", "ثبت سریع")}</h2><form method="dialog"><button aria-label="${t("Close")}">${icon("close")}</button></form></header>
      ${additions.map(([kind, glyph, english, persian]) => `<button type="button" data-dastpor-create="${kind}" data-tone="${kind}"><i>${icon(glyph)}</i>${label(english, persian)}</button>`).join("")}
    </dialog>`;
  }

  render(root, c, pages) {
    const { icon } = this.callbacks;
    const accounts = c.records.filter(row => row.kind === "account");
    const movements = c.records.filter(row => row.kind === "transaction");
    const date = today();
    const entries = movements.filter(row => row.data.date === date);
    const balance = accounts.reduce((sum, account) => sum + cashForAccount(account, movements), 0n);
    const income = total(entries.filter(row => row.data.type === "income"));
    const expense = total(entries.filter(row => row.data.type === "expense"));
    const due = c.records.filter(row => row.kind === "installment" && !row.data.paid && row.data.dueDate <= date).length;
    const amount = value => c.amountsVisible ? `<bdi>${esc(localizedNumber(value))}</bdi> <small>${t("toman")}</small>` : `<span aria-label="${label("Hidden amount", "مبلغ پنهان")}">••••••</span>`;
    const categoryLabel = item => esc(item.builtin ? t(item.name) : item.name);
    const metrics = [
      ["income", t("Income"), amount(income), "transactions"],
      ["expense", t("Expense"), amount(expense), "transactions"],
      ["installments", label("Due payments", "سررسید"), localizedNumber(due), "installments"],
    ];
    root.innerHTML = `<section class="dastpor-dashboard">
      <header class="dastpor-heading">
        <h1>${label("DastPor", "دست‌پر")}</h1>
        <div class="dastpor-heading-tools">
          <a href="#accounts" aria-label="${t("Accounts")}">${icon("wallet")}</a>
          <button type="button" data-dastpor-categories aria-pressed="${this.categoriesOpen}" aria-label="${label("Categories", "دسته‌بندی‌ها")}">${icon("category")}</button>
        </div>
      </header>
      <article class="dastpor-balance">
        <a class="dastpor-balance-link" href="#accounts">
          <span class="dastpor-balance-title"><i>${icon("accounts")}</i>${label("Total balance", "موجودی کل")}</span>
          <small>${localizedNumber(accounts.length)} ${label("accounts", "حساب")}</small>
          <strong>${amount(balance)}</strong>
        </a>
        <button type="button" data-product-action="privacy" aria-label="${c.amountsVisible ? label("Hide amounts", "پنهان‌کردن مبالغ") : label("Show amounts", "نمایش مبالغ")}">${icon(c.amountsVisible ? "eyeOff" : "eye")}</button>
      </article>
      <div class="dastpor-metrics">${metrics.map(([glyph, title, value, route]) => `<a href="#${route}" data-tone="${glyph}"><span>${title}<i>${icon(glyph)}</i></span><strong>${value}</strong></a>`).join("")}</div>
      ${financeShortcuts(pages)}
      <div class="dastpor-activity">${this.categoriesOpen
        ? `<ul class="dastpor-rows">${categoryList(c.records, categories).filter(item => !item.builtin || featuredCategories.includes(item.id)).map(item => {
          const type = ["Salary", "Other income"].includes(item.id) ? "income" : "expense";
          const title = categoryLabel(item);
          return `<li data-tone="${type}"><i>${icon(categoryIcons[item.id] || "category")}</i><span dir="auto">${title}</span><strong>${amount(total(entries.filter(row => row.data.category === item.id && row.data.type === type)))}</strong><button type="button" aria-label="${t("Create")} · ${title}" data-dastpor-create="${type}" data-dastpor-category="${esc(item.id)}">${icon("plus")}</button></li>`;
        }).join("")}</ul><button type="button" class="dastpor-new-category" data-dastpor-create="category">${icon("plus")}${label("Add category", "افزودن دستهٔ جدید")}</button>`
        : entries.length ? `<ul class="dastpor-rows">${entries.map(row => {
          const item = categoryInfo(c.records, categories, row.data.category);
          return `<li data-tone="${esc(row.data.type)}"><i>${icon(categoryIcons[item.id] || "transactions")}</i><button type="button" class="dastpor-entry" data-dastpor-entry="${esc(row.id)}" dir="auto">${row.data.note ? esc(row.data.note) : row.data.type === "transfer" ? t("Transfer") : categoryLabel(item)}</button><strong>${amount(row.data.amount)}</strong></li>`;
        }).join("")}</ul>` : `<div class="dastpor-empty"><i>${icon("wallet")}</i><p>${label("No transactions for this day.", "برای این روز تراکنشی ثبت نشده است.")}</p></div>`}</div>
    </section>`;
  }

  renderSettings(root) {
    const { icon } = this.callbacks;
    root.innerHTML = `<section class="dastpor-settings">
      <header class="dastpor-heading">
        <h2>${label("DastPor settings", "تنظیمات دست‌پر")}</h2>
      </header>
      <nav class="dastpor-settings-menu" aria-label="${t("Settings")}">
        <a href="#accounts"><i>${icon("accounts")}</i><span>${label("Manage accounts", "مدیریت حساب‌ها")}</span></a>
        <a href="#budgets"><i>${icon("budgets")}</i><span>${label("Budgets and categories", "بودجه‌ها و دسته‌بندی‌ها")}</span></a>
        <a href="#installments"><i>${icon("installments")}</i><span>${label("Recurring payments and installments", "پرداخت‌های دوره‌ای و اقساط")}</span></a>
        <a href="#savings"><i>${icon("goals")}</i><span>${label("Savings goals", "هدف‌های پس‌انداز")}</span></a>
      </nav>
    </section>`;
  }

  handle(event) {
    const control = event.target.closest("button, a");
    if (!control) {
      if (event.target.matches(".dastpor-dialog")) event.target.close();
      return;
    }
    const { dastporToggle, dastporCreate, dastporCategory, dastporEntry } = control.dataset;
    if (dastporToggle) {
      const dialog = document.getElementById(`dastpor-${dastporToggle}`);
      dialog.showModal();
      control.setAttribute("aria-expanded", "true");
      dialog.addEventListener("close", () => control.setAttribute("aria-expanded", "false"), { once: true });
    }
    if (control.matches("[data-dastpor-create]")) control.closest(".dastpor-dialog")?.close();
    if (dastporCreate) this.callbacks.financeEntry(dastporCreate, { date: today(), category: dastporCategory });
    if (dastporEntry) this.callbacks.financeEntry("transaction", {}, dastporEntry);
    if (control.hasAttribute("data-dastpor-categories")) {
      this.categoriesOpen = !this.categoriesOpen;
      this.callbacks.render();
      document.querySelector("[data-dastpor-categories]")?.focus({ preventScroll: true });
    }
  }
}
