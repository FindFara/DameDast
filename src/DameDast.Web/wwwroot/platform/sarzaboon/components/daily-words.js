import { escapeHtml as esc } from "../../../finance.js";
import { bilingual } from "../../shared/text.js";
import { companionEmpty, companionAction, companionLink } from "../../shared/companion-ui.js";
import { languageContext } from "./shared/context.js";
export default function render(c) {
 const {todayWords}=languageContext(c);
 if(!todayWords.length)return companionEmpty('languageVocabulary',bilingual('A new word, a new start','یک واژه، یک شروع تازه'),bilingual('The words you add today will appear here.','واژه‌هایی که امروز یاد می‌گیری اینجا می‌مانند.'),'languageVocabulary',bilingual('Add your first word','افزودن اولین واژه'));
 return `<div class="companion-stack"><div class="companion-words">${todayWords.slice(0,4).map(word=>`<article><strong dir="auto">${esc(word.term)}</strong><span dir="auto">${esc(word.meaning)}</span>${word.example?`<p dir="auto">${esc(word.example)}</p>`:''}</article>`).join('')}</div><footer class="companion-card-footer">${companionLink('languageVocabulary',bilingual('All words','همهٔ واژه‌ها'))}${companionAction('word',bilingual('Add word','افزودن واژه'))}</footer></div>`;
}
