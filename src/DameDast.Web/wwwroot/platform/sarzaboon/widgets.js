import translator from "./components/translator.js";
import dailyWords from "./components/daily-words.js";
import flashcards from "./components/flashcards.js";
import review from "./components/review.js";
import grammar from "./components/grammar.js";
import learningProgress from "./components/learning-progress.js";
import studyCalendar from "./components/study-calendar.js";
export { reviewQueue } from "./components/shared/review-queue.js";
export { default as flashcardsPage } from "./components/flashcards-page.js";
const components = Object.freeze({
  "translator":c=>translator(c.draft),
  "daily-words":dailyWords,
  "flashcards":flashcards,
  "review":review,
  "grammar":grammar,
  "learning-progress":learningProgress,
  "study-calendar":studyCalendar
});
export function languageWidgets(key,c) { return Object.hasOwn(components,key) ? components[key](c) : ""; }
