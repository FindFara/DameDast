import { clockShell } from "./shared/clock.js";
export function render({text,now}) { return clockShell("tall-clock",now,text,"","workspace-clock-simple-reading workspace-clock-seconds-reading"," data-clock-digits"); }
export function refresh(clock,parts,text) { const digits=clock.querySelector("[data-clock-digits]");if(digits && digits.textContent!==text)digits.textContent=text; }
