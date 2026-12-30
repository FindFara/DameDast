import { dateText, escapeHtml as esc } from "../../../finance.js";
import { bilingual } from "../../shared/text.js";
import { workspaceIcon } from "../../shared/workspace-icons.js";
import { companionEmpty, companionLink } from "../../shared/companion-ui.js";
import { languageContext } from "./shared/context.js";
export default function render(c) {
 const lessons=languageContext(c).kind('languageLesson').slice().sort((a,b)=>String(b.data.date||'').localeCompare(String(a.data.date||''))),first=lessons[0];
 if(!first)return companionEmpty('languageLessons',bilingual('Keep what you learn','چیزی که یاد گرفتی، نگه دار'),bilingual('Your lesson notes will be within reach.','یادداشت درس‌هایت اینجا دم دست می‌مانند.'),'languageLessons',bilingual('Add a lesson','افزودن درس'));
 return `<div class="companion-stack"><a class="companion-lesson-feature" href="#languageLessons"><span>${workspaceIcon('languageLessons')}</span><small>${bilingual('Latest lesson','آخرین درس')}</small><strong dir="auto">${esc(first.data.title || bilingual('Lesson','درس'))}</strong>${first.data.topic?`<p dir="auto">${esc(first.data.topic)}</p>`:''}</a><ul class="companion-lessons companion-scroll">${lessons.slice(1,5).map(row=>`<li><a href="#languageLessons">${workspaceIcon('notes')}<span><strong dir="auto">${esc(row.data.title || bilingual('Lesson','درس'))}</strong>${row.data.date?`<small>${dateText(row.data.date)}</small>`:''}</span></a></li>`).join('')}</ul><footer class="companion-card-footer">${companionLink('languageLessons',bilingual('All lessons','همهٔ درس‌ها'))}</footer></div>`;
}
