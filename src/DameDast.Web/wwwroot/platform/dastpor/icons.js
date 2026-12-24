// The finance section artwork is shared by navigation and its corresponding widgets.
const sectionIcons = Object.freeze({
  accounts: "accounts-hd.svg",
  transactions: "transactions.svg",
  installments: "Agsat.svg",
  savings: "Hadaf.svg",
  budgets: "Bodje.svg",
  assets: "Sarmaye-gozari.svg",
  market: "Bazar.svg",
  reports: "analytics-hd.svg",
});

const widgetSections = Object.freeze({
  "net-worth": "accounts",
  accounts: "accounts",
  investments: "assets",
  "monthly-income": "transactions",
  "monthly-expenses": "transactions",
  "recent-transactions": "transactions",
  installments: "installments",
  budget: "budgets",
  "savings-goals": "savings",
  "cash-flow": "reports",
  "year-income": "reports",
  "year-expenses": "reports",
  "year-balance": "reports",
  "category-expenses": "reports",
});

export function financeSectionIcon(section, fallback) {
  if (!Object.hasOwn(sectionIcons, section)) return fallback(section);
  return `<img class="dastpor-section-icon" src="/DastPor/icons/${sectionIcons[section]}" width="18" height="18" alt="" aria-hidden="true" loading="lazy" decoding="async">`;
}

export function financeWidgetIcon(definition, fallback) {
  const key = definition.key;
  if (!key.startsWith("dastpor.")) return fallback(definition.icon);
  const section = widgetSections[key.slice("dastpor.".length)];
  return section ? financeSectionIcon(section, fallback) : fallback(definition.icon);
}
