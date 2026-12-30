import { dateText, escapeHtml as esc } from "../../../finance.js";
import { t } from "../../../i18n.js";
import { bilingual } from "../../shared/text.js";
import { workspaceIcon } from "../../shared/workspace-icons.js";
import { companionEmpty, companionLink, companionAction } from "../../shared/companion-ui.js";
import { financeContext, rows, integerAmount } from "./shared/finance.js";
export default function render(c) {
 const {transactions,accounts}=financeContext(c),entries=rows(transactions).slice(0,7);
 if(!entries.length)return companionEmpty('transactions',bilingual('The story starts here','اولین قدم مالی‌ات'),bilingual('Record your first income or expense.','اولین درآمد یا هزینه‌ات را ثبت کن.'),'transactions',bilingual('Add a transaction','ثبت تراکنش'));
 return `<div class="companion-stack"><ul class="companion-transactions companion-scroll">${entries.map(({data})=>{const income=data.type==='income',transfer=data.type==='transfer',title=data.note || t(data.category) || t('Transfer'),account=accounts.find(item=>item.id===data.accountId)?.data.name;return `<li><a href="#transactions"><i class="companion-row-mark" data-tone="${esc(data.type)}">${workspaceIcon(transfer?'transactions':income?'income':'expense')}</i><span class="companion-row-copy"><strong dir="auto">${esc(title)}</strong><small>${esc([account,dateText(data.date)].filter(Boolean).join(' · '))}</small></span><span class="companion-row-money" data-tone="${esc(data.type)}">${c.amountsVisible && !transfer?(income?'+':'−'):''}${integerAmount(data.amount,c)}</span></a></li>`;}).join('')}</ul><footer class="companion-card-footer">${companionLink('transactions',bilingual('All transactions','همهٔ تراکنش‌ها'))}${companionAction('expense',t('New expense'))}</footer></div>`;
}
