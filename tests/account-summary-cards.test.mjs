import test from 'node:test';
import assert from 'node:assert/strict';
import {parseHTML} from 'linkedom';
import {renderPage,editorFields} from '../src/DameDast.Web/wwwroot/ui.js';
import {assetDashboardPage} from '../src/DameDast.Web/wwwroot/asset-dashboard-ui.js';
import {setLanguage} from '../src/DameDast.Web/wwwroot/i18n.js';
const accounts=[{id:'one',kind:'account',data:{name:'First bank',openingBalance:100,color:'purple',cardNumber:'0000000000000001'}},{id:'two',kind:'account',data:{name:'<img src=x onerror=bad()>',openingBalance:200,color:'orange'}}];
const transaction=(type,accountId,amount,extra={})=>({kind:'transaction',data:{type,accountId,amount,date:'2026-11-29',...extra}});
const records=[...accounts,transaction('expense','one',20),transaction('income','two',10),transaction('transfer','two',30,{destinationId:'one'})];

test('accounts show one compact bank card each with live balances and count in the total card',()=>{
 setLanguage('en');const original=structuredClone(records);
 const {document}=parseHTML(renderPage({page:'accounts',space:'guest',records,amountsVisible:true}));
 const total=document.querySelector('.account-total-card'),cards=[...document.querySelectorAll('.account-individual-card')];
 assert.equal(cards.length,2);assert.equal(document.querySelectorAll('.account-summary-card').length,3);
 assert.match(total.querySelector('.account-summary-value').textContent,/290/);assert.match(total.querySelector('.account-count').textContent,/2 Accounts/);
 assert.match(cards[0].querySelector('.account-summary-value').textContent,/110/);assert.match(cards[1].querySelector('.account-summary-value').textContent,/180/);
 assert.equal(cards[0].querySelector('h2').textContent,'First bank');assert.equal(document.querySelector('img'),null);
 assert.equal(document.querySelector('table'),null);assert.doesNotMatch(document.querySelector('.collection-accounts').textContent,/Opening balance|Card number|0000000000000001/);
 for(const card of cards){assert.ok(card.querySelector('[data-action="edit"]'));assert.ok(card.querySelector('[data-action="delete"]'));assert.equal(card.querySelector('[data-action="transfer"]').dataset.accountId,card.dataset.accountId);}
 assert.deepEqual(records,original);
 const fields=parseHTML(editorFields('account',accounts[0].data)).document;
 assert.ok(fields.querySelector('[name="name"]'));assert.ok(fields.querySelector('[name="openingBalance"]'));
 assert.equal(fields.querySelector('[name="cardNumber"],[name="color"]'),null);
});

test('the holdings cash row matches current balances, preserves privacy and opens accounts',()=>{
 setLanguage('en');const context={records,space:'guest',now:'2026-11-30T10:00:00Z',amountsVisible:true};
 const helpers={pageHeading:()=>'',icon:()=>'<svg></svg>'};
 const row=parseHTML(assetDashboardPage(context,helpers)).document.querySelector('.asset-cash-row');
 assert.equal(row.querySelectorAll('td').length,6);assert.match(row.querySelector('.asset-row-total').textContent,/290/);
 assert.equal(row.querySelector('a').getAttribute('href'),'#accounts');assert.equal(row.querySelector('[data-action="edit"],[data-action="delete"]'),null);
 const hidden=parseHTML(assetDashboardPage({...context,amountsVisible:false},helpers)).document.querySelector('.asset-cash-row');
 assert.match(hidden.textContent,/\*\*\*\*/);assert.doesNotMatch(hidden.textContent,/290/);
});
