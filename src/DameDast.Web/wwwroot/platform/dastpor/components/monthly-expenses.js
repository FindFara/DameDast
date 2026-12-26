import { t } from "../../../i18n.js";
import { action } from "../../shared/widgets.js";
import { maybeFinanceChart, financeContext ,integerAmount } from "./shared/finance.js";

export default function render(c) {
const chart=maybeFinanceChart("monthly-expenses",c);if(chart!==null)return chart;
const data=financeContext(c);
const {sum}=data;
return `${integerAmount(sum("expense"), c)}<p>${action(t("Expense"), "expense")}</p>`;
}
