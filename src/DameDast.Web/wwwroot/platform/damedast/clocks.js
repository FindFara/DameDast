import * as analog from "./components/analog-clock.js";
import * as digital from "./components/digital-clock.js";
import * as seconds from "./components/seconds-clock.js";
import * as flip from "./components/flip-clock.js";
import * as dots from "./components/dot-clock.js";
import { workspaceClockParts, reading } from "./components/shared/clock.js";
export { workspaceClockParts } from "./components/shared/clock.js";
export const workspaceClockTypes = Object.freeze(["analog-clock", "digital-clock", "tall-clock", "flip-clock", "dot-clock"]);
export const workspaceClockGroup = Object.freeze(workspaceClockTypes.map(type => "damedast." + type));
export const clockCatalogKey = key => key==="damedast.clock" || workspaceClockGroup.includes(key) ? "damedast.digital-clock" : key;

const components=Object.freeze({"analog-clock":analog,"digital-clock":digital,"tall-clock":seconds,"flip-clock":flip,"dot-clock":dots});
export function workspaceClockMarkup(type,now=new Date(),digitLocale="fa-IR") {
 if(!Object.hasOwn(components,type))return "";
 const parts=workspaceClockParts(now),text=reading(parts,type==="tall-clock");
 return components[type].render({parts,text,now,digitLocale});
}
export function refreshWorkspaceClocks(root,now=new Date(),digitLocale="fa-IR") {
 const clocks=root.querySelectorAll("[data-workspace-clock]");if(!clocks.length)return;
 const parts=workspaceClockParts(now);
 for(const clock of clocks){
  const type=clock.dataset.workspaceClock,text=reading(parts,type==="tall-clock");
  const time=clock.querySelector("[data-workspace-clock-time]");
  if(time && time.textContent!==text){time.textContent=text;time.dateTime=now.toISOString();}
  if(Object.hasOwn(components,type))components[type].refresh?.(clock,parts,text,digitLocale);
 }
}
