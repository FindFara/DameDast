import test from 'node:test';
import assert from 'node:assert/strict';
import {parseHTML} from 'linkedom';
import {assetDashboardPage} from '../src/DameDast.Web/wwwroot/asset-dashboard-ui.js';
import {setLanguage} from '../src/DameDast.Web/wwwroot/i18n.js';
const position=(index,cost=true)=>({id:crypto.randomUUID(),kind:'assetPosition',data:{name:'Holding '+index,marketSymbol:null,sourceKey:null,lots:[{quantity:'1',costToman:cost?'100':null,boughtOn:'2026-11-01'}],valuations:[{date:'2026-11-20',valueToman:String(200+index)},{date:'2026-11-25',valueToman:String(300+index)}]}});
const helpers={pageHeading:()=>'',icon:g=>`<svg data-icon="${g}"></svg>`};
const records=[position(0),position(1),{id:crypto.randomUUID(),kind:'locked',data:{name:'Locked',amount:50,released:false}},{id:crypto.randomUUID(),kind:'receivable',data:{person:'Borrower',amount:100,returned:25}}];
const context={records,space:'guest',now:'2026-11-30T10:00:00Z',amountsVisible:true};

test('asset summaries combine restricted funds and show complete profit in the third card',()=>{
 setLanguage('en');const {document}=parseHTML(assetDashboardPage(context,helpers));
 const metrics=[...document.querySelectorAll('.asset-metric')];assert.equal(metrics.length,4);
 assert.deepEqual(metrics.map(e=>e.querySelector('div > span').textContent),['My total asset value','Portfolio value','Overall profit / loss','Locked assets and receivables']);
 assert.match(metrics[0].textContent,/726/);assert.match(metrics[1].textContent,/601/);
 assert.match(metrics[2].textContent,/401/);assert.match(metrics[3].textContent,/125/);
 assert.ok(metrics[0].querySelector('[data-action="dashboard-privacy"][aria-pressed="true"]'));
 assert.equal(document.querySelector('.asset-progress-panel,.asset-panel-note'),null);
 assert.doesNotMatch(document.querySelector('.asset-metrics').textContent,/valued assets|Based on the latest recorded/);
 assert.equal(document.querySelector('[data-finance-filter]'),null);
 assert.equal(document.querySelector('.asset-type-filter'),null);
 assert.equal(document.querySelector('.asset-metrics [data-context-help], .asset-metrics template'),null);
 assert.ok(document.querySelector('.asset-holdings-title [data-context-help]'));
 assert.equal(document.querySelector('.assets-dashboard > .small-note'),null);
 const incomplete=parseHTML(assetDashboardPage({...context,records:[position(0,false),position(1)]},helpers)).document;
 assert.match(incomplete.querySelectorAll('.asset-metric')[2].querySelector('strong').textContent,/201/);
});

test('allocation shows five translated asset classes in bordered cards and consistent yellow, green, purple and blue slices',()=>{
 const symbols=['USD','GOLD','METHGHAL','FOOLAD','FEMELI','BTC','USDT',null];
 const holdings=symbols.map((symbol,i)=>{const r=position(i);r.data.marketSymbol=symbol;if(!symbol)r.data.name='وجه نقد';return r;});
 holdings.push({id:'cash-account',kind:'account',data:{name:'Bank account',openingBalance:500}});
 setLanguage('fa');const {document}=parseHTML(assetDashboardPage({...context,records:holdings},helpers));
 const panel=document.querySelector('.asset-allocation-slot'),cards=[...panel.querySelectorAll('.asset-allocation-item')];
 assert.deepEqual(cards.map(e=>e.querySelector('span span').textContent),['دلار','طلا','بورس','ارزهای دیجیتال','نقد']);
 assert.equal(panel.querySelectorAll('.asset-percent-badge').length,5);assert.equal(panel.querySelector('.asset-donut-center'),null);
 const slices=panel.querySelectorAll('circle[stroke-linecap="butt"]');assert.equal(slices.length,5);
 assert.equal(slices[0].getAttribute('stroke'),'#eab308');
 assert.deepEqual([...slices].map(e=>e.getAttribute('stroke')),['#eab308','#efaa43','#0096ff','#9b6ae8','#22b573']);assert.equal(slices[0].getAttribute('stroke-width'),'20');
 assert.ok([...slices].every(e=>Number(e.getAttribute('stroke-dasharray').split(' ')[0])>=0));
 assert.doesNotMatch(panel.textContent,/Holding|Other assets/);assert.match(panel.querySelector('svg title').textContent,/دلار/);
});

test('the asset eye masks money in cards, tables, legends and SVG annotations',()=>{
 setLanguage('en');const html=assetDashboardPage({...context,amountsVisible:false,records:[...records,{id:'saved-day',kind:'portfolioDay',data:{date:'2026-11-29',valueToman:'601',finalized:true}}]},helpers),{document}=parseHTML(html);
 assert.ok(document.querySelector('[data-action="dashboard-privacy"][aria-pressed="false"]'));
 assert.ok(document.querySelector('.asset-hidden-amount'));
 for(const value of ['726','601','401','300.00','301.00'])assert.equal(document.querySelector('.assets-dashboard').textContent.includes(value),false,`Leaked monetary value ${value}`);
 for(const e of document.querySelectorAll('svg title'))assert.doesNotMatch(e.textContent,/toman/);
 assert.match(document.querySelector('.asset-value-chart').textContent,/Amount hidden/);
});

test('removing the type picker also ignores old filters and cash comes from every account',()=>{
 setLanguage('en');
 const account=(id,value)=>({id,kind:'account',data:{name:id,openingBalance:value}});
 const full={...context,records:[...records,account('one',100),account('two',200)]};
 const filtered=parseHTML(assetDashboardPage({...full,financeType:'locked'},helpers)).document;
 assert.equal(filtered.querySelectorAll('tr[data-finance-type="assetPosition"]').length,2);
 const cash=[...filtered.querySelectorAll('.asset-allocation-item')].find(e=>e.textContent.includes('Cash assets'));
 assert.match(cash.textContent,/300/);
 assert.equal(filtered.querySelector('[data-finance-filter]'),null);
 const source=filtered.querySelector('.asset-holdings-title template').innerHTML;
 assert.match(source,/releasing it transfers the amount/);
});

test('holdings sort total value and signed profit numerically with unknown profit last',()=>{
 setLanguage('en');
 const loss=position(2);loss.data.lots[0].costToman='1000';
 const all=[...records,loss,position(3,false)];
 const names=(field,direction)=>{
  const doc=parseHTML(assetDashboardPage({...context,records:all,assetSort:{field,direction}},helpers)).document;
  assert.equal(doc.querySelectorAll('[data-action="asset-sort"]').length,4);
  assert.equal(doc.querySelector('[aria-sort="'+(direction==='asc'?'ascending':'descending')+'"] [aria-pressed="true"]').dataset.field,field);
  return [...doc.querySelectorAll('.asset-holdings-table tbody tr')].map(tr=>tr.querySelector('strong').textContent);
 };
 assert.deepEqual(names('valueCents','asc'),['Cash assets','Holding 0','Holding 1','Holding 2','Holding 3']);
 assert.deepEqual(names('valueCents','desc'),['Holding 3','Holding 2','Holding 1','Holding 0','Cash assets']);
 assert.deepEqual(names('profitCents','asc'),['Holding 2','Holding 0','Holding 1','Holding 3','Cash assets']);
 assert.deepEqual(names('profitCents','desc'),['Holding 1','Holding 0','Holding 2','Holding 3','Cash assets']);
});

test('holdings default to assets and tags isolate receivables and locked rows without changing totals',()=>{
 setLanguage('en');
 const render=tab=>parseHTML(assetDashboardPage({...context,assetHoldingsTab:tab},helpers)).document;
 const base=render();assert.equal(base.querySelectorAll('.asset-holdings-tabs button').length,3);
 assert.equal(base.querySelector('.asset-holdings-tabs [aria-pressed=true]').dataset.tab,'assetPosition');
 assert.equal(base.querySelectorAll('tbody tr[data-finance-type=receivable],tbody tr[data-finance-type=locked]').length,0);
 for(const tab of ['receivable','locked']){
  const doc=render(tab),rows=[...doc.querySelectorAll('tbody tr')];
  assert.equal(rows.length,1);assert.equal(rows[0].dataset.financeType,tab);
  assert.equal(doc.querySelector('.asset-metrics').textContent,base.querySelector('.asset-metrics').textContent);
 }
});
