import { localizedNumber } from "../../../i18n.js";
import { bilingual } from "../../shared/text.js";
import { progressRing, companionAction } from "../../shared/companion-ui.js";
import { languageContext } from "./shared/context.js";
export default function render(c) {
 const {kind,todayWords}=languageContext(c),value=Number(kind('languageGoal')[0]?.data.dailyWords),goal=Number.isFinite(value)&&value>0?Math.min(5000,value):10;
 return `<div class="companion-summary">${progressRing(todayWords.length/goal*100,bilingual('Daily word goal','هدف واژه‌های امروز'))}<span><strong>${localizedNumber(todayWords.length)} <small>/ ${localizedNumber(goal)}</small></strong><small>${bilingual('today’s word goal','هدف واژهٔ امروز')}</small></span>${companionAction('learning-goal',bilingual('Change daily goal','تغییر هدف روزانه'),'edit')}</div>`;
}
