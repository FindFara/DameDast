import test from 'node:test';
import assert from 'node:assert/strict';
import {portfolioDayChanges,savedPortfolioHistory,missingPortfolioDates,validatePortfolioDay} from '../src/DameDast.Web/wwwroot/portfolio-history-store.js';
const now='2026-12-03T10:00:00Z';
const record=(date,valueToman,finalized=true)=>({id:crypto.randomUUID(),kind:'portfolioDay',version:1,deleted:false,data:{date,valueToman,finalized}});
test('closed portfolio days never change when fresh prices or today’s holdings change',async()=>{
 const closed=record('2026-12-01','123.45');
 const changes=await portfolioDayChanges([closed],[{date:'2026-12-01',valueCents:999999n},{date:'2026-12-03',valueCents:15000n}],now);
 assert.equal(changes.length,1);assert.equal(changes[0].data.date,'2026-12-03');
 assert.equal(savedPortfolioHistory([closed],7,now)[0].valueCents,12345n);
});
test('today updates, yesterday finalizes its recorded value, and repeated saves are empty',async()=>{
 const yesterday=record('2026-12-02','100',false),today=record('2026-12-03','120',false);
 const changes=await portfolioDayChanges([yesterday,today],[{date:'2026-12-02',valueCents:99999n},{date:'2026-12-03',valueCents:15000n}],now);
 assert.deepEqual(changes.find(c=>c.id===yesterday.id).data,{date:'2026-12-02',valueToman:'100',finalized:true});
 assert.equal(changes.find(c=>c.id===today.id).data.valueToman,'150');
 const saved=changes.map(c=>({id:c.id,kind:c.kind,version:2,deleted:false,data:c.data}));
 assert.deepEqual(await portfolioDayChanges(saved,[{date:'2026-12-03',valueCents:15000n}],now),[]);
});
test('new dates have stable UUIDs and complete stored weeks need no historical request',async()=>{
 const points=[{date:'2026-12-02',valueCents:100n}];
 const [a]=await portfolioDayChanges([],points,now),[b]=await portfolioDayChanges([],points,now);
 assert.equal(a.id,b.id);assert.match(a.id,/^[\da-f-]{36}$/);
 const positions=[{position:{lots:[{boughtOn:'2026-12-01'}]}}];
 assert.deepEqual(missingPortfolioDates([record('2026-12-01','1'),record('2026-12-02','2')],positions,7,now),[]);
 assert.deepEqual(missingPortfolioDates([record('2026-12-01','1')],positions,7,now),['2026-12-02']);
 assert.throws(()=>validatePortfolioDay({date:'bad',valueToman:'1',finalized:true}));
 assert.throws(()=>validatePortfolioDay({date:'2026-12-02',valueToman:'-1',finalized:true}));
});
