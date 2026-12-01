import test from 'node:test';
import assert from 'node:assert/strict';
import {parseHTML} from 'linkedom';
import {assetCategories,assetCategory} from '../src/DameDast.Web/wwwroot/asset-categories.js';
import {assetWholeToman,assetEntries,validatePosition} from '../src/DameDast.Web/wwwroot/assets.js';
import {assetDashboardPage} from '../src/DameDast.Web/wwwroot/asset-dashboard-ui.js';
import {assetEditorFields} from '../src/DameDast.Web/wwwroot/assets-ui.js';
import {portfolioAllocation,assetDashboardTotals} from '../src/DameDast.Web/wwwroot/asset-dashboard.js';
import {importedAssetChanges} from '../src/DameDast.Web/wwwroot/asset-import.js';
import {setLanguage} from '../src/DameDast.Web/wwwroot/i18n.js';
const now='2026-11-30T10:00:00Z';
const data={name:'Custom holding',marketSymbol:null,sourceKey:null,lots:[{id:crypto.randomUUID(),quantity:'2.5',costToman:'100.10',boughtOn:'2026-11-20'}],valuations:[{date:'2026-11-29',valueToman:'123456789012.49'}]};
const helpers={pageHeading:()=>'',icon:()=>'<svg></svg>'};

test('category has five valid choices, preserves explicit choices and infers legacy symbols without guessing unknowns',()=>{
 assert.deepEqual(assetCategories.map(([key])=>key),['dollar','gold','stocks','crypto','cash']);
 for(const category of assetCategories.map(([key])=>key))assert.doesNotThrow(()=>validatePosition({...data,allocationCategory:category}));
 assert.throws(()=>validatePosition({...data,allocationCategory:'other'}));assert.doesNotThrow(()=>validatePosition(data));
 assert.equal(assetCategory({marketSymbol:'GOLD'}),'gold');assert.equal(assetCategory({symbol:'BTC'}),'crypto');
 assert.equal(assetCategory({position:{allocationCategory:'stocks'},symbol:'GOLD'}),'stocks');
 assert.equal(assetCategory({name:'Something unknown'}),null);
 setLanguage('en');
 const {document}=parseHTML(assetEditorFields({...data,allocationCategory:'gold'}));
 const select=document.querySelector('[name="allocationCategory"]');assert.ok(select.hasAttribute('required'));
 assert.equal(select.querySelector('option[selected]').value,'gold');assert.equal(select.querySelectorAll('option').length,6);
 assert.equal(parseHTML(assetEditorFields(data)).document.querySelector('[name="allocationCategory"] option[selected]'),null);
});

test('uncategorized values stay in totals and Holdings with a category action, while the chart has no Other slice',()=>{
 setLanguage('en');const records=[{id:'one',kind:'assetPosition',data}],positions=assetEntries(records,[],null,now);
 assert.equal(portfolioAllocation(positions).length,0);assert.equal(assetDashboardTotals(positions,[]).holdings,12345678901249n);
 const original=structuredClone(records),{document}=parseHTML(assetDashboardPage({records,now,space:'guest'},helpers));
 assert.match(document.querySelector('.asset-category-pending').textContent,/Assets awaiting a category/);
 assert.equal(document.querySelector('.asset-category-pending [data-action="asset-edit"]').dataset.key,'one');
 assert.equal(document.querySelectorAll('tr[data-asset-key="one"]').length,1);
 assert.doesNotMatch(document.querySelector('.asset-allocation-slot').textContent,/Other assets/);assert.deepEqual(records,original);
 const classified={...records[0],data:{...data,allocationCategory:'gold'}};
 assert.deepEqual(portfolioAllocation(assetEntries([classified],[],null,now)).map(x=>[x.key,x.value]),[['gold',12345678901249n]]);
 assert.equal(parseHTML(assetDashboardPage({records:[classified],now,space:'guest'},helpers)).document.querySelector('.asset-category-pending'),null);
});

test('amounts round only for display and retain signed cents, fractional quantities and calculation precision',()=>{
 setLanguage('en');
 assert.deepEqual([12349n,12350n,-12349n,-12350n,0n,99999999999999999999n].map(assetWholeToman),['123','124','-123','-124','0','1000000000000000000']);
 const records=[{id:'one',kind:'assetPosition',data:{...data,allocationCategory:'gold'}}],before=structuredClone(records);
 const {document}=parseHTML(assetDashboardPage({records,now,space:'guest'},helpers));
 for(const bdi of document.querySelectorAll('.asset-metric>strong>bdi,.asset-row-total>bdi,.asset-allocation-item>small>bdi'))assert.doesNotMatch(bdi.textContent,/\./);
 assert.equal(document.querySelector('tr[data-asset-key="one"] td:nth-child(2)').textContent,'2.5');
 assert.equal(document.querySelector('.asset-metric>strong>bdi').textContent,'123,456,789,012');assert.deepEqual(records,before);
 assert.equal(assetEntries(records,[],null,now)[0].valueCents,12345678901249n);
});

test('new imported observations preserve a user-selected allocation category',async()=>{
 const at='2026-11-29T10:00:00Z',snapshot={format:'damdast-portfolio-v1',captureId:'first',provider:'agah',account:'Main',scope:'Portfolio',category:'assets',capturedAt:at,coverage:'partial',items:[{key:'one',label:'Holding',assetType:'equity',symbol:'',quantity:'1',valueToman:'10',lockedToman:null,observedAt:at}]};
 const [change]=await importedAssetChanges([], [snapshot]);
 const record={id:change.id,kind:'assetPosition',version:1,data:{...change.data,allocationCategory:'gold'}};
 const later={...snapshot,captureId:'later',capturedAt:now,items:[{...snapshot.items[0],observedAt:now,valueToman:'20'}]};
 const [update]=await importedAssetChanges([record],[later]);assert.equal(update.data.allocationCategory,'gold');
});
