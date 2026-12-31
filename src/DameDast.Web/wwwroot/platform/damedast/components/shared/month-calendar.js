import { escapeHtml as esc, today } from "../../../../finance.js";
import { locale, localizedNumber, t, getLanguage } from "../../../../i18n.js";
import { monthBounds, monthLabel, monthOf, shiftMonth, validMonth } from "../../../../calendar.js";
import { shiftDay, weekday } from "../../../../planner.js";
import { dayHoliday } from "../../../../holidays.js";
import { preferences } from "../../../../preferences.js";
import { bilingual } from "../../../shared/text.js";

const weekdayStart = "2024-06-01";
export const gregorianMonth = day => day.slice(0,7);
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
export function calendarMarkup(month, currentDay, system="persian") {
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
    days.push('<time datetime="'+day+'" class="'+classes+'" '+(!outside && day===currentDay ? 'aria-current="date"' : "")+'><span>'+localizedNumber(number)+'</span></time>');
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
    '<div class="desk-calendar-days" style="--calendar-rows:'+(count/7+1)+'" aria-label="'+esc(title)+'">'+labels.map(label=>'<span class="desk-weekday">'+esc(label)+'</span>').join("")+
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
