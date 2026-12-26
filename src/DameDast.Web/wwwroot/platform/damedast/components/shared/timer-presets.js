export const maximumTimerPresets = 5;
export const defaultTimerPresets = Object.freeze([600000, 60000, 300000]);
export function normalizeTimerPresets(value) {
 if (!Array.isArray(value)) return [...defaultTimerPresets];
 return [...new Set(value.filter(ms=>Number.isInteger(ms) && ms>=1000 && ms<=86399000 && ms%1000===0))].slice(0,maximumTimerPresets);
}
export function timerPresetLabel(ms) {
 const seconds=ms/1000, hours=Math.floor(seconds/3600), minutes=Math.floor(seconds/60)%60, rest=seconds%60;
 return [hours && `${hours}h`, minutes && `${minutes}m`, rest && `${rest}s`].filter(Boolean).join(' ');
}
export function timerPresetMarkup(presets,removeLabel) {
 return normalizeTimerPresets(presets).map(ms=>`<div class="timer-preset"><button type="button" class="timer-preset-start" data-clock-action="timer-preset" data-clock-value="${ms}" dir="ltr">${timerPresetLabel(ms)}</button><button type="button" class="timer-preset-remove" data-clock-action="timer-remove" data-clock-value="${ms}" aria-label="${removeLabel} · ${timerPresetLabel(ms)}" title="${removeLabel}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m7 7 10 10M17 7 7 17"/></svg></button></div>`).join('');
}
