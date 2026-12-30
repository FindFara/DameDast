import { t } from "../../../../i18n.js";
import { bilingual } from "../../../shared/text.js";
import { companionAction } from "../../../shared/companion-ui.js";
import { maybeFinanceChart, financeContext, integerAmount } from "./finance.js";
export function monthlySummary(c,kind) {
 const chart=maybeFinanceChart(`monthly-${kind==='income'?'income':'expenses'}`,c);if(chart!==null)return chart;
 const {sum}=financeContext(c);
 return `<div class="companion-money" data-tone="${kind}"><div class="companion-metric-value">${integerAmount(sum(kind),c)}</div><footer class="companion-card-footer"><small>${bilingual("This month","ماه جاری")}</small>${companionAction(kind,t(kind==='income'?'New income':'New expense'))}</footer></div>`;
}
