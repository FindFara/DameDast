import test from 'node:test';
import assert from 'node:assert/strict';
import {parseHTML} from 'linkedom';
import {assetEntries,validatePosition} from '../src/DameDast.Web/wwwroot/assets.js';
import {assetDashboardTotals,portfolioAllocation,portfolioValueHistory,portfolioHistorySymbols} from '../src/DameDast.Web/wwwroot/asset-dashboard.js';
import {separateAssetEntries,assetTypePreset} from '../src/DameDast.Web/wwwroot/asset-types.js';
import {receivableEntries} from '../src/DameDast.Web/wwwroot/finance-collections.js';
import {assetDashboardPage} from '../src/DameDast.Web/wwwroot/asset-dashboard-ui.js';
import {editorFields} from '../src/DameDast.Web/wwwroot/ui.js';
import {validateBackup} from '../src/DameDast.Web/wwwroot/backup.js';
import {setLanguage} from '../src/DameDast.Web/wwwroot/i18n.js';
const now='2026-11-30T10:00:00Z';
const valuation={name:'Locked gold',sourceKey:null,marketSymbol:'GOLD',lots:[{id:crypto.randomUUID(),quantity:'2.5',costToman:'200',boughtOn:'2026-11-20'}],valuations:[]};
const locked={id:crypto.randomUUID(),kind:'locked',data:{name:'Locked gold',amount:200,releaseDate:'2026-11-25',released:false,note:'',valuation}};
const market=price=>({quotes:[{symbol:'GOLD',price,asOf:now,source:'Test market'}]});
const helpers={pageHeading:()=>'',icon:name=>`<svg data-icon="${name}"></svg>`};

test('blocked gold changes with the market, retains quantity and cost, and is counted once',()=>{
 for(const [price,value,profit] of [[100,25000n,5000n],[120,30000n,10000n]]){
  const records=[structuredClone(locked)],original=structuredClone(records);
  const positions=separateAssetEntries(assetEntries(records,[],market(price),now),records);
  assert.equal(positions.length,1);assert.equal(positions[0].quantity,'2.5');assert.equal(positions[0].valueCents,value);assert.equal(positions[0].profitCents,profit);
  const stats=assetDashboardTotals(positions,receivableEntries(records));
  assert.equal(stats.total,value);assert.equal(stats.holdings,value);assert.equal(stats.locked,value);assert.equal(stats.available,0n);assert.equal(stats.profit,profit);
  assert.deepEqual(portfolioAllocation(positions).map(x=>[x.key,x.value]),[['gold',value]]);
  assert.deepEqual(portfolioHistorySymbols(positions),['GOLD']);assert.deepEqual(records,original);
 }
 const released={...locked,data:{...locked.data,released:true}};
 assert.equal(assetEntries([released],[],market(120),now).length,0);
});

test('variable locked gold is one editable overdue row and contributes to the total trend and status',()=>{
 setLanguage('en');
 const curves={GOLD:[{timestamp:Date.parse('2026-11-28T10:00:00Z')/1000,price:100},{timestamp:Date.parse('2026-11-29T10:00:00Z')/1000,price:110}]};
 const positions=assetEntries([locked],[],market(120),now);
 assert.deepEqual(portfolioValueHistory(positions,curves,7,now).map(p=>p.valueCents),[25000n,27500n,30000n]);
 const {document}=parseHTML(assetDashboardPage({records:[locked],assetHoldingsTab:'locked',marketData:market(120),assetCurves:curves,space:'guest',now},helpers));
 const rows=document.querySelectorAll(`tr[data-asset-key="${locked.id}"]`);assert.equal(rows.length,1);
 assert.equal(document.querySelectorAll(`tr[data-finance-record="${locked.id}"]`).length,0);
 assert.ok(rows[0].classList.contains('locked-overdue'));assert.equal(rows[0].querySelector('[data-action="edit"]').dataset.id,locked.id);
 assert.match(rows[0].textContent,/2.5/);assert.match(rows[0].textContent,/100/);assert.match(document.querySelector('.asset-status-slot').textContent,/Locked assets/);
 assert.equal(document.querySelector('.asset-status-slot circle[stroke-linecap]').getAttribute('stroke'),'#9b6ae8');
});

test('variable valuation editor preserves lots and backup, and changing asset type retains valuation',()=>{
 const {document}=parseHTML(editorFields('locked',locked.data,[],null,true));
 assert.ok(document.querySelector('[data-locked-value-toggle]').hasAttribute('checked'));
 assert.equal(document.querySelector('[data-locked-value-fields]').hasAttribute('disabled'),false);
 assert.equal(document.querySelectorAll('[name="name"]').length,1);assert.equal(document.querySelector('[data-lot-quantity]').value,'2.5');
 const plain=parseHTML(editorFields('locked',{name:'Fixed',amount:100},[],null,false)).document;
 assert.ok(plain.querySelector('[data-locked-value-fields]').hasAttribute('disabled'));
 assert.deepEqual(assetTypePreset(locked,'assetPosition'),valuation);
 assert.equal(assetTypePreset({kind:'assetPosition',data:valuation},'locked','250').valuation.marketSymbol,'GOLD');
 assert.equal(validateBackup({format:'damdast-v3',version:3,records:[locked],whiteboards:[],pdfs:[]}).records[0].data.valuation.lots[0].quantity,'2.5');
 assert.throws(()=>validatePosition({...valuation,lots:[{...valuation.lots[0],quantity:'-1'}]}));
});

test('overall profit is the net sum of known gains and losses even if another asset has no purchase cost',()=>{
 setLanguage('en');
 const entry=(id,cost,value)=>({id,kind:'assetPosition',data:{name:id,marketSymbol:null,sourceKey:null,lots:[{id:crypto.randomUUID(),quantity:'1',costToman:cost,boughtOn:'2026-11-20'}],valuations:[{date:'2026-11-29',valueToman:value}]}});
 const records=[entry('gain','100','150'),entry('loss','100','80'),entry('unknown',null,'999')];
 const {document}=parseHTML(assetDashboardPage({records,now,space:'guest'},helpers));
 assert.equal(document.querySelectorAll('.asset-metric')[2].querySelector('strong bdi').textContent,'30');
 const amounts=[...document.querySelectorAll('tr[data-asset-key] td:nth-child(4) > bdi')].map(e=>Number(e.textContent));
 assert.equal(amounts.reduce((sum,value)=>sum+value,0),30);
});
