const formatter = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Asia/Tehran", hourCycle: "h23", hour: "2-digit", minute: "2-digit", second: "2-digit",
});
export const workspaceClockTypes = Object.freeze(["analog-clock", "digital-clock", "tall-clock", "flip-clock"]);
export const workspaceClockGroup = Object.freeze(["damedast.clock", ...workspaceClockTypes.map(type => "damedast." + type)]);
export const clockCatalogKey = key => workspaceClockGroup.includes(key) ? "damedast.clock" : key;
const pad = value => String(value).padStart(2, "0");

export function workspaceClockParts(now = new Date()) {
  const parts = Object.fromEntries(formatter.formatToParts(now).map(part => [part.type, part.value]));
  const hour = Number(parts.hour), minute = Number(parts.minute), second = Number(parts.second);
  return { hour, minute, second, hoursAngle: (hour % 12) * 30 + minute / 2 + second / 120,
    minutesAngle: minute * 6 + second / 10, secondsAngle: second * 6 };
}
const reading = (parts, seconds = false) => `${pad(parts.hour)}:${pad(parts.minute)}${seconds ? ":" + pad(parts.second) : ""}`;
const flipNumber = (value, locale) => new Intl.NumberFormat(locale, { minimumIntegerDigits: 2, useGrouping: false }).format(value);
function flipUnit(part, value) {
  return `<span class="workspace-flip-unit" data-flip-part="${part}" data-flip-value="${value}" aria-hidden="true"><span data-flip-digit>${value}</span><span class="workspace-flip-leaf" data-flip-leaf hidden>${value}</span><i class="workspace-flip-hinge workspace-flip-hinge-start"></i><i class="workspace-flip-hinge workspace-flip-hinge-end"></i></span>`;
}

export function workspaceClockMarkup(type, now = new Date(), digitLocale = "fa-IR") {
  if (!workspaceClockTypes.includes(type)) return "";
  const parts = workspaceClockParts(now), text = reading(parts, type === "tall-clock");
  const time = `<time class="${type === "digital-clock" ? "workspace-clock-simple-reading" : "sr-only"}" data-workspace-clock-time datetime="${now.toISOString()}" dir="ltr" aria-live="off">${text}</time>`;
  let face = "";
  if (type === "analog-clock") face = `<svg class="workspace-analog-face" viewBox="0 0 200 200" aria-hidden="true" focusable="false"><circle class="workspace-analog-rim" cx="100" cy="100" r="96"/><circle class="workspace-analog-dial" cx="100" cy="100" r="87"/><line class="workspace-analog-hour" data-clock-hand="hours" x1="100" y1="104" x2="100" y2="48" transform="rotate(${parts.hoursAngle} 100 100)"/><line class="workspace-analog-minute" data-clock-hand="minutes" x1="100" y1="108" x2="100" y2="25" transform="rotate(${parts.minutesAngle} 100 100)"/><line class="workspace-analog-second" data-clock-hand="seconds" x1="100" y1="112" x2="100" y2="13" transform="rotate(${parts.secondsAngle} 100 100)"/><circle class="workspace-analog-pin" cx="100" cy="100" r="2.5"/></svg>`;
  if (type === "tall-clock") face = `<svg class="workspace-tall-face" viewBox="0 0 330 100" aria-hidden="true" focusable="false"><text data-clock-digits x="165" y="79" text-anchor="middle" textLength="312" lengthAdjust="spacingAndGlyphs">${text}</text></svg>`;
  if (type === "flip-clock") face = `<span class="workspace-flip-dial" dir="ltr">${flipUnit("hours", flipNumber(parts.hour, digitLocale))}${flipUnit("minutes", flipNumber(parts.minute, digitLocale))}</span>`;
  return `<div class="workspace-clock" data-workspace-clock="${type}">${time}${face}</div>`;
}

export function refreshWorkspaceClocks(root, now = new Date(), digitLocale = "fa-IR") {
  const clocks = root.querySelectorAll("[data-workspace-clock]");
  if (!clocks.length) return;
  const parts = workspaceClockParts(now);
  for (const clock of clocks) {
    const type = clock.dataset.workspaceClock, text = reading(parts, type === "tall-clock");
    const time = clock.querySelector("[data-workspace-clock-time]");
    if (time && time.textContent !== text) { time.textContent = text; time.dateTime = now.toISOString(); }
    if (type === "analog-clock") {
      for (const hand of ["hours", "minutes", "seconds"])
        clock.querySelector(`[data-clock-hand="${hand}"]`)?.setAttribute("transform", `rotate(${parts[hand + "Angle"]} 100 100)`);
    }
    if (type === "tall-clock") {
      const digits = clock.querySelector("[data-clock-digits]");
      if (digits && digits.textContent !== text) digits.textContent = text;
    }
    if (type === "flip-clock") for (const [part, value] of [["hours", parts.hour], ["minutes", parts.minute]]) {
      const unit = clock.querySelector(`[data-flip-part="${part}"]`);
      if (!unit) continue;
      const next = flipNumber(value, digitLocale), previous = unit.dataset.flipValue;
      if (previous === next) continue;
      unit.dataset.flipValue = next;
      unit.querySelector("[data-flip-digit]").textContent = next;
      const leaf = unit.querySelector("[data-flip-leaf]");
      if (!leaf) continue;
      leaf.getAnimations?.().forEach(animation => animation.cancel());
      leaf.textContent = previous || next;
      const reduced = typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
      leaf.hidden = true;
      if (!previous || reduced || !leaf.animate || clock.closest("[inert]")) continue;
      leaf.hidden = false;
      const animation = leaf.animate([{ transform: "rotateX(0deg)" }, { transform: "rotateX(-180deg)" }],
        { duration: 480, easing: "cubic-bezier(.4,0,.2,1)", fill: "forwards" });
      animation.finished.then(() => { leaf.hidden = true; }, () => { leaf.hidden = true; });
    }
  }
}

