import { localizedNumber, t } from "../../../i18n.js";
import { action } from "../../shared/widgets.js";
import { bilingual } from "../../shared/text.js";
import { languageContext } from "./shared/context.js";

export default function render(c) {
const {kind,todayWords,words}=languageContext(c);
const goal = kind("languageGoal")[0]?.data.dailyWords || 10;
      return `<dl class="widget-metrics"><div><dt>${bilingual("Words", "لغت‌ها")}</dt><dd>${localizedNumber(words.length)}</dd></div><div><dt>${t("Daily essays")}</dt><dd>${localizedNumber(kind("languageEssay").length)}</dd></div></dl><p>${localizedNumber(todayWords.length)} / ${localizedNumber(goal)} ${bilingual("daily words", "هدف لغت امروز")}</p><progress max="${goal}" value="${todayWords.length}" aria-label="${bilingual("Daily goal", "هدف روزانه")}"></progress>${action(bilingual("Daily goal", "هدف روزانه"), "learning-goal")}`;
}
