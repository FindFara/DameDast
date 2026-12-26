import { bilingual } from "../../shared/text.js";
export default function render() {
 return `<section class="exercise-page desk-chronometer desk-countdown" data-exercise-clock data-clock-mode="timer" data-clock-compact-controls aria-label="${bilingual("Timer","تایمر")}">
  <output class="exercise-clock-digits chronometer-digits" data-countdown dir="ltr">00:10:00</output>
  <div class="exercise-timer-inputs chronometer-inputs"><label>${bilingual("Minutes","دقیقه")}<input type="number" data-clock-minutes min="0" max="1439" value="10" inputmode="numeric"></label><label>${bilingual("Seconds","ثانیه")}<input type="number" data-clock-seconds min="0" max="59" value="0" inputmode="numeric"></label></div>
  <div class="exercise-clock-actions chronometer-actions">
   <button type="button" class="primary" data-clock-action="timer-start">${bilingual("Start","شروع")}</button>
   <button type="button" class="primary" data-clock-action="timer-pause" hidden>${bilingual("Pause","توقف")}</button>
   <button type="button" data-clock-action="timer-reset">${bilingual("Reset","بازنشانی")}</button>
  </div>
  <p class="exercise-timer-status chronometer-status" data-clock-status role="status"></p>
 </section>`;
}
