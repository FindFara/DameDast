import { escapeHtml as esc } from "../../../finance.js";
import { localizedNumber, t } from "../../../i18n.js";
import { action, empty, link } from "../../shared/widgets.js";
import { bilingual, platformText } from "../../shared/text.js";

export default function flashcardsPage(word, count, revealed) {
  if (!word) return `<section class="platform-card platform-empty"><h2>${platformText("Flashcards")}</h2><p>${bilingual("No words are due for review.", "لغتی برای مرور باقی نمانده است.")}</p>${link(t("Daily vocabulary"), "languageVocabulary")}</section>`;
  return `<section class="platform-card flashcard"><p>${localizedNumber(count)} ${bilingual("words to review", "لغت برای مرور")}</p>
    <h2 dir="auto">${esc(word.term)}</h2>
    ${revealed ? `<p dir="auto">${esc(word.meaning)}</p><p dir="auto">${esc(word.example || "")}</p>` : ""}
    <div class="workspace-toolbar">${revealed
      ? action(bilingual("Review tomorrow", "مرور فردا"), "flash-again") + action(bilingual("I knew it", "بلد بودم"), "flash-know")
      : action(bilingual("Show meaning", "نمایش معنی"), "flash-reveal")}</div></section>`;
}
