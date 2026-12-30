import { escapeHtml as esc } from "../../finance.js";
import { bilingual } from "../shared/text.js";
import { workspaceIcon } from "../shared/workspace-icons.js";

// Section shortcuts use the same glyphs as widget selection and module menus.
const sections = [
  ["transactions", "transactions", "Transactions", "تراکنش‌ها"],
  ["accounts", "accounts", "Accounts", "حساب‌ها"],
  ["installments", "installments", "Installments", "اقساط"],
  ["savings", "savings", "Financial goals", "اهداف مالی"],
  ["budgets", "budgets", "Budgets", "بودجه‌بندی"],
  ["assets", "assets", "Investments", "سرمایه‌گذاری"],
  ["market", "market", "Market", "بازار"],
  ["reports", "reports", "Reports", "گزارش‌ها"],
];

export function financeShortcuts(pages) {
  return `<div class="dastpor-shortcut-carousel"><nav class="dastpor-shortcuts" dir="rtl" aria-label="${bilingual("Finance sections", "بخش‌های مالی")}">
    ${sections.filter(([key]) => pages.includes(key)).map(([key, glyph, en, fa]) => `<a href="#${key}">${workspaceIcon(glyph)}<span>${esc(bilingual(en, fa))}</span></a>`).join("")}
    </nav><button type="button" class="dastpor-shortcut-arrow dastpor-shortcut-next" aria-label="${bilingual("More finance sections", "نمایش بخش‌های مالی بیشتر")}" hidden>${workspaceIcon("chevronLeft")}</button><button type="button" class="dastpor-shortcut-arrow dastpor-shortcut-previous" aria-label="${bilingual("Previous finance sections", "نمایش بخش‌های مالی قبلی")}" hidden>${workspaceIcon("chevronRight")}</button></div>`;
}

export function attachFinanceShortcuts(root) {
  const carousel = root.querySelector(".dastpor-shortcut-carousel");
  const track = carousel?.querySelector(".dastpor-shortcuts");
  const next = carousel?.querySelector(".dastpor-shortcut-next");
  const previous = carousel?.querySelector(".dastpor-shortcut-previous");
  if (!track || !next || !previous) return () => {};
  // Compare rendered edges: works with RTL scrollLeft conventions and fractional pixels.
  const update = () => {
    const bounds = track.getBoundingClientRect();
    const first = track.firstElementChild, last = track.lastElementChild;
    const more = !!last && last.getBoundingClientRect().left < bounds.left - 2;
    const earlier = !!first && first.getBoundingClientRect().right > bounds.right + 2;
    next.hidden = !more; previous.hidden = !earlier;
    carousel.classList.toggle("has-more", more);
    carousel.classList.toggle("has-previous", earlier);
  };
  const scroll = direction => track.scrollBy({ left: direction * Math.max(120, track.clientWidth * .65), behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
  const advance = () => scroll(-1), retreat = () => scroll(1);
  const observer = globalThis.ResizeObserver ? new ResizeObserver(update) : null;
  observer?.observe(track);
  track.addEventListener("scroll", update, { passive: true });
  next.addEventListener("click", advance);
  previous.addEventListener("click", retreat);
  update();
  return () => { observer?.disconnect(); track.removeEventListener("scroll", update); next.removeEventListener("click", advance); previous.removeEventListener("click", retreat); };
}
