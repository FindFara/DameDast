import { clockShell } from "./shared/clock.js";
const dotGlyphs = {
  "0": ["01110", "10001", "10011", "10101", "11001", "10001", "01110"],
  "1": ["00100", "01100", "00100", "00100", "00100", "00100", "01110"],
  "2": ["01110", "10001", "00001", "00010", "00100", "01000", "11111"],
  "3": ["11110", "00001", "00001", "01110", "00001", "00001", "11110"],
  "4": ["00010", "00110", "01010", "10010", "11111", "00010", "00010"],
  "5": ["11111", "10000", "10000", "11110", "00001", "00001", "11110"],
  "6": ["01110", "10000", "10000", "11110", "10001", "10001", "01110"],
  "7": ["11111", "00001", "00010", "00100", "01000", "01000", "01000"],
  "8": ["01110", "10001", "10001", "01110", "10001", "10001", "01110"],
  "9": ["01110", "10001", "10001", "01111", "00001", "00001", "01110"],
};
function dotDigits(text) {
  let x = 1, circles = "";
  for (const digit of text) {
    if (digit === ":") {
      circles += `<circle cx="${x + .5}" cy="3.5" r=".42"/><circle cx="${x + .5}" cy="5.5" r=".42"/>`;
      x += 3;
      continue;
    }
    dotGlyphs[digit].forEach((row, y) => [...row].forEach((active, column) => {
      if (active === "1") circles += `<circle cx="${x + column + .5}" cy="${y + 1.5}" r=".42"/>`;
    }));
    x += 6;
  }
  return circles;
}

const inactiveDots = Array.from({length:7},(_,y)=>Array.from({length:27},(_,x)=>`<circle cx="${x+1.5}" cy="${y+1.5}" r=".28"/>`).join("")).join("");
export function render({text,now}) { return clockShell("dot-clock",now,text,`<svg class="workspace-dot-face" viewBox="1.05 1.05 26.9 6.9" aria-hidden="true" focusable="false"><g class="workspace-dot-inactive">${inactiveDots}</g><g class="workspace-dot-active" data-clock-dots data-dot-reading="${text}">${dotDigits(text)}</g></svg>`); }
export function refresh(clock,parts,text) {
 const dots=clock.querySelector("[data-clock-dots]");
 if(dots && dots.dataset.dotReading!==text){dots.innerHTML=dotDigits(text);dots.dataset.dotReading=text;}
}
