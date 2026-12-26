import { translatorMarkup } from "../damedast/widgets.js";
import { dateText, escapeHtml as esc } from "../../finance.js";
import { localizedNumber, t } from "../../i18n.js";
import { dailyVocabulary } from "../../language-model.js";
import { action, empty, link, list } from "../shared/widgets.js";
import { bilingual, platformText } from "../shared/text.js";

export function reviewQueue(c) {
  const reviews = new Map(c.records.filter(row => row.kind === "languageReview")
    .map(row => [JSON.stringify([row.data.vocabularyId, row.data.term]), row]));
  return c.records.filter(row => row.kind === "languageVocabulary").sort((a, b) => b.data.date.localeCompare(a.data.date))
    .flatMap(row => (row.data.words || []).map(word => ({
      ...word, vocabularyId: row.id, review: reviews.get(JSON.stringify([row.id, word.term]))
    }))).filter(word => !word.review || word.review.data.dueOn <= c.today);
}

export function languageWidgets(key, c) {
  const kind = name => c.records.filter(row => row.kind === name);
  const todayWords = dailyVocabulary(c.records, c.today).data.words;
  const vocabulary = kind("languageVocabulary");
  const words = vocabulary.flatMap(row => row.data.words || []);
  switch (key) {
    case "translator": return translatorMarkup(c.draft);
    case "daily-words":
      return `${todayWords.length ? `<ul class="widget-list">${todayWords.slice(0, 4).map(word => `<li><span dir="auto">${esc(word.term)}</span><small dir="auto">${esc(word.meaning)}</small></li>`).join("")}</ul>` : empty()}${action(bilingual("Add word", "افزودن لغت"), "word")}`;
    case "flashcards":
    case "review":
      return `<strong class="widget-value">${localizedNumber(reviewQueue(c).length)}</strong><p>${bilingual("Words ready to review", "لغت آمادهٔ مرور")}</p>${link(platformText("Flashcards"), "flashcards")}`;
    case "grammar": return list(kind("languageLesson")) + link(platformText("Grammar"), "languageLessons");
    case "learning-progress": {
      const goal = kind("languageGoal")[0]?.data.dailyWords || 10;
      return `<dl class="widget-metrics"><div><dt>${bilingual("Words", "لغت‌ها")}</dt><dd>${localizedNumber(words.length)}</dd></div><div><dt>${t("Daily essays")}</dt><dd>${localizedNumber(kind("languageEssay").length)}</dd></div></dl><p>${localizedNumber(todayWords.length)} / ${localizedNumber(goal)} ${bilingual("daily words", "هدف لغت امروز")}</p><progress max="${goal}" value="${todayWords.length}" aria-label="${bilingual("Daily goal", "هدف روزانه")}"></progress>${action(bilingual("Daily goal", "هدف روزانه"), "learning-goal")}`;
    }
    case "study-calendar": {
      const dates = [...new Set([...vocabulary, ...kind("languageEssay"), ...kind("developmentEntry")].map(record => record.data.date).filter(Boolean))].sort().reverse();
      return `${dates.length ? `<ul class="widget-list">${dates.slice(0, 4).map(day => `<li>${dateText(day, true)}</li>`).join("")}</ul>` : empty()}${link(t("Learning"), "learning")}`;
    }
    default: return "";
  }
}

export function flashcardsPage(word, count, revealed) {
  if (!word) return `<section class="platform-card platform-empty"><h2>${platformText("Flashcards")}</h2><p>${bilingual("No words are due for review.", "لغتی برای مرور باقی نمانده است.")}</p>${link(t("Daily vocabulary"), "languageVocabulary")}</section>`;
  return `<section class="platform-card flashcard"><p>${localizedNumber(count)} ${bilingual("words to review", "لغت برای مرور")}</p>
    <h2 dir="auto">${esc(word.term)}</h2>
    ${revealed ? `<p dir="auto">${esc(word.meaning)}</p><p dir="auto">${esc(word.example || "")}</p>` : ""}
    <div class="workspace-toolbar">${revealed
      ? action(bilingual("Review tomorrow", "مرور فردا"), "flash-again") + action(bilingual("I knew it", "بلد بودم"), "flash-know")
      : action(bilingual("Show meaning", "نمایش معنی"), "flash-reveal")}</div></section>`;
}
