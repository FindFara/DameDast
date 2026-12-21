import test from "node:test";
import assert from "node:assert/strict";
import { JSDOM } from "jsdom";
import { deskWidgets, shiftDeskCalendar } from "../src/DameDast.Web/wwwroot/platform/damedast/widgets.js";
import { setLanguage } from "../src/DameDast.Web/wwwroot/i18n.js";
import { today } from "../src/DameDast.Web/wwwroot/finance.js";

test("both calendars hide Today in the current month and remove external footer actions",()=>{
 setLanguage("fa");
 for(const key of ["calendar","gregorian-calendar"]){
  const document=new JSDOM(deskWidgets(key,{today:today(),records:[]})).window.document;
  const calendar=document.querySelector("[data-desk-calendar]");
  const month=calendar.dataset.deskCalendar;
  assert.equal(document.querySelector('[data-desk-month="today"]'),null);
  assert.equal(document.querySelector(".desk-calendar-links,a,hr,[data-desk-action='convert-date']"),null);
  assert.equal(document.querySelector('[data-desk-month="-1"]').textContent,"›");
  assert.equal(document.querySelector('[data-desk-month="-1"] span').dir,"ltr");
  assert.equal(document.querySelector('[data-desk-month="1"]').textContent,"‹");
  shiftDeskCalendar(document.querySelector('[data-desk-month="-1"]'));
  assert.notEqual(calendar.dataset.deskCalendar,month);
  assert.ok(document.querySelector('[data-desk-month="today"]'));
  shiftDeskCalendar(document.querySelector('[data-desk-month="1"]'));
  assert.equal(calendar.dataset.deskCalendar,month);
  assert.equal(document.querySelector('[data-desk-month="today"]'),null);
  shiftDeskCalendar(document.querySelector('[data-desk-month="1"]'));
  shiftDeskCalendar(document.querySelector('[data-desk-month="today"]'));
  assert.equal(calendar.dataset.deskCalendar,month);
  assert.equal(document.querySelector('[data-desk-month="today"]'),null);
  assert.equal(document.activeElement.dataset.deskMonth,"-1");
 }
});

test("Gregorian widget uses civil month boundaries, leap years and independent month navigation",()=>{
 setLanguage("en");
 const document=new JSDOM(deskWidgets("gregorian-calendar",{today:"2028-02-29",records:[]})+deskWidgets("calendar",{today:"2028-02-29",records:[]})).window.document;
 const calendar=document.querySelector('[data-calendar-system="gregory"]');
 const persian=document.querySelector('[data-calendar-system="persian"]');
 const persianMonth=persian.dataset.deskCalendar;
 assert.equal(calendar.dataset.deskCalendar,"2028-02");
 assert.equal(calendar.querySelectorAll("time").length,29);
 assert.equal(calendar.querySelector("time").dateTime,"2028-02-01");
 assert.equal(calendar.querySelector('[aria-current="date"]').dateTime,"2028-02-29");
 assert.equal(calendar.querySelector('[data-desk-month="-1"]').textContent,"‹");
 assert.equal(calendar.querySelector('[data-desk-month="1"]').textContent,"›");
 shiftDeskCalendar(calendar.querySelector('[data-desk-month="-1"]'));
 assert.equal(calendar.dataset.deskCalendar,"2028-01");
 shiftDeskCalendar(calendar.querySelector('[data-desk-month="-1"]'));
 assert.equal(calendar.dataset.deskCalendar,"2027-12");
 assert.equal(calendar.querySelectorAll("time").length,31);
 assert.equal(persian.dataset.deskCalendar,persianMonth);
 const century=new JSDOM(deskWidgets("gregorian-calendar",{today:"2100-02-28",records:[]})).window.document;
 assert.equal(century.querySelectorAll("time").length,28);
});

test("Gregorian numerals stay Latin in Persian UI, including headings and after navigation",()=>{
 setLanguage("fa");
 const document=new JSDOM(deskWidgets("gregorian-calendar",{today:today(),records:[]})).window.document;
 const calendar=document.querySelector('[data-calendar-system="gregory"]');
 const assertDigits=()=>{
  const days=[...calendar.querySelectorAll("time")].map(node=>node.textContent);
  assert.deepEqual(days,Array.from({length:days.length},(_,index)=>String(index+1)));
  assert.match(calendar.querySelector(".desk-calendar-heading strong").textContent,/[0-9]{4}/);
  assert.doesNotMatch(calendar.textContent,/[۰-۹٠-٩]/);
 };
 assertDigits();
 shiftDeskCalendar(calendar.querySelector('[data-desk-month="-1"]'));
 assertDigits();
 shiftDeskCalendar(calendar.querySelector('[data-desk-month="today"]'));
 assertDigits();
});
