import { bilingual } from "../../shared/text.js";
import { companionLink } from "../../shared/companion-ui.js";
import { financeContext, assetAmount, assetSummary } from "./shared/finance.js";
export default function render(c) {
 const data=financeContext(c),{summary,cash,debt}=assetSummary(c,data);
 return `<div class="companion-money"><div class="companion-metric-value">${assetAmount(cash+summary.total-debt,c)}</div><footer class="companion-card-footer"><small>${bilingual("Assets less liabilities","دارایی منهای بدهی")}</small>${companionLink('reports',bilingual('Details','جزئیات'))}</footer></div>`;
}
