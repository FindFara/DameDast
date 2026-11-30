import test from 'node:test';
import assert from 'node:assert/strict';
import {unitValueCents,assetDashboardTotals,portfolioAllocation,assetValueHistory,portfolioValueHistory,portfolioHistorySymbols,recoveryProgress} from '../src/DameDast.Web/wwwroot/asset-dashboard.js';
import {receivableEntries} from '../src/DameDast.Web/wwwroot/finance-collections.js';
const a=(name,value,quantity='1',extra={})=>({name,quantity,valueCents:value,profitCents:null,costCents:0n,source:null,symbol:null,asOf:null,position:{lots:[],valuations:[]},...extra});
test('unit values divide fixed-precision amounts, preserve fractional holdings and avoid zero-quantity prices',()=>{
 assert.equal(unitValueCents(a('A',100000n,'2.5')),40000n);assert.equal(unitValueCents(a('BTC',2163583300n,'0.001206')),1794016003317n);assert.equal(unitValueCents(a('A',0n,'0')),null);assert.equal(unitValueCents(a('A',null)),null);
});
test('overview separates frozen capture amounts, tracked locked funds and unpaid claims without double-counting',()=>{
 const positions=[a('A',10000n,'2',{source:{lockedValue:'25'},costCents:7000n,profitCents:3000n}),a('Unknown',null)];
 const tracked=[{kind:'locked',amount:50},{kind:'receivable',amount:40}];const stats=assetDashboardTotals(positions,tracked);
 assert.equal(stats.total,19000n);assert.equal(stats.available,7500n);assert.equal(stats.locked,7500n);assert.equal(stats.receivables,4000n);assert.equal(stats.profit,3000n);assert.equal(stats.known,1);assert.equal(stats.valued,1);
});
test('allocations group matching symbols and roll up smaller assets without losing their value',()=>{
 const entries=[a('One',100n,'1',{symbol:'BTC'}),a('Two',200n,'1',{symbol:'BTC'}),...Array.from({length:7},(_,i)=>a('Asset '+i,BigInt(i+1)))];const groups=portfolioAllocation(entries);
 assert.equal(groups.length,6);assert.equal(groups[0].value,300n);assert.equal(groups.reduce((s,g)=>s+g.value,0n),328n);
});
test('released assets leave current totals while recovery progress includes completed repayments and releases',()=>{
 const records=[{id:'r',kind:'receivable',data:{amount:100,returned:25}},{id:'l',kind:'locked',data:{amount:60,released:false}},{id:'done',kind:'locked',data:{amount:40,released:true}},{id:'d',kind:'locked',deleted:true,data:{amount:500,released:false}}];
 assert.deepEqual(receivableEntries(records).map(r=>r.id).sort(),['l','r']);assert.deepEqual(recoveryProgress(records),[{label:'Receivables collected',value:25,total:100},{label:'Locked funds released',value:40,total:100}]);
});
test('dated value history works without purchase costs and excludes future or invented observations',()=>{
 const asset=a('Manual',15000n,'1',{asOf:'2026-11-29T08:30:00Z',position:{lots:[],valuations:[{date:'2026-11-20',valueToman:'100'},{date:'2026-11-25',valueToman:'120'},{date:'2026-12-01',valueToman:'500'}]}});
 const history=assetValueHistory(asset,[],[],30,'2026-11-29T10:00:00Z');assert.deepEqual(history.map(p=>p.value),[100,120,150]);assert.equal(asset.profitCents,null);
 assert.equal(assetValueHistory({...asset,position:{lots:[],valuations:[]}},[],[],30,'2026-11-29T10:00:00Z').length,1);
});
test('market value history uses known dated quantities and avoids future FX or mismatched captured holdings',()=>{
 const asset=a('BTC',10000n,'1',{symbol:'BTC',position:{lots:[{quantity:'1',costToman:null,boughtOn:'2026-11-20'}],valuations:[]}}),timestamp=Date.parse('2026-11-25T10:00:00Z')/1000,quotes=[{timestamp,price:2}];
 assert.equal(assetValueHistory(asset,quotes,[{timestamp:timestamp+60,price:10}],30,'2026-11-29T10:00:00Z').length,0);
 assert.equal(assetValueHistory(asset,quotes,[{timestamp:timestamp-60,price:10}],30,'2026-11-29T10:00:00Z')[0].value,20);
 assert.equal(assetValueHistory({...asset,source:{quantity:'2'}},quotes,[{timestamp:timestamp-60,price:10}],30,'2026-11-29T10:00:00Z').length,0);
});
test('portfolio trend sums every holding with exact cents and only uses observations known at each time',()=>{
 const manual=(name,valuations)=>a(name,null,'1',{position:{lots:[],valuations:valuations.map(([date,valueToman])=>({date,valueToman}))}});
 const positions=[manual('A',[['2026-11-01','100.01'],['2026-11-28','130.01']]),manual('B',[['2026-11-27','200.02'],['2026-11-29','220.02'],['2026-12-01','999']])];
 const original=structuredClone(positions),points=portfolioValueHistory(positions,{},7,'2026-11-30T10:00:00Z');
 assert.deepEqual(points.map(p=>p.date),['2026-11-27','2026-11-28','2026-11-29']);
 assert.deepEqual(points.map(p=>p.valueCents),[30003n,33003n,35003n]);
 assert.deepEqual(positions,original);
 assert.deepEqual(portfolioValueHistory([...positions,a('Unknown',null)],{},30,'2026-11-30T10:00:00Z'),[]);
});
test('portfolio trend does not carry an old valuation across a later purchase or treat unknown prices as zero',()=>{
 const positions=[a('A',null,'2',{position:{lots:[{quantity:'1',boughtOn:'2026-11-10'},{quantity:'1',boughtOn:'2026-11-25'}],valuations:[{date:'2026-11-20',valueToman:'100'},{date:'2026-11-27',valueToman:'160'}]}}),a('B',null,'1',{position:{lots:[],valuations:[{date:'2026-11-24',valueToman:'200'},{date:'2026-11-26',valueToman:'220'}]}})];
 assert.deepEqual(portfolioValueHistory(positions,{},30,'2026-11-30T10:00:00Z').map(p=>[p.date,p.value]),[['2026-11-24',300],['2026-11-27',380]]);
 const zero=a('Zero',0n,'1',{position:{lots:[],valuations:[{date:'2026-11-20',valueToman:'0'}]}});
 assert.deepEqual(portfolioValueHistory([zero,positions[1]],{},30,'2026-11-30T10:00:00Z').map(p=>p.value),[200,220]);
});
test('intraday portfolio observations update together without intermediate partial totals',()=>{
 const positions=['GOLD','SILVER'].map(symbol=>a(symbol,null,'1',{symbol,position:{lots:[{quantity:'1',boughtOn:'2026-11-20'}],valuations:[]}}));
 const timestamp=Date.parse('2026-11-29T10:00:00Z')/1000;
 const curves={GOLD:[{timestamp,price:1},{timestamp:timestamp+3600,price:2}],SILVER:[{timestamp,price:3},{timestamp:timestamp+3600,price:4}]};
 assert.deepEqual(portfolioValueHistory(positions,curves,1,'2026-11-29T12:00:00Z').map(p=>p.value),[4,6]);
});
test('portfolio history requests every eligible symbol and only one USD conversion curve',()=>{
 const position=symbol=>a(symbol,null,'1',{symbol,position:{lots:[{quantity:'1',boughtOn:'2026-11-20'}],valuations:[]}});
 assert.deepEqual(portfolioHistorySymbols([position('GOLD'),position('BTC'),position('ETH'),position('BTC'),position('UNKNOWN'),a('Manual',100n)]),['GOLD','BTC','ETH','USD']);
});

test('exactly six asset groups show the five largest and one Other group',()=>{
 const entries=Array.from({length:6},(_,i)=>a('Asset '+i,BigInt(i+1)*100n));
 const groups=portfolioAllocation(entries);
 assert.deepEqual(groups.map(g=>g.label),['Asset 5','Asset 4','Asset 3','Asset 2','Asset 1','Other assets']);
 assert.equal(groups.at(-1).value,100n);assert.equal(groups.reduce((sum,g)=>sum+g.value,0n),2100n);
 assert.equal(portfolioAllocation(entries.slice(0,5)).some(g=>g.label==='Other assets'),false);
});
