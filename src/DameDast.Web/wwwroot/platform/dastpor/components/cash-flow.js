import { t } from "../../../i18n.js";
import { maybeFinanceChart, financeContext ,integerAmount } from "./shared/finance.js";

export default function render(c) {
const chart=maybeFinanceChart("cash-flow",c);if(chart!==null)return chart;
const data=financeContext(c);
const {sum}=data;
const income = sum("income"), expense = sum("expense"), maximum = income > expense ? income : expense;
      return `${integerAmount(income - expense, c)}${maximum && c.amountsVisible ? `<div class="cashflow-bars"><label>${t("Income")}<progress max="100" value="${income * 100n / maximum}"></progress></label><label>${t("Expense")}<progress max="100" value="${expense * 100n / maximum}"></progress></label></div>` : ""}`;
}
