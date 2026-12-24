import { escapeHtml as esc } from "../../finance.js";
import { bilingual } from "../shared/text.js";

// The eight custom finance illustrations belong exclusively to the module home.
const sections = [
  ["transactions", "transactions.svg", "Transactions", "تراکنش‌ها"],
  ["accounts", "accounts-hd.svg", "Accounts", "حساب‌ها"],
  ["installments", "Agsat.svg", "Installments", "اقساط"],
  ["savings", "Hadaf.svg", "Financial goals", "اهداف مالی"],
  ["budgets", "Bodje.svg", "Budgets", "بودجه‌بندی"],
  ["assets", "Sarmaye-gozari.svg", "Investments", "سرمایه‌گذاری"],
  ["market", "Bazar.svg", "Market", "بازار"],
  ["reports", "analytics-hd.svg", "Reports", "گزارش‌ها"],
];

export function financeShortcuts(pages) {
  return `<nav class="dastpor-shortcuts" aria-label="${bilingual("Finance sections", "بخش‌های مالی")}">
    ${sections.filter(([key]) => pages.includes(key)).map(([key, file, en, fa]) =>
      `<a href="#${key}">
        <span class="dastpor-shortcut-tile"><img src="/DastPor/icons/${file}" width="112" height="112" alt="" decoding="async"></span>
        <span class="dastpor-shortcut-label">${esc(bilingual(en, fa))}</span>
      </a>`).join("")}
  </nav>`;
}
