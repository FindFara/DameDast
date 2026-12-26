import { bilingual } from "../../shared/text.js";
import { clockControl, clockIcon } from "./shared/chronometer.js";
import { defaultTimerPresets, timerPresetMarkup } from "./shared/timer-presets.js";
export default function render() {
 return `<section class="exercise-page desk-chronometer desk-countdown" data-exercise-clock data-clock-mode="timer" data-clock-compact-controls data-timer-picker data-timer-view="presets" aria-label="${bilingual("Timers","تایمرها")}">
  <header class="timer-heading">${clockIcon("timer")}<span>${bilingual("Timers","تایمرها")}</span></header>
  <div class="timer-presets-view" data-timer-panel="presets"><div class="timer-presets" data-timer-presets>${timerPresetMarkup(defaultTimerPresets,bilingual("Remove time","حذف زمان"))}</div>${clockControl("timer-custom",bilingual("Add time","افزودن زمان"),"plus",'class="timer-add"')}</div>
  <div class="timer-custom-view" data-timer-panel="custom" hidden>
   <div class="exercise-timer-inputs chronometer-inputs"><label>${bilingual("Minutes","دقیقه")}<input type="number" data-clock-minutes min="0" max="1439" value="10" inputmode="numeric" lang="en" dir="ltr"></label><label>${bilingual("Seconds","ثانیه")}<input type="number" data-clock-seconds min="0" max="59" value="0" inputmode="numeric" lang="en" dir="ltr"></label></div>
   <div class="chronometer-actions">${clockControl("timer-save",bilingual("Save time","ذخیرهٔ زمان"),"check",'class="primary"')}${clockControl("timer-back",bilingual("Back","بازگشت"),"back")}</div>
  </div>
  <div class="timer-active-view" data-timer-panel="active" hidden>
   <output class="exercise-clock-digits chronometer-digits" data-countdown dir="ltr" lang="en">00:10:00</output>
   <div class="exercise-clock-actions chronometer-actions">${clockControl("timer-start",bilingual("Start","شروع"),"play",'class="primary"')}${clockControl("timer-pause",bilingual("Pause","توقف"),"pause",'class="primary" hidden')}${clockControl("timer-reset",bilingual("Reset","بازنشانی"),"reset")}</div>
   <p class="exercise-timer-status chronometer-status" data-clock-status role="status"></p>
  </div>
 </section>`;
}
