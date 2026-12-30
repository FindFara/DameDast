import { escapeHtml as esc } from "../../../finance.js";
import { localizedNumber } from "../../../i18n.js";
import { bilingual } from "../../shared/text.js";
import { companionEmpty, companionLink, progressTrack } from "../../shared/companion-ui.js";
import { productivityContext } from "./shared/context.js";
export default function render(c) {
 const goals=productivityContext(c).kind('personalGoal');
 if(!goals.length)return companionEmpty('goals',bilingual('One small step forward','یک قدم کوچک رو به جلو'),bilingual('Choose a goal and follow your progress.','یک هدف انتخاب کن و پیشرفتش را دنبال کن.'),'goals',bilingual('Set a goal','تعیین هدف'));
 return `<div class="companion-stack"><div class="companion-goals">${goals.slice(0,2).map(row=>{const progress=Math.max(0,Math.min(100,Number(row.data.progress)||0));return `<a href="#goals"><div><strong dir="auto">${esc(row.data.title)}</strong><b>${localizedNumber(progress)}٪</b></div>${progressTrack(progress)}</a>`;}).join('')}</div><footer class="companion-card-footer">${companionLink('goals',bilingual('All goals','همهٔ هدف‌ها'))}</footer></div>`;
}
