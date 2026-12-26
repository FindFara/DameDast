import { localizedNumber } from "../../../i18n.js";
import { link } from "../../shared/widgets.js";
import { bilingual, platformText } from "../../shared/text.js";
import { reviewQueue } from "./shared/review-queue.js";

export default function render(c) {
return `<strong class="widget-value">${localizedNumber(reviewQueue(c).length)}</strong><p>${bilingual("Words ready to review", "لغت آمادهٔ مرور")}</p>${link(platformText("Flashcards"), "flashcards")}`;
}
