import { bookmarkPresets, bookmarkIcon, bookmarkChoices } from "../src/DameDast.Web/wwwroot/platform/damedast/shortcuts.js";
import { readFile } from "node:fs/promises";
import test from "node:test";
import assert from "node:assert/strict";
import { parseHTML } from "linkedom";
import { JSDOM } from "jsdom";
import { bookmarkUrl, bookmarkDialogMarkup, bookmarkData } from "../src/DameDast.Web/wwwroot/platform/damedast/bookmarks.js";
import { translatorMarkup, deskWidgets, serviceGroupMarkup } from "../src/DameDast.Web/wwwroot/platform/damedast/widgets.js";
import { DeskController } from "../src/DameDast.Web/wwwroot/platform/damedast/controller.js";
import { validateProductivity } from "../src/DameDast.Web/wwwroot/productivity.js";
import { taskPanelMarkup } from "../src/DameDast.Web/wwwroot/platform/sarosamoon/task-panel.js";
import { setLanguage, setTheme, getTheme, effectiveTheme, applyPreferences } from "../src/DameDast.Web/wwwroot/i18n.js";

test("bookmark input rejects executable URLs and escapes saved user content", () => {
  for (const value of ["javascript:alert(1)", "data:text/html,test", "file:///etc/passwd", "not a URL"])
    assert.equal(bookmarkUrl(value), null);
  assert.equal(bookmarkUrl(" https://example.com/a?q=hello "), "https://example.com/a?q=hello");
  const {document} = parseHTML(bookmarkDialogMarkup({ data: { title: '<script>alert(1)</script>', url: 'https://example.com/?q="safe"' } }));
  assert.equal(document.querySelector("script"), null);
  assert.equal(document.querySelector('[name="title"]').value, "<script>alert(1)</script>");
  assert.equal(document.querySelector('[name="url"]').getAttribute("dir"), "ltr");
  assert.ok(document.querySelector(".bookmark-import").disabled);
});

test("translator links encode input and do not claim a connected translation service", () => {
  setLanguage("en");
  const {document} = new JSDOM(translatorMarkup({ source: "fa", target: "de", text: '<img src=x onerror=alert(1)> & hello' })).window;
  assert.equal(document.querySelector("img"), null);
  assert.equal(document.querySelector("textarea").value, "<img src=x onerror=alert(1)> & hello");
  const url = new URL(document.querySelector("[data-translation-link]").href);
  assert.equal(url.searchParams.get("tl"), "de");
  assert.equal(url.searchParams.get("text"), "<img src=x onerror=alert(1)> & hello");
  assert.match(document.querySelector(".desk-translator-result").textContent, /not connected/);
});

test("widget preferences and drafts remain scoped to the current account and instance", context => {
  const old = globalThis.localStorage;
  context.after(() => { if(old === undefined) delete globalThis.localStorage; else globalThis.localStorage = old; });
  const values = new Map();
  globalThis.localStorage = { getItem:key=>values.get(key), setItem:(key,value)=>values.set(key,value) };
  const platform = { scope:"guest" };
  const controller = new DeskController(platform);
  controller.patch("one", { panel:{noteDraft:"private draft"}, translator:{text:"translation draft"} });
  assert.equal(controller.context({}, {id:"one"}).panel.noteDraft, "private draft");
  assert.equal(controller.context({}, {id:"two"}).panel.noteDraft, undefined);
  platform.scope = "google:other";
  assert.equal(controller.context({}, {id:"one"}).panel.noteDraft, undefined);
  platform.scope = "guest";
  assert.equal(controller.context({}, {id:"one"}).draft.text, "translation draft");
});

test("note privacy removes private content from rendered markup and accessible content", () => {
  const c = { today:"2026-12-20", now:"2026-12-20T12:00Z", records:[{id:"n",kind:"note",data:{title:"secret title",body:"secret body"}}],
    panel:{tab:"notes", private:true, noteDraft:"secret draft"} };
  const html = taskPanelMarkup(c);
  assert.doesNotMatch(html, /secret title|secret body|secret draft/);
  const {document} = parseHTML(html);
  assert.equal(document.querySelector("textarea"), null);
  assert.equal(document.querySelector('[data-desk-action="notes-privacy"]').getAttribute("aria-pressed"), "true");
});

test("task panel includes undated and future open tasks and completion uses existing record actions", () => {
  const records = [
    {id:"future",kind:"calendarEvent",data:{kind:"task",repeat:"none",startDate:"2027-01-01",done:false,title:"future task"}},
    {id:"note",kind:"note",data:{title:"list",checklist:[{id:"item",text:"undated task",done:false}]}}
  ];
  const {document} = parseHTML(taskPanelMarkup({records,today:"2026-12-20",now:"2026-12-20T12:00Z"}));
  assert.equal(document.querySelectorAll(".desk-task-items li").length, 2);
  assert.ok(document.querySelector('[data-action="task-toggle"][data-id="future"]'));
  assert.ok(document.querySelector('[data-action="todo-toggle"][data-task-id="item"]'));
});

test("bookmarks are not limited to four and unsafe stored URLs cannot become links", () => {
  const records = Array.from({length:9},(_,i)=>({id:String(i),kind:"bookmark",data:{title:"Link "+i,url:"https://example.com/"+i,tags:["quick"]}}));
  records.push({id:"unsafe",kind:"bookmark",data:{title:"Unsafe",url:"javascript:alert(1)"}});
  const {document} = parseHTML(deskWidgets("bookmarks",{records}));
  assert.equal(document.querySelectorAll(".desk-link-tiles a").length,9);
  assert.equal(document.querySelector('[href^="javascript:"]'),null);
});

test("bookmark creation satisfies existing validation and editing preserves clip metadata", () => {
  const created = bookmarkData("New link","https://example.com/",null,true);
  validateProductivity("bookmark",created,[]);
  assert.deepEqual(created.tags,["quick"]);
  const previous = { data:{title:"Old",url:"https://example.org/",excerpt:"Saved excerpt",tags:["read"],source:"clip"} };
  const edited = bookmarkData("Changed","https://example.com/",previous);
  validateProductivity("bookmark",edited,[]);
  assert.equal(edited.excerpt,"Saved excerpt");
  assert.equal(edited.source,"clip");
  assert.deepEqual(edited.tags,["read"]);
  assert.equal(bookmarkUrl("https://name:password@example.com/"),null);
});

test("bookmark presets use bundled icons, match exact service hosts, and retain safe saved choices",async()=>{
 assert.equal(bookmarkPresets.length,8);
 for(const item of bookmarkPresets){
  assert.equal(bookmarkIcon(item.url),item.icon);
  assert.ok((await readFile(new URL("../src/DameDast.Web/wwwroot"+item.icon,import.meta.url))).length>100);
  assert.match(deskWidgets("bookmark",{widgetConfiguration:{url:item.url,title:item.name}}),/<img /);
 }
 assert.equal(bookmarkIcon("https://chatgpt.com.evil.example/"),null);
 assert.equal(bookmarkIcon("javascript:alert(1)"),null);
 const choices=bookmarkChoices([{data:{title:"Saved",url:"https://example.com/"}},{data:{title:"Unsafe",url:"javascript:alert(1)"}}]);
 assert.equal(choices.length,9);assert.equal(choices.at(-1).title,"Saved");
});
test("everyday tools have fixed URLs, include Gemini and respect the selected tool IDs",()=>{
 const {document}=parseHTML(serviceGroupMarkup("tools",{gmail:"https://evil.example/"},["gmail","gemini"]));
 assert.equal(document.querySelectorAll("a").length,2);
 assert.ok(document.querySelector('a[href="https://mail.google.com/"]'));
 assert.ok(document.querySelector('a[href="https://gemini.google.com/"]'));
 assert.equal(document.querySelector('[data-desk-action="configure-shortcuts"]'),null);
});
