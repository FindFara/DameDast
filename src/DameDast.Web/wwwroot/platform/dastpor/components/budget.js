import { escapeHtml as esc } from "../../../finance.js";
import { t } from "../../../i18n.js";
import { amount, empty, link, list } from "../../shared/widgets.js";
import { maybeFinanceChart, financeContext } from "./shared/finance.js";

export default function render(c) {
const chart=maybeFinanceChart("budget",c);if(chart!==null)return chart;
const data=financeContext(c);
const {kind,currentMonth,month}=data;
const budgets = kind("budget").filter(row => row.data.fixed || row.data.month === currentMonth || row.data.calendar === "gregory" && row.data.month === c.today.slice(0, 7));
      return (budgets.length ? `<ul class="widget-list">${budgets.slice(0, 3).map(row => {
        const used = month.filter(item => item.data.type === "expense" && item.data.category === row.data.category).reduce((total, item) => total + BigInt(item.data.amount), 0n);
        return `<li><span>${esc(t(row.data.category))}</span>${c.amountsVisible ? `<progress max="${row.data.limit}" value="${used}"></progress>` : ""}</li>`;
      }).join("")}</ul>` : empty()) + link(t("Budgets"), "budgets");
}
