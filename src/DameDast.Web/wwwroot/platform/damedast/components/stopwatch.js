import { bilingual } from "../../shared/text.js";
export default function render() {
 return `<section class="exercise-page desk-chronometer desk-stopwatch" data-exercise-clock data-clock-mode="stopwatch" data-clock-compact-controls aria-label="${bilingual("Stopwatch","استاپ‌واچ")}">
  <output class="exercise-clock-digits chronometer-digits" data-stopwatch data-clock-precision="centiseconds" dir="ltr">00:00.00</output>
  <div class="exercise-clock-actions chronometer-actions">
   <button type="button" class="primary" data-clock-action="watch-start">${bilingual("Start","شروع")}</button>
   <button type="button" class="primary" data-clock-action="watch-pause" hidden>${bilingual("Pause","توقف")}</button>
   <button type="button" data-clock-action="watch-lap" disabled>${bilingual("Lap","دور")}</button>
   <button type="button" data-clock-action="watch-reset">${bilingual("Reset","بازنشانی")}</button>
  </div>
  <ol class="exercise-laps chronometer-laps" data-clock-laps></ol>
 </section>`;
}
