import { t } from "../../../i18n.js";
import { link } from "../../shared/widgets.js";
import { bilingual } from "../../shared/text.js";
import { maybeFinanceChart, financeContext ,assetAmount, assetSummary } from "./shared/finance.js";

export default function render(c) {
const chart=maybeFinanceChart("net-worth",c);if(chart!==null)return chart;
const data=financeContext(c);
const {summary,cash,debt,latest}=assetSummary(c,data);
return `${assetAmount(cash + summary.total - debt, c)}<p>${bilingual("Recorded assets minus unpaid installments", "دارایی‌های ثبت‌شده منهای اقساط پرداخت‌نشده")}</p>${link(t("Reports"), "reports")}`;
}
