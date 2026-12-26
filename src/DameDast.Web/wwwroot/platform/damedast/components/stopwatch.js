import { bilingual } from "../../shared/text.js";
import { clockControl } from "./shared/chronometer.js";
export default function render() {
 return `<section class="exercise-page desk-chronometer desk-stopwatch" data-exercise-clock data-clock-mode="stopwatch" data-clock-compact-controls aria-label="${bilingual("Stopwatch","استاپ‌واچ")}">
  <output class="exercise-clock-digits chronometer-digits" data-stopwatch data-clock-precision="centiseconds" dir="ltr" lang="en">00:00.00</output>
  <div class="exercise-clock-actions chronometer-actions">
   ${clockControl("watch-start",bilingual("Start","شروع"),"play",'class="primary"')}
   ${clockControl("watch-pause",bilingual("Pause","توقف"),"pause",'class="primary" hidden')}
   ${clockControl("watch-lap",bilingual("Lap","دور"),"lap",'disabled')}
   ${clockControl("watch-reset",bilingual("Reset","بازنشانی"),"reset")}
  </div>
  <ol class="exercise-laps chronometer-laps" data-clock-laps></ol>
 </section>`;
}
