import test from 'node:test';
import assert from 'node:assert/strict';
import { amountText } from '../src/DameDast.Web/wwwroot/privacy.js';
import { renderPage } from '../src/DameDast.Web/wwwroot/ui.js';
import { today } from '../src/DameDast.Web/wwwroot/finance.js';
import { monthOf } from '../src/DameDast.Web/wwwroot/calendar.js';
import { setLanguage, localizedNumber } from '../src/DameDast.Web/wwwroot/i18n.js';
import {parseHTML} from 'linkedom';
import {tehranParts} from '../src/DameDast.Web/wwwroot/organizer.js';
import {dateInMonth,shiftMonth} from '../src/DameDast.Web/wwwroot/calendar.js';

setLanguage('en');
const accountId = crypto.randomUUID();
const context = {
  page:'overview', space:'guest', month:monthOf(today()), flowPeriod:'monthly',
  now:new Date().toISOString(),
  records:[
    {id:accountId,kind:'account',data:{name:'Private account',openingBalance:987654321,color:'teal'}},
    {id:crypto.randomUUID(),kind:'transaction',data:{accountId,type:'income',amount:87654321,category:'Salary',date:today(),note:'Pay'}},
    {id:crypto.randomUUID(),kind:'goal',data:{name:'Private goal',saved:123456789,target:456789123,pinned:true}},
  ],
  marketData:{quotes:[{symbol:'GOLD',price:345678,asOf:new Date().toISOString(),changePercent:1,source:'Fixture'}]},
};

test('dashboard defaults to masked figures, including chart tooltips, pinned goals and quotes',()=>{
  const html=renderPage(context);
  for(const value of [987654321+87654321,87654321,123456789,456789123,345678])
    assert.equal(html.includes(localizedNumber(value)),false,`Leaked ${value}`);
  assert.match(html,/Show amounts/);
  const {document}=parseHTML(html);
  assert.equal(document.querySelectorAll('[data-action="dashboard-privacy"]').length,1);
  assert.ok(document.querySelector('.stats-grid .featured .stat-top [data-action="dashboard-privacy"]'));
  assert.equal(document.querySelector('.overview-heading [data-action="dashboard-privacy"]'),null);
  assert.match(html,/Income: \*\*\*\*/);
});
test('showing figures reveals the same balances and hiding them again restores masking',()=>{
  const html=renderPage({...context,amountsVisible:true});
  for(const value of [987654321+87654321,87654321,123456789,456789123,345678])
    assert.ok(html.includes(localizedNumber(value)),`Missing ${value}`);
  assert.match(html,/Hide amounts/);
  assert.equal(amountText(987654321,context),'****');
});
test('dashboard masking does not conceal amounts on other pages or counts and dates',()=>{
  assert.equal(amountText(987654321,{page:'transactions',amountsVisible:false}),localizedNumber(987654321));
  const html=renderPage(context);
  assert.ok(html.includes('Private account'));
  assert.match(html,/1 accounts?/i);
});

test('dashboard uses the current Tehran month without a date label or picker and preserves reporting month choices',()=>{
  const now='2026-11-21T21:00:00Z',month=monthOf(tehranParts(now).date),oldMonth=shiftMonth(month,-1);
  const transaction=(date,amount,note)=>({id:crypto.randomUUID(),kind:'transaction',data:{accountId,type:'income',amount,category:'Salary',date,note}});
  const c={...context,now,month:oldMonth,amountsVisible:true,records:[context.records[0],transaction(dateInMonth(month,1),54321,'current month entry'),transaction(dateInMonth(oldMonth,1),98765,'previous month entry')]};
  const original=structuredClone(c),{document}=parseHTML(renderPage(c));
  assert.equal(document.querySelector('.dashboard-period'),null);
  assert.equal(document.querySelector('#month-picker,.dashboard-date,[data-month-control]'),null);
  assert.ok(document.querySelector('.stats-grid .stat-card:nth-child(2) .amount').textContent.includes(localizedNumber(54321)));
  assert.ok(document.documentElement.textContent.includes('current month entry'));
  assert.equal(document.documentElement.textContent.includes('previous month entry'),false);
  assert.deepEqual(c,original);
  const reports=parseHTML(renderPage({...c,page:'reports'})).document;
  assert.equal(reports.querySelector('#month-picker').getAttribute('value'),oldMonth);
});
