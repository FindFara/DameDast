import { escapeHtml as esc } from "../../../finance.js";
import { localizedNumber } from "../../../i18n.js";
import { bilingual } from "../../shared/text.js";
import { workspaceIcon } from "../../shared/workspace-icons.js";
import { reviewQueue } from "./shared/review-queue.js";
export default function render(c) {
 const words=reviewQueue(c);
 return `<a href="#flashcards" class="companion-summary"><span class="companion-summary-mark">${workspaceIcon('flashcards')}</span><span><strong>${localizedNumber(words.length)}</strong><small>${bilingual('words ready to review','واژه آمادهٔ مرور')}</small></span>${words[0]?`<b class="companion-word-peek" dir="auto">${esc(words[0].term)}</b>`:''}</a>`;
}
