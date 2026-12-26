import { clockShell } from "./shared/clock.js";
const flipNumber = (value, locale) => new Intl.NumberFormat(locale, { minimumIntegerDigits: 2, useGrouping: false }).format(value);
function flipUnit(part, value) {
  return `<span class="workspace-flip-unit" data-flip-part="${part}" data-flip-value="${value}" aria-hidden="true"><span data-flip-digit>${value}</span><span class="workspace-flip-leaf" data-flip-leaf hidden>${value}</span><i class="workspace-flip-hinge workspace-flip-hinge-start"></i><i class="workspace-flip-hinge workspace-flip-hinge-end"></i></span>`;
}


export function render({parts,text,now,digitLocale}) { return clockShell("flip-clock",now,text,`<span class="workspace-flip-dial" dir="ltr">${flipUnit("hours", flipNumber(parts.hour, digitLocale))}${flipUnit("minutes", flipNumber(parts.minute, digitLocale))}</span>`); }
export function refresh(clock,parts,text,digitLocale) {
for (const [part, value] of [["hours", parts.hour], ["minutes", parts.minute]]) {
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
