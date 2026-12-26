import { dateText } from "../../../finance.js";
import { t } from "../../../i18n.js";
import { action, list } from "../../shared/widgets.js";
import { maybeFinanceChart, financeContext } from "./shared/finance.js";

export default function render(c) {
const chart=maybeFinanceChart("installments",c);if(chart!==null)return chart;
const data=financeContext(c);
const {outstanding}=data;
return list(outstanding.sort((a, b) => a.data.dueDate.localeCompare(b.data.dueDate)), row => `${row.data.title} · ${dateText(row.data.dueDate)}`) + action(t("New installment"), "installment");
}
