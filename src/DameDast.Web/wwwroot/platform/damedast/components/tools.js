import { escapeHtml as esc } from "../../../finance.js";
import { t } from "../../../i18n.js";
import { googleServices, googleServiceIcon } from "../../../google-services.js";
import { bilingual } from "../../shared/text.js";
import { bookmarkUrl } from "../bookmarks.js";
import { widgetButton as btn, widgetControls } from "../../shared/widget-button.js";

const extraServices = [
  { id: "keep", name: "Keep", url: "https://keep.google.com/" },
  { id: "slides", name: "Slides", url: "https://docs.google.com/presentation/" },
  { id: "forms", name: "Forms", url: "https://docs.google.com/forms/" },
  { id: "maps", name: "Maps", url: "https://maps.google.com/" }
];
export const shortcutGroups = Object.freeze({
  tools: [...googleServices, ...extraServices],
  banking: [
    { name: "Loans", fa: "وام", mark: "▤" }, { name: "Credit check", fa: "اعتبارسنجی", mark: "✓" },
    { name: "Cheque inquiry", fa: "چک صیادی", mark: "▱" }, { name: "Card to IBAN", fa: "کارت به شبا", mark: "▰" },
    { name: "Account to IBAN", fa: "حساب به شبا", mark: "▦" }, { name: "Postal code", fa: "کد پستی", mark: "⌂" }
  ],
  games: [
    { name: "2048", mark: "2048" }, { name: "Block puzzle", fa: "بازی بلوکی", mark: "▥" },
    { name: "Driving", fa: "جاده‌ای", mark: "🚗" }, { name: "Platformer", fa: "سکوبازی", mark: "★" },
    { name: "Maze", fa: "هزارتو", mark: "◉" }
  ]
});
// Choose the arrangement with the largest square cells for the selected footprint.
export function toolGridShape(count,width=3,height=3) {
 if(!count)return {columns:1,rows:1};
 let best={columns:1,rows:count,score:0};
 for(let columns=1;columns<=count;columns++){
  const rows=Math.ceil(count/columns);
  const score=Math.min(width/columns,Math.max(.5,height-.36)/rows);
  if(score>best.score || (score===best.score && rows*columns<best.rows*best.columns))best={columns,rows,score};
 }
 return {columns:best.columns,rows:best.rows};
}
export function toolMark(item) { return item.mark || googleServiceIcon(item.id); }

export function serviceGroupMarkup(key, configured = {}, selected = null, size={width:3,height:3}) {
  let items = shortcutGroups[key] || [];
  if(key==="tools" && Array.isArray(selected))items=items.filter(item=>selected.includes(item.id));
  if(key==="tools")configured={};
  const shape=key==="tools" ? toolGridShape(items.length,size.width,size.height) : {columns:3,rows:Math.max(1,Math.ceil(items.length/3))};
  return `${key==="tools" ? widgetControls([btn(bilingual("Choose tools","انتخاب ابزارها"),"choose-tools","plus")]) : `<div class="desk-links-heading">${btn(bilingual("Configure shortcuts", "تنظیم میان‌برها"), "configure-shortcuts", "⚙").replace('data-desk-action="configure-shortcuts"', 'data-desk-action="configure-shortcuts" data-shortcut-group="' + key + '"')}</div>`}<div class="desk-service-grid ${key==="tools" ? "desk-tools-icon-grid" : ""}" style="--tool-cols:${shape.columns};--tool-rows:${shape.rows}">${items.map(item => {
    const url = bookmarkUrl(configured[item.id || item.name] || item.url);
    const label = item.fa ? bilingual(item.name, item.fa) : t(item.name);
    const content = `<i aria-hidden="true">${toolMark(item)}</i>${key==="tools" ? "" : `<span>${esc(label)}</span>`}`;
    return url ? `<a href="${esc(url)}" title="${esc(label)}" aria-label="${esc(label)}" target="_blank" rel="noopener noreferrer">${content}</a>`
      : `<button type="button" disabled title="${bilingual("No service configured", "سرویس تنظیم نشده است")}">${content}</button>`;
  }).join("")}</div>`;
}

export default function render(c) { return serviceGroupMarkup("tools",c.shortcutDestinations,c.toolIds,c.widgetSize); }
