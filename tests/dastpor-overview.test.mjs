import test from 'node:test';
import assert from 'node:assert/strict';
import { parseHTML } from 'linkedom';
import { overviewData } from '../src/DameDast.Web/wwwroot/platform/dastpor/overview-data.js';
import { DastporDashboard } from '../src/DameDast.Web/wwwroot/platform/dastpor/dashboard.js';
import { incomeExpenseChart } from '../src/DameDast.Web/wwwroot/platform/dastpor/overview-charts.js';
import { setLanguage } from '../src/DameDast.Web/wwwroot/i18n.js';
const rows = [
 { id:'a', kind:'account', data:{name:'Main',openingBalance:'9007199254740993'} },
 { id:'b', kind:'account', data:{name:'Savings',openingBalance:'0'} },
 { id:'i', kind:'transaction', data:{type:'income',accountId:'a',amount:'400',category:'Salary',date:'2026-12-22'} },
 { id:'e', kind:'transaction', data:{type:'expense',accountId:'a',amount:'600',category:'Home',date:'2026-12-23',note:'<img src=x onerror=alert(1)>'} },
 { id:'p', kind:'transaction', data:{type:'expense',accountId:'a',amount:'100',category:'Other',date:'2026-12-24',installmentId:'ip'} },
 { id:'ip',kind:'installment',data:{paid:true,amount:'100',payment:{date:'2026-12-24',transactionId:'p'}} },
 { id:'t', kind:'transaction', data:{type:'transfer',accountId:'a',destinationId:'b',amount:'300',date:'2026-12-24'} },
 { id:'old',kind:'transaction',data:{type:'income',accountId:'a',amount:'30',date:'2026-11-02'} },
 { id:'deleted',deleted:true,kind:'transaction',data:{type:'income',accountId:'a',amount:'99999',date:'2026-12-24'} },
];
test('overview uses real balances and Persian months, excludes deleted records and transfers, and counts a paid installment once',()=>{
 const data=overviewData(rows,'2026-12-24');
 assert.equal(data.balance,9007199254740723n);
 assert.equal(data.income,400n);assert.equal(data.expense,700n);
 assert.deepEqual(data.breakdown.map(x=>x.value),[600n,100n]);
 assert.equal(data.months.length,6);assert.equal(data.months.at(-1).month,'1405-10');
 assert.equal(data.activities.length,5);
 const year=overviewData(rows,'2027-03-25');
 assert.deepEqual(year.months.map(x=>x.month),['1405-08','1405-09','1405-10','1405-11','1405-12','1406-01']);
});
test('dashboard escapes records, groups financial activity by date and hides every amount and chart when private',()=>{
 setLanguage('en');
 const {document}=parseHTML('<html><body><div id="view"></div></body></html>');
 const dashboard=new DastporDashboard({icon:key=>`<svg data-icon="${key}"></svg>`});
 const root=document.getElementById('view');
 // The layout tests below supply browser geometry for the carousel; this unit test omits it.
 const query=root.querySelector.bind(root);root.querySelector=selector=>selector==='.dastpor-shortcut-carousel'?null:query(selector);
 dashboard.render(root,{today:'2026-12-24',records:rows,amountsVisible:true},['transactions','accounts','installments','savings','budgets','assets','market','reports']);
 assert.equal(root.querySelectorAll('.dastpor-shortcuts a').length,8);
 assert.equal(root.querySelectorAll('.dastpor-chart-card').length,3);
 assert.equal(root.querySelector('[data-balance-stat="income"] strong').textContent,'400');
 assert.equal(root.querySelector('[data-balance-stat="expense"] strong').textContent,'700');
 assert.equal(root.querySelector('.dastpor-balance [data-balance-stat]'),null);
 assert.equal(root.querySelectorAll('.dastpor-activity-feed section').length,4);
 assert.equal(root.querySelectorAll('.dastpor-activity img').length,0);
 assert.match(root.querySelector('.dastpor-activity').textContent,/Installment payment/);
 assert.equal(root.querySelectorAll('.dastpor-activity li').length,5);
 dashboard.render(root,{today:'2026-12-24',records:rows,amountsVisible:false},[]);
 assert.equal(root.querySelectorAll('[data-finance-chart],.dastpor-donut,table').length,0);
 assert.doesNotMatch(root.innerHTML,/9007199254740|>600<|>700<|>400</);
});
test('empty overview does not fabricate financial activity; bars scale to the larger expense',()=>{
 const data=overviewData([],'2026-12-24');assert.equal(data.balance,0n);assert.equal(data.activities.length,0);
 const {document}=parseHTML(incomeExpenseChart([{month:'1405-10',income:10n,expense:100n}],true));
 const rects=[...document.querySelectorAll('rect')];
 assert.equal(Number(rects[1].getAttribute('height')),184);assert.equal(Number(rects[0].getAttribute('height')),18.400000000000002);
});
