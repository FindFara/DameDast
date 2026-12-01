import test from 'node:test';
import assert from 'node:assert/strict';
import {unitValueCents,assetDashboardTotals,portfolioAllocation,accountCashCents,assetValueHistory,portfolioValueHistory,portfolioHistorySymbols,recoveryProgress} from '../src/DameDast.Web/wwwroot/asset-dashboard.js';
import {assetEntries} from '../src/DameDast.Web/wwwroot/assets.js';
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
test('allocation combines holdings into dollar, gold, stock market, crypto and cash groups',()=>{
 const entries=[a('Dollar reserve',100n,'1',{symbol:'USD'}),a('دلار',200n),
  a('مثقال',300n,'1',{symbol:'METHGHAL'}),a('صندوق عیار',400n,'1',{source:{assetType:'equity',symbol:'عیار'}}),a('طلا',500n,'1',{symbol:'GOLD'}),
  a('فولاد',600n,'1',{symbol:'FOOLAD'}),a('سهم جدید',700n,'1',{source:{assetType:'equity'}}),
  a('BTC',800n,'1',{symbol:'BTC'}),a('USDT',900n,'1',{symbol:'USDT'}),a('New crypto',1000n,'1',{source:{assetType:'crypto'}}),
  a('مانده',1100n,'1',{source:{assetType:'cash'}}),a('وجه نقد',1200n),a('Zero',0n),a('Unknown',null)];
 const original=structuredClone(entries),groups=portfolioAllocation(entries);
 assert.deepEqual(groups.map(g=>[g.key,g.value]),[['dollar',300n],['gold',1200n],['stocks',1300n],['crypto',2700n],['cash',2300n]]);
 assert.equal(groups.reduce((s,g)=>s+g.value,0n),7800n);assert.deepEqual(entries,original);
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
 assert.deepEqual(points.map(p=>p.date),['2026-11-27','2026-11-28','2026-11-29','2026-11-30']);
 assert.deepEqual(points.map(p=>p.valueCents),[30003n,33003n,35003n,35003n]);
 assert.deepEqual(positions,original);
 assert.deepEqual(portfolioValueHistory([...positions,a('Unknown',null)],{},30,'2026-11-30T10:00:00Z'),[]);
});
test('portfolio trend does not carry an old valuation across a later purchase or treat unknown prices as zero',()=>{
 const positions=[a('A',null,'2',{position:{lots:[{quantity:'1',boughtOn:'2026-11-10'},{quantity:'1',boughtOn:'2026-11-25'}],valuations:[{date:'2026-11-20',valueToman:'100'},{date:'2026-11-27',valueToman:'160'}]}}),a('B',null,'1',{position:{lots:[],valuations:[{date:'2026-11-24',valueToman:'200'},{date:'2026-11-26',valueToman:'220'}]}})];
 assert.deepEqual(portfolioValueHistory(positions,{},30,'2026-11-30T10:00:00Z').map(p=>[p.date,p.value]),[['2026-11-24',300],['2026-11-27',380],['2026-11-28',380],['2026-11-29',380],['2026-11-30',380]]);
 const zero=a('Zero',0n,'1',{position:{lots:[],valuations:[{date:'2026-11-20',valueToman:'0'}]}});
 assert.deepEqual(portfolioValueHistory([zero,positions[1]],{},30,'2026-11-30T10:00:00Z').filter(p=>['2026-11-24','2026-11-26'].includes(p.date)).map(p=>p.value),[200,220]);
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

test('allocation preserves unclassified values and uses source metadata for renamed imported holdings',()=>{
 const groups=portfolioAllocation([a('Manual',99n),a('Silver',1n,'1',{symbol:'SILVER'}),a('Renamed',200n,'1',{position:{imported:{assetType:'equity',symbol:'عیار'}}}),a('Renamed USD',300n,'1',{source:{assetType:'crypto',symbol:'USDT'}})]);
 assert.deepEqual(groups.map(g=>[g.key,g.value]),[['gold',200n],['crypto',300n],['other',100n]]);
 assert.deepEqual(portfolioAllocation([]),[]);
});

test('captured and persisted imports retain classification metadata through asset entries',()=>{
 const snapshot={provider:'agah',account:'Account',scope:'Portfolio',category:'assets',capturedAt:'2026-11-29T10:00:00Z',items:[{key:'cash',label:'Available balance',assetType:'cash',symbol:'IRR',quantity:null,valueToman:'50',lockedToman:null}]};
 const entries=assetEntries([], [snapshot], null, '2026-11-30T10:00:00Z');
 assert.deepEqual(portfolioAllocation(entries).map(g=>[g.key,g.value]),[['cash',5000n]]);
 const record={id:'saved',kind:'assetPosition',data:{name:'Renamed holding',sourceKey:'external',marketSymbol:null,lots:[],valuations:[],imported:{provider:'agah',assetType:'equity',symbol:'عیار',quantity:'1',valueToman:'75',lockedToman:null,observedAt:'2026-11-29T10:00:00Z',present:true}}};
 assert.deepEqual(portfolioAllocation(assetEntries([record],[],null,'2026-11-30T10:00:00Z')).map(g=>[g.key,g.value]),[['gold',7500n]]);
});

test('cash allocation uses current account balances once, after movements and internal transfers',()=>{
 const account=(id,value)=>({id,kind:'account',data:{openingBalance:value}});
 const transaction=(type,accountId,amount,extra={})=>({kind:'transaction',data:{type,accountId,amount,...extra}});
 const records=[account('a',100),account('b',40),account('overdrawn',-20),{...account('deleted',999),deleted:true},
   transaction('income','a',10),transaction('expense','a',5),transaction('transfer','a',20,{destinationId:'b'}),
   {...transaction('income','a',999),deleted:true},transaction('income','missing-account',999)];
 const original=structuredClone(records),cash=accountCashCents(records);
 assert.equal(cash,12500n);assert.deepEqual(records,original);
 const positions=[a('Captured cash',50000n,'1',{source:{assetType:'cash'}}),a('BTC',10000n,'1',{symbol:'BTC'})];
 assert.deepEqual(portfolioAllocation(positions,cash).map(g=>[g.key,g.value]),[['crypto',10000n],['cash',12500n]]);
 assert.deepEqual(portfolioAllocation(positions,0n).map(g=>g.key),['crypto']);
 assert.equal(accountCashCents([account('debt',-10)]),0n);
 assert.equal(accountCashCents([]),0n);
 records.push(transaction('transfer','a',30,{lockedAssetId:'release'}));
 assert.equal(accountCashCents(records),15500n);
});


test('daily portfolio values include a newly purchased holding only from its purchase date',()=>{
 const first=a('A',null,'1',{position:{lots:[{quantity:'1',boughtOn:'2026-11-20'}],valuations:[{date:'2026-11-20',valueToman:'100'}]}});
 const second=a('B',null,'1',{position:{lots:[{quantity:'1',boughtOn:'2026-11-28'}],valuations:[{date:'2026-11-28',valueToman:'200'}]}});
 const values=portfolioValueHistory([first,second],{},7,'2026-11-30T10:00:00Z');
 assert.equal(values.find(p=>p.date==='2026-11-27').valueCents,10000n);
 assert.equal(values.find(p=>p.date==='2026-11-28').valueCents,30000n);
 assert.equal(values.at(-1).valueCents,30000n);
});
