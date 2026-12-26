const formatter = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Asia/Tehran", hourCycle: "h23", hour: "2-digit", minute: "2-digit", second: "2-digit",
});
export const pad = value => String(value).padStart(2, "0");

export function workspaceClockParts(now = new Date()) {
  const parts = Object.fromEntries(formatter.formatToParts(now).map(part => [part.type, part.value]));
  const hour = Number(parts.hour), minute = Number(parts.minute), second = Number(parts.second);
  return { hour, minute, second, hoursAngle: (hour % 12) * 30 + minute / 2 + second / 120,
    minutesAngle: minute * 6 + second / 10, secondsAngle: second * 6 };
}
export const reading = (parts, seconds = false) => `${pad(parts.hour)}:${pad(parts.minute)}${seconds ? ":" + pad(parts.second) : ""}`;

export function clockTime(type,now,text,classes="sr-only",attributes="") {
 return `<time class="${classes}" data-workspace-clock-time${attributes} datetime="${now.toISOString()}" dir="ltr" aria-live="off">${text}</time>`;
}
export function clockShell(type,now,text,face,classes="sr-only",attributes="") {
 return `<div class="workspace-clock" data-workspace-clock="${type}">${clockTime(type,now,text,classes,attributes)}${face}</div>`;
}
