import { bookmarkMark } from "./shortcuts.js";
import { toolMarkup } from "../../desk-tool-ui.js";
import { workoutTimerPage } from "../../exercise-ui.js";
import { escapeHtml as esc, today } from "../../finance.js";
import { locale, localizedNumber, t, getLanguage } from "../../i18n.js";
import { monthBounds, monthLabel, monthOf, shiftMonth, validMonth } from "../../calendar.js";
import { shiftDay, weekday } from "../../planner.js";
import { dayHoliday } from "../../holidays.js";
import { preferences } from "../../preferences.js";
import { googleServices, googleServiceIcon } from "../../google-services.js";
import { deskMarketQuote, marketMark, defaultMarketSymbols } from "../../desk-markets.js";
import { instruments } from "../../market-catalog.js";
import { bilingual } from "../shared/text.js";
import { bookmarkUrl } from "./bookmarks.js";

const timeZone = "Asia/Tehran";
const weekdayStart = "2024-06-01";
const glyph = (kind = "search") => kind === "search"
  ? '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/></svg>'
  : '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M7 17H5a4 4 0 1 1 1-8 6 6 0 0 1 11-2 5 5 0 0 1 1 10h-2"/><path d="m8 20 8-8M8 12l8 8"/></svg>';
const btn = (label, action, symbol) => `<button type="button" class="platform-icon desk-icon-control" data-desk-action="${action}" aria-label="${esc(label)}" title="${esc(label)}">${symbol}</button>`;

function clockWidget(c) {
  const events = dayHoliday(c.today, preferences()).events;
  return `<div class="desk-clock-widget" data-desk-clock>
    <div class="desk-clock-reading"><time class="widget-value" data-platform-clock dir="ltr"></time><span data-desk-clock-date></span><small data-desk-secondary-date></small></div>
    <div class="desk-weather">${glyph("weather")}<small>${t("Weather unavailable")}</small></div>
    ${events.length ? `<div class="desk-events"><ul>${events.map(event => `<li>${esc(event.title || event.name || "")}</li>`).join("")}</ul></div>` : ""}
  </div>`;
}
export function refreshDeskClocks(root, now = new Date()) {
  const clocks = root.querySelectorAll("[data-desk-clock]");
  if (!clocks.length) return;
  const digital = new Intl.DateTimeFormat(locale(), { timeStyle: "short", timeZone }).format(now);
  const date = new Intl.DateTimeFormat(locale(), { weekday: "long", day: "numeric", month: "long", timeZone }).format(now);
  const secondary = new Intl.DateTimeFormat(getLanguage() === "fa" ? "fa-IR-u-ca-gregory" : "en-US", { day: "numeric", month: "short", year: "numeric", timeZone }).format(now);
  for (const clock of clocks) {
    clock.querySelector("[data-platform-clock]").textContent = digital;
    clock.querySelector("[data-desk-clock-date]").textContent = date;
    const label = clock.querySelector("[data-desk-secondary-date]");
    if (label) label.textContent = secondary;
  }
}
const gregorianMonth = day => day.slice(0,7);
const validGregorianMonth = value => /^[1-9]\d{3}-(0[1-9]|1[0-2])$/.test(value);
function shiftGregorianMonth(month, step) {
  const [year,number]=month.split("-").map(Number);
  return new Date(Date.UTC(year,number-1+step,1)).toISOString().slice(0,7);
}
function gregorianBounds(month) {
  const [year,number]=month.split("-").map(Number);
  return {start:new Date(Date.UTC(year,number-1,1)).toISOString().slice(0,10),
    end:new Date(Date.UTC(year,number,1)).toISOString().slice(0,10)};
}
function calendarMarkup(month, currentDay, system="persian") {
  const gregorian=system==="gregory",rtl=getLanguage()==="fa";
  const {start,end}=gregorian ? gregorianBounds(month) : monthBounds(month);
  const firstDay=rtl || !gregorian ? 6 : 1;
  const first=(weekday(start)-firstDay+7)%7;
  const prefs=preferences(),days=[];
  const daysInMonth=Math.round((Date.parse(end)-Date.parse(start))/86400000);
  const count=Math.ceil((first+daysInMonth)/7)*7;
  const persianDay=new Intl.DateTimeFormat("en-US-u-ca-persian-nu-latn",{day:"numeric",timeZone:"UTC"});
  for(let index=0;index<count;index++) {
    const day=shiftDay(start,index-first),outside=day<start || day>=end;
    const number=gregorian ? Number(day.slice(8)) : Number(persianDay.format(new Date(day+"T12:00Z")));
    const holiday=dayHoliday(day,prefs);
    const classes=[outside ? "is-outside-month" : "is-current-month",!outside && (holiday.weekend || holiday.events.length) ? "is-holiday" : ""].filter(Boolean).join(" ");
    days.push('<time datetime="'+day+'" class="'+classes+'" '+(!outside && day===currentDay ? 'aria-current="date"' : "")+'>'+localizedNumber(number)+'</time>');
  }
  const shortDay=new Intl.DateTimeFormat(locale(),{weekday:"narrow",timeZone:"UTC"});
  const weekStart=firstDay===6 ? weekdayStart : "2024-06-03";
  const labels=Array.from({length:7},(_,index)=>shortDay.format(new Date(shiftDay(weekStart,index)+"T12:00Z")));
  const title=gregorian ? new Intl.DateTimeFormat(rtl ? "fa-IR-u-ca-gregory" : "en-US-u-ca-gregory",
    {month:"long",year:"numeric",timeZone:"UTC"}).format(new Date(start+"T12:00Z")) : monthLabel(month);
  const otherMonth=gregorian ? monthLabel(monthOf(start)) : new Intl.DateTimeFormat(rtl ? "fa-IR-u-ca-gregory" : "en-US",
    {month:"short",year:"numeric",timeZone:"UTC"}).format(new Date(start+"T12:00Z"));
  const islamic=new Intl.DateTimeFormat(rtl ? "fa-IR-u-ca-islamic" : "en-US-u-ca-islamic",
    {month:"long",timeZone:"UTC"}).format(new Date(start+"T12:00Z"));
  const control=(step,mark,label)=>'<button type="button" class="platform-icon" data-desk-month="'+step+'" aria-label="'+esc(label)+'"><span aria-hidden="true" dir="ltr">'+mark+'</span></button>';
  const currentMonth=gregorian ? gregorianMonth(currentDay) : monthOf(currentDay);
  const markup = '<div class="desk-calendar-heading">'+control(-1,rtl ? "›" : "‹",bilingual("Previous month","ماه قبل"))+'<strong>'+esc(title)+'</strong>'+control(1,rtl ? "‹" : "›",bilingual("Next month","ماه بعد"))+'</div>'+
    '<p class="desk-calendar-secondary">'+esc(otherMonth)+' · '+esc(islamic)+'</p>'+
    '<div class="desk-calendar-days" aria-label="'+esc(title)+'">'+labels.map(label=>'<span class="desk-weekday">'+esc(label)+'</span>').join("")+
    days.join("")+'</div>'+
    (month!==currentMonth ? '<footer class="desk-calendar-footer"><button type="button" class="platform-button platform-action calendar-today" data-desk-month="today">'+t("Today")+'</button></footer>' : "");
  return gregorian ? markup.replace(/[۰-۹٠-٩]/g,digit => String("۰۱۲۳۴۵۶۷۸۹٠١٢٣٤٥٦٧٨٩".indexOf(digit) % 10)) : markup;
}
export function shiftDeskCalendar(button) {
  const calendar=button.closest("[data-desk-calendar]");
  if(!calendar) return;
  const gregorian=calendar.dataset.calendarSystem==="gregory",system=gregorian ? "gregory" : "persian";
  const currentDay=today();
  const month=button.dataset.deskMonth==="today" ? (gregorian ? gregorianMonth(currentDay) : monthOf(currentDay))
    : (gregorian ? shiftGregorianMonth : shiftMonth)(calendar.dataset.deskCalendar,Number(button.dataset.deskMonth));
  if(gregorian ? !validGregorianMonth(month) : !validMonth(month) || !validMonth(shiftMonth(month,1))) return;
  calendar.dataset.deskCalendar=month;
  calendar.innerHTML=calendarMarkup(month,currentDay,system);
  const focus=button.dataset.deskMonth==="today" ? "-1" : button.dataset.deskMonth;
  calendar.querySelector('[data-desk-month="'+focus+'"]')?.focus();
}
function bookmarkTile(record) {
  const href = bookmarkUrl(record.data.url);
  if (!href) return "";
  const url = new URL(href);
  const title = record.data.title || url.hostname;
  const service = googleServices.find(item => new URL(item.url).hostname === url.hostname);
  const mark = service ? googleServiceIcon(service.id) : esc(Array.from(title)[0].toLocaleUpperCase(locale()));
  return `<li draggable="true" data-bookmark-id="${esc(record.id)}"><a href="${esc(href)}" title="${esc(title)}" target="_blank" rel="noopener noreferrer"><i aria-hidden="true">${mark}</i><span dir="auto">${esc(title)}</span></a>
    <details class="desk-bookmark-menu"><summary aria-label="${esc(t("More"))} · ${esc(title)}">⋯</summary><div>
      <button type="button" data-desk-action="edit-bookmark" data-id="${record.id}">${t("Edit")}</button>
      <button type="button" data-desk-action="move-bookmark" data-id="${record.id}" data-step="-1">${bilingual("Move earlier", "انتقال به قبل")}</button>
      <button type="button" data-desk-action="move-bookmark" data-id="${record.id}" data-step="1">${bilingual("Move later", "انتقال به بعد")}</button>
      <button type="button" data-action="delete" data-id="${record.id}" data-kind="bookmark">${t("Delete")}</button>
    </div></details></li>`;
}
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
export function serviceGroupMarkup(key, configured = {}, selected = null, size={width:3,height:3}) {
  let items = shortcutGroups[key] || [];
  if(key==="tools" && Array.isArray(selected))items=items.filter(item=>selected.includes(item.id));
  if(key==="tools")configured={};
  const shape=key==="tools" ? toolGridShape(items.length,size.width,size.height) : {columns:3,rows:Math.max(1,Math.ceil(items.length/3))};
  return `${key==="tools" ? "" : `<div class="desk-links-heading">${btn(bilingual("Configure shortcuts", "تنظیم میان‌برها"), "configure-shortcuts", "⚙").replace('data-desk-action="configure-shortcuts"', 'data-desk-action="configure-shortcuts" data-shortcut-group="' + key + '"')}</div>`}<div class="desk-service-grid ${key==="tools" ? "desk-tools-icon-grid" : ""}" style="--tool-cols:${shape.columns};--tool-rows:${shape.rows}">${items.map(item => {
    const url = bookmarkUrl(configured[item.id || item.name] || item.url);
    const label = item.fa ? bilingual(item.name, item.fa) : t(item.name);
    const content = `<i aria-hidden="true">${item.mark || googleServiceIcon(item.id)}</i>${key==="tools" ? "" : `<span>${esc(label)}</span>`}`;
    return url ? `<a href="${esc(url)}" title="${esc(label)}" aria-label="${esc(label)}" target="_blank" rel="noopener noreferrer">${content}</a>`
      : `<button type="button" disabled title="${bilingual("No service configured", "سرویس تنظیم نشده است")}">${content}</button>`;
  }).join("")}</div>`;
}
export function translatorMarkup(draft = {}) {
  const languages = [["fa", "فارسی"], ["en", "English"], ["de", "Deutsch"], ["tr", "Türkçe"], ["ar", "العربية"]];
  const select = (name, value) => `<select name="${name}" aria-label="${bilingual(name === "source" ? "Source language" : "Target language", name === "source" ? "زبان مبدأ" : "زبان مقصد")}">${languages.map(([id, label]) => `<option value="${id}" ${id === value ? "selected" : ""}>${label}</option>`).join("")}</select>`;
  const source = languages.some(([id]) => id === draft.source) ? draft.source : "fa";
  const target = languages.some(([id]) => id === draft.target) ? draft.target : "en";
  const text = String(draft.text || "").slice(0,5000);
  const url = "https://translate.google.com/?sl=" + source + "&tl=" + target + "&text=" + encodeURIComponent(text) + "&op=translate";
  return `<div class="desk-translator" data-translator><div class="desk-translator-bar">${select("source", source)}${btn(bilingual("Swap languages", "جابه‌جایی زبان‌ها"), "swap-languages", "⇄")}${select("target", target)}${btn(bilingual("Expand", "بزرگ‌نمایی"), "expand-translator", "⤢")}</div>
    <textarea name="text" maxlength="5000" dir="auto" aria-label="${bilingual("Text to translate", "متن برای ترجمه")}" placeholder="${bilingual("Enter your text", "متن مورد نظرت را وارد کن")}">${esc(text)}</textarea>
    <div class="desk-translator-result">${bilingual("Translation service is not connected.", "سرویس ترجمه متصل نیست.")}</div>
    <div class="desk-translator-actions">${btn(t("Copy"), "copy-source", "⧉")}<button type="button" class="platform-icon" disabled aria-label="${bilingual("Copy translation unavailable", "کپی ترجمه در دسترس نیست")}">⧉</button><a data-translation-link href="${esc(url)}" target="_blank" rel="noopener noreferrer">${t("Open translation")} ↗</a></div>
    <output class="desk-status" data-copy-status role="status"></output></div>`;
}
function pricesMarkup(c) {
  const selected=c.marketSymbols || defaultMarketSymbols;
  return `<div class="desk-links-heading desk-prices-tools"><strong>${esc(c.widgetConfiguration?.title || bilingual("Markets","ویجت ارز"))}</strong>${btn(bilingual("Choose prices","انتخاب ارزها"),"choose-prices","＋")}${btn(t("Edit"),"edit-prices","⋯")}</div><ul class="desk-prices ${c.priceEditing ? "is-editing" : ""}">${selected.map(symbol=>{
    const item=instruments.find(item=>item.symbol===symbol);if(!item)return "";
    const quote=deskMarketQuote(symbol,c.marketData,c.now),label=item.nameFa;
    const unit=quote?.unit || (item.unit.startsWith("USD") ? "USD" : "toman");
    const detail=label+" · "+(unit==="USD" ? "دلار" : "تومان");
    return `<li data-market-symbol="${esc(symbol)}"><div class="desk-market-identity"><span class="desk-market-mark">${marketMark(symbol)}</span>
      <span class="desk-market-name"><b dir="ltr" lang="en" title="${esc(item.name)}">${esc(symbol)}</b><small dir="rtl" lang="fa" title="${esc(detail)}">${esc(detail)}</small></span></div>
      <div class="desk-price-value"><strong dir="ltr">${quote ? localizedNumber(quote.price) : "—"}</strong>
      ${quote?.change!=null ? `<small data-trend="${quote.change<0 ? "down" : "up"}" dir="ltr">${localizedNumber(Math.abs(quote.change),2)}% ${quote.change<0 ? "↓" : "↑"}</small>` : ""}
      ${quote?.delayed ? `<small class="desk-market-delayed">${bilingual("Delayed","با تأخیر")}</small>` : ""}</div>
      ${c.priceEditing ? `<button type="button" class="desk-price-remove" data-desk-action="remove-price" data-symbol="${esc(symbol)}" aria-label="${t("Delete")} · ${esc(label)}">×</button>` : ""}</li>`;
  }).join("")}</ul>${!c.marketData ? `<p class="desk-status">${bilingual("Prices unavailable","قیمت‌ها در دسترس نیستند")}</p>` : ""}`;
}
export function deskWidgets(key, c) {
  switch (key) {
    case "bookmark": {
      const item=c.widgetConfiguration || {};
      const href=bookmarkUrl(item.url);
      const title=item.title || bilingual("Bookmark","بوکمارک");
      return href ? `<a class="workspace-bookmark" href="${esc(href)}" title="${esc(title)}" target="_blank" rel="noopener noreferrer"><i aria-hidden="true">${bookmarkMark(href,title)}</i><span>${esc(title)}</span></a>` : "";
    }
    case "calculator": return toolMarkup(c,{id:c.widgetId,type:"calculator"});
    case "key-generator": return toolMarkup(c,{id:c.widgetId,type:"keyGenerator"});
    case "stopwatch": return workoutTimerPage({embedded:true,mode:"stopwatch"});
    case "timer": return workoutTimerPage({embedded:true,mode:"timer"});
    case "clock": return clockWidget(c);
    case "calendar":
    case "gregorian-calendar": {
      const gregorian=key==="gregorian-calendar",system=gregorian ? "gregory" : "persian";
      const month=gregorian ? gregorianMonth(c.today) : monthOf(c.today);
      return `<div class="desk-calendar-widget" data-desk-calendar="${month}" data-calendar-system="${system}">${calendarMarkup(month,c.today,system)}</div>`;
    }
    case "quick-links":
    case "bookmarks": {
      const order = c.bookmarkOrder || [];
      const links = c.records.filter(record => record.kind === "bookmark" && !record.deleted && (key === "bookmarks" || record.data.tags?.includes("quick")));
      links.sort((a,b) => { const rank = id => order.includes(id) ? order.indexOf(id) : order.length; return rank(a.id) - rank(b.id); });
      return `<ul class="desk-link-tiles">${links.map(bookmarkTile).join("")}${Array.from({length:Math.max(1,12-links.length)}, () => `<li><button type="button" class="desk-add-link" data-desk-action="add-bookmark" data-quick="${key === "quick-links"}" aria-label="${bilingual("Add bookmark", "افزودن بوکمارک")}">＋</button></li>`).join("")}</ul>`;
    }
    case "search": return `<form class="desk-search-widget" data-platform-web-search role="search"><input name="query" type="search" maxlength="300" autocomplete="off" aria-label="${t("Search with Google")}" placeholder="${bilingual("Search Google", "جست‌وجو در گوگل")}"><button type="button" class="desk-search-extra" disabled aria-label="${bilingual("Voice search unavailable", "جست‌وجوی صوتی در دسترس نیست")}">♩</button><button type="button" class="desk-search-extra" disabled aria-label="${bilingual("Image search unavailable", "جست‌وجوی تصویری در دسترس نیست")}">▧</button><button class="search-submit" aria-label="${t("Search with Google")}">${glyph()}</button></form>`;
    case "tools": case "banking": case "games": return serviceGroupMarkup(key, c.shortcutDestinations,c.toolIds,c.widgetSize);
    case "translator": return translatorMarkup(c.draft);
    case "prices": return pricesMarkup(c);
    default: return "";
  }
}
