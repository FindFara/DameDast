import { localizedNumber } from "../../../i18n.js";
import { bilingual } from "../../shared/text.js";
import { previousDays } from "../../shared/companion-ui.js";
import { productivityContext } from "./shared/context.js";
export default function render(c) {
 const {kind}=productivityContext(c),habits=kind('habit'),ids=new Set(habits.map(row=>row.id)),logs=kind('habitLog').filter(row=>ids.has(row.data.habitId) && row.data.done!==false),days=new Set(logs.map(row=>row.data.date));
 return `<a href="#habits" class="companion-habits"><div><strong>${localizedNumber(habits.length)}</strong><small>${bilingual('habits to keep','عادت برای تداوم')}</small></div><div class="companion-week" aria-label="${bilingual('Last seven days','هفت روز اخیر')}">${previousDays(c.today).map(day=>`<span class="${days.has(day)?'is-active':''}" title="${day}" aria-label="${day}: ${days.has(day)?bilingual('Recorded','ثبت شده'):bilingual('No activity','بدون ثبت')}"></span>`).join('')}</div></a>`;
}
