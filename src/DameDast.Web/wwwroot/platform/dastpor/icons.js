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

export function financeHome(definition) {
  const route = esc(definition.route);
  return `<section class="dastpor-home" aria-label="${bilingual("DastPor home", "خانه دست‌پر")}">
    <nav class="dastpor-home-grid" aria-label="${bilingual("Finance sections", "بخش‌های مالی")}">
      ${sections.filter(([key]) => definition.pages.includes(key)).map(([key, file, en, fa]) =>
        `<a class="dastpor-home-tile" href="${route}#${key}">
          <img src="/DastPor/icons/${file}" width="112" height="112" alt="" decoding="async">
          <span>${esc(bilingual(en, fa))}</span>
        </a>`).join("")}
    </nav>
    <div class="dastpor-home-actions">
      <a class="platform-button" href="${route}#workspace">${bilingual("Widget workspace", "میز کار ویجت‌ها")}</a>
      <a class="platform-button" href="/">${bilingual("Back to DemDast", "بازگشت به دم‌دست")}</a>
    </div>
  </section>`;
}
