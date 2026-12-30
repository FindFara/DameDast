import { escapeHtml as esc } from "../../../finance.js";
import { localizedNumber, t } from "../../../i18n.js";
import { bilingual } from "../../shared/text.js";
import { workspaceIcon } from "../../shared/workspace-icons.js";
import { companionAction, companionEmpty, companionLink } from "../../shared/companion-ui.js";
import { maybeFinanceChart, financeContext, integerAmount, cashForAccount } from "./shared/finance.js";
export default function render(c) {
 const chart=maybeFinanceChart('accounts',c);if(chart!==null)return chart;
 const {accounts,transactions}=financeContext(c);
 if(!accounts.length)return companionEmpty('accounts',bilingual('Your accounts, together','حساب‌هایت، یک‌جا'),bilingual('Add an account to see its balance.','یک حساب اضافه کن تا موجودی‌اش اینجا باشد.'),'accounts',bilingual('Add an account','افزودن حساب'));
 return `<div class="companion-stack"><div class="companion-accounts">${accounts.slice(0,4).map(account=>`<a href="#accounts" class="companion-account"><span>${workspaceIcon('accounts')}<span dir="auto">${esc(account.data.name)}</span></span><div>${integerAmount(cashForAccount(account,transactions),c)}</div></a>`).join('')}</div><footer class="companion-card-footer">${companionLink('accounts',bilingual('All accounts','همهٔ حساب‌ها'))}${companionAction('account',t('New account'))}</footer></div>`;
}
