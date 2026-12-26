import { escapeHtml as esc } from "../../../finance.js";
import { t } from "../../../i18n.js";
import { action, empty, list } from "../../shared/widgets.js";
import { bilingual } from "../../shared/text.js";
import { maybeFinanceChart, financeContext ,integerAmount, cashForAccount } from "./shared/finance.js";

export default function render(c) {
const chart=maybeFinanceChart("accounts",c);if(chart!==null)return chart;
const data=financeContext(c);
const {transactions,accounts}=data;
return `${accounts.length ? `<ul class="widget-list">${accounts.slice(0, 4).map(account => `<li><span dir="auto">${esc(account.data.name)}</span><span>${integerAmount(cashForAccount(account, transactions), c)}</span></li>`).join("")}</ul>` : empty()}${action(t("New account"), "account")} ${action(bilingual("Quick entry", "ثبت سریع"), "finance-quick")}`;
}
