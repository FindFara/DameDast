import { dateText } from "../../../finance.js";
import { t } from "../../../i18n.js";
import { action, empty } from "../../shared/widgets.js";
import { bilingual } from "../../shared/text.js";
import { maybeFinanceChart, financeContext ,assetAmount, assetSummary } from "./shared/finance.js";

export default function render(c) {
const chart=maybeFinanceChart("investments",c);if(chart!==null)return chart;
const data=financeContext(c);
const {summary,cash,debt,latest}=assetSummary(c,data);
return `${summary.valued ? assetAmount(summary.holdings, c) : empty()}${latest ? `<p>${bilingual("Last valuation", "آخرین ارزش‌گذاری")} · ${dateText(latest.slice(0, 10), true)}</p>` : ""}${action(t("Add asset"), "assetPosition")}`;
}
