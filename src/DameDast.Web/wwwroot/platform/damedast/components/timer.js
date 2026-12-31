import { bilingual } from "../../shared/text.js";
import { workspaceIcon } from "../../shared/workspace-icons.js";
import { clockControl, clockIcon } from "./shared/chronometer.js";
import { defaultTimerPresets, timerPresetMarkup } from "./shared/timer-presets.js";
export default function render() {
 return `<section class="exercise-page desk-chronometer desk-countdown" data-exercise-clock data-clock-mode="timer" data-clock-compact-controls data-timer-picker aria-label="${bilingual("Timers","تایمرها")}">
  <header class="timer-heading"><span>${clockIcon("timer")}${bilingual("Timers","تایمرها")}</span><button type="button" class="platform-icon timer-settings-button" data-clock-action="timer-menu" aria-expanded="false" aria-label="${bilingual("Timer settings","تنظیمات تایمر")}">${workspaceIcon("more")}</button></header>
  <div class="timer-presets" data-timer-panel="presets" data-timer-presets>${timerPresetMarkup(defaultTimerPresets)}</div>
  <div class="timer-active-view" data-timer-panel="active" hidden>
   <output class="exercise-clock-digits chronometer-digits" data-countdown dir="ltr" lang="en">00:10:00</output>
   <div class="exercise-clock-actions chronometer-actions">${clockControl("timer-start",bilingual("Start","شروع"),"play",'class="primary"')}${clockControl("timer-pause",bilingual("Pause","توقف"),"pause",'class="primary" hidden')}${clockControl("timer-reset",bilingual("Reset","بازنشانی"),"reset")}</div>
   <p class="exercise-timer-status chronometer-status" data-clock-status role="status"></p>
  </div>
 </section>`;
}
