import { bilingual } from "../../../shared/text.js";

export const maximumTimerPresets = 4;
const previousTimerPresets = [600000, 60000, 300000];
export const defaultTimerPresets = Object.freeze([...previousTimerPresets, 900000]);
export const timerPresetVersion = 2;
export function normalizeTimerPresets(value) {
 if (!Array.isArray(value)) return [...defaultTimerPresets];
 return [...new Set(value.filter(ms=>Number.isInteger(ms) && ms>=1000 && ms<=86399000 && ms%1000===0))].slice(0,maximumTimerPresets);
}
export function restoreTimerPresets(value, version) {
 const presets=normalizeTimerPresets(value);
 return version!==timerPresetVersion && presets.length===previousTimerPresets.length && previousTimerPresets.every((ms,index)=>presets[index]===ms)
  ? [...defaultTimerPresets] : presets;
}
export function timerPresetLabel(ms) {
 const seconds=ms/1000, hours=Math.floor(seconds/3600), minutes=Math.floor(seconds/60)%60, rest=seconds%60;
 const pad=number=>String(number).padStart(2,"0");
 return `${hours ? hours+":" : ""}${pad(minutes)}:${pad(rest)}`;
}
export function timerPresetMarkup(presets) {
 return presets.map(ms=>`<button type="button" class="timer-preset-start" data-clock-action="timer-preset" data-clock-value="${ms}" dir="ltr">${timerPresetLabel(ms)}</button>`).join('');
}
export function timerSettingsMarkup(presets) {
 return `<h2>${bilingual("Timer settings","تنظیمات تایمر")}</h2>
  <button type="button" class="platform-button platform-action" data-timer-setting="add" ${presets.length>=maximumTimerPresets ? "disabled" : ""}>${bilingual("Add timer","افزودن تایمر")}</button>
  <ul>${presets.map(ms=>`<li><bdi dir="ltr">${timerPresetLabel(ms)}</bdi><button type="button" class="platform-button" data-timer-setting="edit" data-time="${ms}">${bilingual("Edit","ویرایش")}</button><button type="button" class="platform-button" data-timer-setting="remove" data-time="${ms}">${bilingual("Remove","حذف")}</button></li>`).join('')}</ul>`;
}
export function timerEditorMarkup(previous) {
 const duration=previous ?? 600000;
 return `<form data-timer-editor data-previous="${previous ?? ""}">
  <h2>${previous ? bilingual("Edit timer","ویرایش تایمر") : bilingual("Add timer","افزودن تایمر")}</h2>
  <div class="timer-settings-fields">
   <label>${bilingual("Minutes","دقیقه")}<input name="minutes" type="number" min="0" max="1439" value="${Math.floor(duration/60000)}" inputmode="numeric" dir="ltr" required></label>
   <label>${bilingual("Seconds","ثانیه")}<input name="seconds" type="number" min="0" max="59" value="${duration/1000%60}" inputmode="numeric" dir="ltr" required></label>
  </div>
  <p role="alert" data-timer-error hidden></p>
  <footer><button type="submit" class="platform-button platform-action">${bilingual("Save","ذخیره")}</button><button type="button" class="platform-button" data-timer-setting="back">${bilingual("Back","بازگشت")}</button></footer>
 </form>`;
}
