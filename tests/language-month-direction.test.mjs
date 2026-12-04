import test from 'node:test';
import assert from 'node:assert/strict';
import {JSDOM} from 'jsdom';
import {languageCalendar} from '../src/DameDast.Web/wwwroot/language-calendar.js';
import {dateInMonth} from '../src/DameDast.Web/wwwroot/calendar.js';
import {LanguageController} from '../src/DameDast.Web/wwwroot/language-controller.js';
import {NotePageController} from '../src/DameDast.Web/wwwroot/keep-notes.js';
import {normalizeNote,prepareNoteSave,sanitizeNoteHtml} from '../src/DameDast.Web/wwwroot/keep-model.js';
import {editor} from '../src/DameDast.Web/wwwroot/keep-view.js';
function browser(t){const dom=new JSDOM('<!doctype html><body></body>',{url:'https://damedast.example'}),old={document:globalThis.document,window:globalThis.window,localStorage:globalThis.localStorage};Object.assign(globalThis,{document:dom.window.document,window:dom.window,localStorage:dom.window.localStorage});dom.window.HTMLDialogElement.prototype.showModal=function(){this.open=true;};dom.window.HTMLDialogElement.prototype.close=function(){this.open=false;this.dispatchEvent(new dom.window.Event('close'));};t.after(()=>{Object.assign(globalThis,old);dom.window.close();});}
const record=(kind,date,extra={})=>({id:crypto.randomUUID(),version:1,kind,data:{date,...extra}});

test('Persian month calendars cover leap Esfand and distinguish saved, missed, future and deleted entries',t=>{
 browser(t);const month='1403-12',day=n=>dateInMonth(month,n),records=[record('languageEssay',day(2),{body:'Done'}),{...record('languageEssay',day(4),{body:'Deleted'}),deleted:true},record('languageVocabulary',day(5),{words:[{term:'word'}],read:false})];
 document.body.innerHTML=languageCalendar({page:'languageEssays',records,today:day(15)},day(1));
 assert.equal(document.querySelectorAll('.language-month-day').length,30);
 assert.ok(document.querySelector(`[data-date="${day(2)}"]`).classList.contains('is-complete'));
 for(const n of [3,4])assert.ok(document.querySelector(`[data-date="${day(n)}"]`).classList.contains('is-missed'));
 assert.ok(document.querySelector(`[data-date="${day(20)}"]`).classList.contains('is-pending'));
 assert.ok(document.querySelector('[data-lang-action=new-essay]'));
 document.body.innerHTML=languageCalendar({page:'languageVocabulary',records,today:day(15)},day(5));
 assert.ok(document.querySelector(`[data-date="${day(5)}"]`).classList.contains('is-complete'));
 assert.ok(document.querySelector('[data-lang-action=edit-vocabulary]'));
});

test('calendar selection and + create on the selected day; essays save direction without opening mistakes',async t=>{
 browser(t);const day='2026-12-02',vocabulary=record('languageVocabulary',day,{title:'Words',topic:'Day',words:[{term:'happy',meaning:'شاد',example:''}],read:false}),context={page:'languageEssays',space:'guest',records:[vocabulary]};
 const controller=new LanguageController({context:()=>context,refresh(){},error(error){throw error;},async save(kind,data,id,remove,version){const previous=context.records.find(r=>r.id===id);assert.equal(previous?.version||0,version);context.records=[...context.records.filter(r=>r.id!==id),{id,kind,version:version+1,data:structuredClone(data)}];}});
 await controller.action({dataset:{langAction:'select-day',date:day}});assert.equal(controller.date,day);
 await controller.action({dataset:{langAction:'new-essay'}});const body=controller.dialog.querySelector('[name=body]');body.value='My essay';body.dispatchEvent(new window.Event('input',{bubbles:true}));
 body.dispatchEvent(new window.KeyboardEvent('keydown',{key:'Shift',code:'ShiftRight',ctrlKey:true,shiftKey:true,bubbles:true,cancelable:true}));
 assert.equal(controller.active.data.bodyDirection,'rtl');await controller.save();assert.equal(controller.dialog.open,false);
 const saved=context.records.find(r=>r.kind==='languageEssay');controller.openEssay(day);assert.equal(controller.dialog.querySelector('[data-essay-reading]').dir,'rtl');assert.equal(controller.dialog.querySelectorAll('[role=tab]').length,0);controller.dialog.close();
 controller.openEssay(day,null,'review');controller.setReviewEditing(true);const notes=controller.dialog.querySelector('[name=reviewNotes]');notes.value='Use the right tense.';notes.dispatchEvent(new window.Event('input',{bubbles:true}));notes.dispatchEvent(new window.KeyboardEvent('keydown',{key:'Shift',code:'ShiftRight',ctrlKey:true,shiftKey:true,bubbles:true,cancelable:true}));await controller.save();
 controller.openEssay(day,null,'review');assert.equal(controller.dialog.querySelector('[data-review-reading]').dir,'rtl');
 document.body.insertAdjacentHTML('beforeend',controller.render(context));assert.equal(document.querySelectorAll('.language-essay-entry .language-essay-actions button').length,2);assert.equal(document.querySelector('.language-essay-preview'),null);assert.equal(document.querySelectorAll('.language-essay-actions svg').length,2);assert.equal(saved.data.body,'My essay');
});

test('Ctrl+Shift direction-only edits are included in note autosave and safe paragraph formatting survives',t=>{
 browser(t);document.body.innerHTML='<section class="keep-editor"><input data-k-title value="Title" dir="auto"><div class="keep-rich" contenteditable="true" dir="auto">English words</div></section>';
 const controller=Object.create(NotePageController.prototype);controller.active={id:crypto.randomUUID(),data:normalizeNote({title:'Title',body:'English words'})};controller.editorEl=document.querySelector('.keep-editor');controller.remember=()=>{};let changes=0;controller.changed=()=>changes++;
 const rich=document.querySelector('.keep-rich');Object.defineProperty(rich,'innerText',{get(){return this.textContent;}});
 controller.key({target:rich,key:'Shift',code:'ShiftRight',ctrlKey:true,shiftKey:true,preventDefault(){}});
 assert.equal(changes,1);assert.equal(controller.active.data.bodyDirection,'rtl');assert.equal(controller.active.data.body,'English words');
 const saved=prepareNoteSave(null,controller.active.data);assert.equal(JSON.parse(JSON.stringify(saved)).bodyDirection,'rtl');document.body.innerHTML=editor({id:controller.active.id,data:saved});assert.equal(document.querySelector('.keep-rich').dir,'rtl');
 const html=sanitizeNoteHtml('<p dir="rtl" onclick="bad()">سلام</p><div style="direction:ltr;color:red" onerror="bad()">English</div>');assert.match(html,/dir="rtl"/);assert.match(html,/dir="ltr"/);assert.doesNotMatch(html,/onclick|onerror|style=/);
});
