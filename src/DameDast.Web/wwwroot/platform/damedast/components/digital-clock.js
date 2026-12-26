import { clockShell } from "./shared/clock.js";
export function render({text,now}) { return clockShell("digital-clock",now,text,"","workspace-clock-simple-reading"); }
