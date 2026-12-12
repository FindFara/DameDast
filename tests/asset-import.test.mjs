import test from 'node:test';
import assert from 'node:assert/strict';
import { importedAssetChanges, importedAssetFromForm, selectedAssetSnapshots } from '../src/DameDast.Web/wwwroot/asset-import.js';
import { assetEntries, assetSourceKey, validatePosition } from '../src/DameDast.Web/wwwroot/assets.js';
import { materialize } from '../src/DameDast.Web/wwwroot/finance.js';
import { validateBackup } from '../src/DameDast.Web/wwwroot/backup.js';
import { assetDashboardPage } from '../src/DameDast.Web/wwwroot/asset-dashboard-ui.js';
import { assetImportPicker } from '../src/DameDast.Web/wwwroot/asset-import-ui.js';
import { createLauncher } from '../src/DameDast.Web/wwwroot/create-menu.js';
import { setLanguage } from '../src/DameDast.Web/wwwroot/i18n.js';
import { assetEditorFields } from '../src/DameDast.Web/wwwroot/assets-ui.js';
const at='2026-11-25T10:00:00.000Z';
const item=(key,extra={})=>({key,label:key,assetType:'equity',symbol:'',quantity:'10',valueToman:'12500',lockedToman:null,observedAt:at,...extra});
const snapshot=(extra={})=>({format:'damdast-portfolio-v1',captureId:'capture-1',provider:'agah',account:'Main',scope:'Portfolio',category:'assets',capturedAt:at,coverage:'partial',items:[item('A'),item('B')],...extra});
const apply=(records,changes)=>materialize({snapshot:{revision:0,records},pending:changes});
const later=(key,extra={})=>item(key,{valueToman:'20000',observedAt:'2026-11-26T10:00:00.000Z',...extra});

test('extension holdings become independent stable asset records, with exact quantity/value and no invented purchase costs',async()=>{
  const source=snapshot({items:[item('BTC',{assetType:'crypto',symbol:'BTC',quantity:'0.000000000000000001',valueToman:null}),item('Cash',{quantity:'0',valueToman:'0'})]});
  const changes=await importedAssetChanges([], [source]);
  assert.deepEqual(await importedAssetChanges([], [source]),changes);
  const records=apply([],changes),entries=assetEntries(records,[],null,at);
  assert.ok(records.every(r=>r.kind==='assetPosition'&&r.data.imported));
  assert.ok(entries.every(a=>a.record&&a.profitCents===null));
  assert.equal(entries[0].quantity,'0.000000000000000001');assert.equal(entries[0].valueCents,null);
  assert.equal(entries[1].quantity,'0');assert.equal(entries[1].valueCents,0n);
  assert.deepEqual(await importedAssetChanges(records,[source]),[]);
  assert.equal(assetEntries(records,[source],null,at).length,2,'the archived capture does not duplicate saved records');
  const backup={format:'damdast-v2',records,whiteboards:[]};
  assert.deepEqual(assetEntries(validateBackup(JSON.parse(JSON.stringify(backup))).records,[],null,at).map(a=>a.quantity),entries.map(a=>a.quantity));
});
test('migration reuses an existing cost-basis record and new observations preserve its name, lots, valuations and ID',async()=>{
  const source=snapshot(),old={id:crypto.randomUUID(),kind:'assetPosition',version:3,deleted:false,data:{name:'My A',sourceKey:assetSourceKey(source,source.items[0]),marketSymbol:null,lots:[{id:crypto.randomUUID(),quantity:'10',costToman:'10000',boughtOn:'2026-11-01'}],valuations:[]}};
  const changes=await importedAssetChanges([old],[source]);assert.equal(changes[0].id,old.id);assert.equal(changes[0].expectedVersion,3);
  const records=apply([old],changes),next=snapshot({captureId:'capture-2',capturedAt:'2026-11-26T10:00:00.000Z',items:[later('A')]});
  const updates=await importedAssetChanges(records,[next]);assert.equal(updates.length,1);
  assert.equal(updates[0].data.name,old.data.name);assert.deepEqual(updates[0].data.lots,old.data.lots);
  assert.equal(updates[0].data.imported.valueToman,'20000');
  assert.equal(assetEntries(apply(records,updates),[],null,'2026-11-26T12:00:00Z').find(a=>a.key===old.id).profitCents,1000000n);
});
test('deletion and a switch to locked/receivable are not recreated by a stored or repeated capture',async()=>{
  const source=snapshot(),records=apply([],await importedAssetChanges([],[source]));
  const deleted={...records[0],deleted:true},reclassified={...records[1],kind:'locked',data:{name:'Frozen',amount:500,assetTypeData:{assetPosition:records[1].data}}};
  assert.deepEqual(await importedAssetChanges([deleted,reclassified],[source]),[]);
  assert.equal(assetEntries([deleted,reclassified],[source],null,at).filter(a=>a.source?.source==='agah').length,0);
});
test('partial captures keep old rows, complete captures hide absent imported holdings, and a later observation restores them',async()=>{
  const records=apply([],await importedAssetChanges([],[snapshot()]));
  const next=snapshot({captureId:'capture-2',capturedAt:'2026-11-26T10:00:00.000Z',items:[later('A')]});
  const partial=apply(records,await importedAssetChanges(records,[next]));assert.equal(assetEntries(partial,[],null,at).length,2);
  const complete=apply(partial,await importedAssetChanges(partial,[{...next,coverage:'complete'}]));assert.equal(assetEntries(complete,[],null,at).length,1);
  const restored=snapshot({captureId:'capture-3',capturedAt:'2026-11-27T10:00:00.000Z',items:[later('B',{observedAt:'2026-11-27T10:00:00.000Z'})]});
  const again=apply(complete,await importedAssetChanges(complete,[restored]));assert.equal(assetEntries(again,[],null,at).length,2);assert.equal(again.find(r=>r.data.name==='B').id,records[1].id);
  assert.deepEqual(await importedAssetChanges(again,[snapshot()]),[],'an old observation cannot overwrite newer data');
});
test('selection imports only checked rows and a subset can never declare missing unselected rows deleted',async()=>{
  const full=snapshot({coverage:'complete'}),selected=await selectedAssetSnapshots([full],new Set(['0:1']));
  assert.equal(selected.length,1);assert.equal(selected[0].coverage,'partial');assert.deepEqual(selected[0].items.map(i=>i.key),['B']);
  assert.deepEqual(await selectedAssetSnapshots([full],new Set()),[]);
  assert.equal((await selectedAssetSnapshots([full],new Set(['0:0','0:1'])))[0].coverage,'complete');
  assert.notEqual(selected[0].captureId,(await selectedAssetSnapshots([full],new Set(['0:0'])))[0].captureId,'a later selection from the same capture can add another row');
});
test('manual edits accept Persian digits, retain identity, and survive repeat imports without inventing a cost',async()=>{
  const source=snapshot(),record=apply([],await importedAssetChanges([],[source]))[0];
  const imported=importedAssetFromForm({importedQuantity:'۱۲٫۵',currentValue:'۲٬۵۰۰',importedLocked:''},record.data.imported,'2026-11-27T10:00:00Z');
  const edited={...record,data:{...record.data,name:'Edited',imported}};validatePosition(edited.data);
  assert.equal(imported.quantity,'12.5');assert.equal(imported.valueToman,'2500');
  assert.equal((await importedAssetChanges([edited],[source])).filter(c=>c.id===record.id).length,0);
  assert.equal(assetEntries([edited],[],null,'2026-11-28T10:00:00Z')[0].valueCents,250000n);
  assert.throws(()=>validatePosition({...edited.data,imported:{...imported,lockedToman:'2501'}}));
  assert.throws(()=>validatePosition({...edited.data,imported:{...imported,provider:'nobitex'}}));
  assert.doesNotMatch(assetEditorFields(edited.data),/data-lot-quantity/,'unknown purchases are not fabricated for an imported holding');
});
test('the main table has per-record deletion, a value header with the currency unit, signed profit colors, and inline extension selection',async()=>{
  setLanguage('fa');
  try{
    const records=apply([],await importedAssetChanges([],[snapshot()]));
    records[0].data.lots=[{id:crypto.randomUUID(),quantity:'10',costToman:'10000',boughtOn:'2026-11-01'}];
    records[1].data.lots=[{id:crypto.randomUUID(),quantity:'10',costToman:'15000',boughtOn:'2026-11-01'}];
    const html=assetDashboardPage({records,assetSnapshots:[],connectedSnapshots:[],space:'guest',now:at,assetCurves:{}},{pageHeading:()=>'',icon:()=>'<svg></svg>'});
    const table=html.slice(html.indexOf('asset-holdings-panel'));
    assert.equal((table.match(/data-action="delete"/g)||[]).length,2);
    assert.equal((table.match(/<th[^>]*><span class="asset-sort-heading">ارزش کل \(تومان\)</g)||[]).length,1);
    assert.doesNotMatch(table,/مبالغ به تومان/);
    assert.match(table,/class="positive"/);assert.match(table,/class="negative"/);assert.doesNotMatch(html,/محقق‌نشده|data-assets-view|connected-toolbar/);
    assert.doesNotMatch(html,/href="\/downloads\/damdast-extension.zip"/);
    assert.match(createLauncher('assets'),/data-quick-create="connected-read"/);
    assert.doesNotMatch(createLauncher('notes'),/data-quick-create="connected-read"/);
    const dropdown=assetImportPicker({snapshots:[snapshot({items:[item('A',{label:'<script>bad</script>'})]})],selected:new Set(['0:0']),open:true});
    assert.match(dropdown,/&lt;script&gt;/);assert.doesNotMatch(dropdown,/<script>/);assert.match(dropdown,/data-import-row="0:0" checked/);
  }finally{setLanguage('en');}
});
