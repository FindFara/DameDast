import { localizedNumber } from "../../../i18n.js";
import { bilingual } from "../../shared/text.js";
import { progressRing } from "../../shared/companion-ui.js";
import { productivityContext } from "./shared/context.js";
export default function render(c) {
 const {current,completed}=productivityContext(c),percent=current.length?completed/current.length*100:0;
 return `<a href="#tasks" class="companion-summary">${progressRing(percent,bilingual('Today’s task progress','پیشرفت کارهای امروز'))}<span><strong>${localizedNumber(completed)} <small>/ ${localizedNumber(current.length)}</small></strong><small>${current.length?bilingual('tasks completed','کار انجام شده'):bilingual('Plan your day','روزت را برنامه‌ریزی کن')}</small></span></a>`;
}
