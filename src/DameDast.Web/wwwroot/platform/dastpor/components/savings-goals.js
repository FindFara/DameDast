import { t } from "../../../i18n.js";
import { link, list } from "../../shared/widgets.js";
import { maybeFinanceChart, financeContext } from "./shared/finance.js";

export default function render(c) {
const chart=maybeFinanceChart("savings-goals",c);if(chart!==null)return chart;
const data=financeContext(c);
const {kind}=data;
return list(kind("goal")) + link(t("Savings goals"), "savings");
}
