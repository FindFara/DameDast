import { dateText } from "../../../finance.js";
import { localizedNumber } from "../../../i18n.js";
import { bilingual } from "../../shared/text.js";
import { previousDays } from "../../shared/companion-ui.js";
import { languageContext } from "./shared/context.js";
export default function render(c) {
 const {kind,vocabulary}=languageContext(c),active=new Set([...vocabulary,...kind('languageEssay'),...kind('developmentEntry')].map(row=>row.data.date)),days=previousDays(c.today);
 return `<a href="#learning" class="companion-habits"><div><strong>${localizedNumber(days.filter(day=>active.has(day)).length)} <small>/ ${localizedNumber(7)}</small></strong><small>${bilingual('active days this week','روز فعال در این هفته')}</small></div><div class="companion-week" aria-label="${bilingual('Study activity','فعالیت مطالعه')}">${days.map(day=>`<span class="${active.has(day)?'is-active':''}${day===c.today?' is-today':''}" title="${dateText(day)}" aria-label="${dateText(day)}: ${active.has(day)?bilingual('Studied','مطالعه شده'):bilingual('No activity','بدون فعالیت')}"></span>`).join('')}</div></a>`;
}
