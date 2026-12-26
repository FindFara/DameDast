import { escapeHtml as esc } from "../../../finance.js";
import { action, empty, list } from "../../shared/widgets.js";
import { bilingual } from "../../shared/text.js";
import { languageContext } from "./shared/context.js";

export default function render(c) {
const {todayWords}=languageContext(c);
return `${todayWords.length ? `<ul class="widget-list">${todayWords.slice(0, 4).map(word => `<li><span dir="auto">${esc(word.term)}</span><small dir="auto">${esc(word.meaning)}</small></li>`).join("")}</ul>` : empty()}${action(bilingual("Add word", "افزودن لغت"), "word")}`;
}
