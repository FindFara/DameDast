import test from 'node:test';
import assert from 'node:assert/strict';
import {widgetCategories,widgetLibraryGroup,countWidgetCategories,matchesWidgetLibrary,nextWidgetCategory} from '../src/DameDast.Web/wwwroot/platform/shared/widget-catalog.js';

test('widget categories follow the requested order and classify existing widget families',()=>{
 assert.deepEqual(widgetCategories.map(category=>category.persian),['همه','زمان و تاریخ','ابزار و تک','اطلاعات و رسانه','برنامه‌نویسی']);
 for(const key of ['damedast.digital-clock','damedast.calendar','damedast.day-calendar','damedast.stopwatch','damedast.timer'])assert.equal(widgetLibraryGroup(key),'time');
 for(const key of ['damedast.network','damedast.tools'])assert.equal(widgetLibraryGroup(key),'tech');
 for(const key of ['damedast.json-formatter','damedast.timestamp','damedast.uuid','damedast.jwt-decoder'])assert.equal(widgetLibraryGroup(key),'programming');
 for(const key of ['damedast.bookmark','damedast.prices','dastpor.accounts'])assert.equal(widgetLibraryGroup(key),'information');
 for(const key of ['sarosamoon.tasks','sarosamoon.habits','sarzaboon.flashcards'])assert.equal(widgetLibraryGroup(key),'lifestyle');
 assert.equal(widgetLibraryGroup('future.widget'),'information');
});

test('category counters count available unique definitions and every widget belongs to exactly one category',()=>{
 const definitions=['damedast.digital-clock','damedast.calendar','damedast.network','damedast.json-formatter','damedast.bookmark','damedast.prices','sarosamoon.tasks','sarzaboon.flashcards','damedast.prices'].map(key=>({key}));
 assert.deepEqual(countWidgetCategories(definitions),{all:8,time:2,tech:1,information:2,lifestyle:2,programming:1});
 assert.deepEqual(countWidgetCategories([]),{all:0,time:0,tech:0,information:0,lifestyle:0,programming:0});
 const counts=countWidgetCategories([{key:'damedast.network'}]);assert.equal(counts.time,0);assert.equal(counts.lifestyle,0);
 assert.equal(counts.time+counts.tech+counts.information+counts.lifestyle+counts.programming,counts.all);
});

test('All searches the whole current catalog and category search stays scoped',()=>{
 assert.equal(matchesWidgetLibrary('damedast.json-formatter','مرتب‌ساز JSON','all',' json '),true);
 assert.equal(matchesWidgetLibrary('damedast.network','شبکه','all','شبک'),true);
 assert.equal(matchesWidgetLibrary('damedast.json-formatter','مرتب‌ساز JSON','programming','JSON'),true);
 assert.equal(matchesWidgetLibrary('damedast.json-formatter','مرتب‌ساز JSON','time','JSON'),false);
 assert.equal(matchesWidgetLibrary('damedast.network','شبکه','tech','timestamp'),false);
});

test('category keyboard navigation respects RTL and skips empty categories',()=>{
 const counts={all:8,time:2,tech:1,information:2,lifestyle:2,programming:1};
 assert.equal(nextWidgetCategory(counts,'all','ArrowLeft',true),'time');
 assert.equal(nextWidgetCategory(counts,'all','ArrowRight',false),'time');
 assert.equal(nextWidgetCategory(counts,'all','ArrowRight',true),'programming');
 assert.equal(nextWidgetCategory(counts,'tech','Home',true),'all');
 assert.equal(nextWidgetCategory(counts,'tech','End',true),'programming');
 const partial={all:2,time:0,tech:1,information:1,lifestyle:0};
 assert.equal(nextWidgetCategory(partial,'all','ArrowLeft',true),'tech');
 assert.equal(nextWidgetCategory(partial,'all','End',false),'information');
 assert.equal(nextWidgetCategory(countWidgetCategories([]),'all','ArrowLeft',true),'all');
 assert.equal(nextWidgetCategory(counts,'all','Tab',true),null);
});
