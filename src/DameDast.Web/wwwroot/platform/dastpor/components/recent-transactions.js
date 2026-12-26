import { t } from "../../../i18n.js";
import { link, list } from "../../shared/widgets.js";
import { maybeFinanceChart, financeContext ,rows } from "./shared/finance.js";

export default function render(c) {
const chart=maybeFinanceChart("recent-transactions",c);if(chart!==null)return chart;
const data=financeContext(c);
const {transactions}=data;
return list(rows(transactions), item => item.data.note || t(item.data.category)) + link(t("Transactions"), "transactions");
}
