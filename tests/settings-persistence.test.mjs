import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {runInNewContext} from 'node:vm';
import {parseHTML} from 'linkedom';
import {IDBFactory} from 'fake-indexeddb';
import {preferences,savePreferences,validatePreferences} from '../src/DameDast.Web/wwwroot/preferences.js';
import {setAccountScope} from '../src/DameDast.Web/wwwroot/account-scope.js';
import {defaultWorkbench,changeWorkbenchAppearance,changeDeviceWorkbenchWidget} from '../src/DameDast.Web/wwwroot/workbench.js';
import {loadSpace,saveSpace} from '../src/DameDast.Web/wwwroot/store.js';

function storageFixture(context) {
  const old={localStorage:globalThis.localStorage,indexedDB:globalThis.indexedDB};
  const values=new Map();
  const storage={getItem:key=>values.get(key)||null,setItem:(key,value)=>values.set(key,value)};
  globalThis.localStorage=storage;globalThis.indexedDB=new IDBFactory();setAccountScope(null);
  context.after(()=>{Object.assign(globalThis,old);setAccountScope(null);});
  return {values,storage};
}

test('new installations default to Persian before first paint; saved English and theme remain unchanged',async context=>{
  const {values,storage}=storageFixture(context);
  const appearance=await readFile(new URL('../src/DameDast.Web/wwwroot/appearance.js',import.meta.url),'utf8');
  for(const [saved,expected] of [[null,'fa'],['en','en'],['fa','fa']]){
    values.delete('damdast-language');if(saved)values.set('damdast-language',saved);
    values.set('damdast-theme','dark-glass');
    const before=new Map(values), {document}=parseHTML('<html><head></head><body></body></html>');
    runInNewContext(appearance,{URLSearchParams,localStorage:storage,document,location:{search:''},matchMedia:()=>({matches:false})});
    const locale=await import(`../src/DameDast.Web/wwwroot/i18n.js?initial=${saved}`);
    assert.equal(document.documentElement.lang,expected);assert.equal(locale.getLanguage(),expected);
    assert.equal(document.documentElement.dataset.palette,'dark-glass');assert.deepEqual(values,before);
  }
});

test('saving one setting preserves dashboard customization and saved workbench through storage reload',async context=>{
  const {values}=storageFixture(context);
  const layout=[{id:'notes',visible:false},{id:'market',visible:false},{id:'summary',visible:true}];
  const saved=savePreferences({weekStart:1,calendar:'gregory',holidays:false,workbenchEditing:true,dashboardLayout:layout,notificationKinds:['reminders']});
  const desk=defaultWorkbench();
  const positioned=changeDeviceWorkbenchWidget(desk,'phone',desk.widgets[0].id,{x:0,y:100});
  const customized=changeWorkbenchAppearance(positioned,desk.widgets[0].id,'gray');
  const state={snapshot:{revision:2,records:[{id:crypto.randomUUID(),kind:'workbench',version:2,data:customized}]},pending:[]};
  await saveSpace('guest',state);
  values.set('damdast-language','en');values.set('damdast-theme','dark-glass');
  savePreferences({weekend:'thursday-friday'});
  assert.deepEqual(preferences().dashboardLayout,saved.dashboardLayout);
  assert.equal(preferences().calendar,'gregory');assert.equal(preferences().workbenchEditing,true);
  assert.deepEqual(preferences().notificationKinds,['reminders']);
  assert.deepEqual(await loadSpace('guest'),state);
  assert.equal(values.get('damdast-language'),'en');assert.equal(values.get('damdast-theme'),'dark-glass');
});

test('a single obsolete preference falls back independently without resetting other choices',context=>{
  const {values}=storageFixture(context);
  const saved=savePreferences({weekStart:1,workbenchEditing:true,holidays:false,dashboardLayout:[{id:'market',visible:false}]});
  values.set('damdast-preferences-v2',JSON.stringify({...saved,calendar:'retired-calendar'}));
  const loaded=preferences();assert.equal(loaded.calendar,'persian');assert.equal(loaded.weekStart,1);
  assert.equal(loaded.holidays,false);assert.equal(loaded.workbenchEditing,true);assert.deepEqual(loaded.dashboardLayout,saved.dashboardLayout);
});

test('This week choices stay account-scoped and old backups default to showing every type',context=>{
 storageFixture(context);
 assert.deepEqual(preferences().weeklyAgendaHidden,[]);
 const area='custom:'+crypto.randomUUID();
 savePreferences({weeklyAgendaHidden:['habit','todo',area]});
 assert.deepEqual(preferences().weeklyAgendaHidden,['habit','todo',area]);
 setAccountScope({authenticated:true,userId:'other-user'});
 assert.deepEqual(preferences().weeklyAgendaHidden,[]);
 setAccountScope(null);assert.deepEqual(preferences().weeklyAgendaHidden,['habit','todo',area]);
 const legacy={...preferences()};delete legacy.weeklyAgendaHidden;
 assert.deepEqual(validatePreferences(legacy).weeklyAgendaHidden,[]);
 assert.throws(()=>validatePreferences({...legacy,weeklyAgendaHidden:['unknown']}));
});
