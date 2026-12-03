import test from 'node:test';
import assert from 'node:assert/strict';
import {parseHTML} from 'linkedom';
import {marketRequestMarkup,sendMarketRequest} from '../src/DameDast.Web/wwwroot/market-request.js';
import {renderPage} from '../src/DameDast.Web/wwwroot/ui.js';
import {instruments} from '../src/DameDast.Web/wwwroot/market-catalog.js';
import {setLanguage} from '../src/DameDast.Web/wwwroot/i18n.js';

setLanguage('en');
const context={page:'market',space:'guest',records:[],marketCategory:'all',marketSymbol:'GOLD',marketPeriod:7,marketHistory:[],now:'2026-11-30T10:00:00Z'};

test('each market group contains only its instruments and filtering keeps separate containers',()=>{
  let document=parseHTML(renderPage(context)).document;
  assert.equal(document.querySelectorAll('[data-market-group]').length,5);
  assert.equal(document.querySelectorAll('.asset-metric').length,0);
  assert.ok(document.querySelector('.market-explorer-tools #market-search'));
  assert.ok(document.querySelector('.market-explorer-tools .market-categories'));
  for(const group of document.querySelectorAll('[data-market-group]')) {
    const symbols=[...group.querySelectorAll('[data-action="market-symbol"]')].map(button=>button.dataset.symbol);
    assert.deepEqual(symbols,instruments.filter(i=>i.category===group.dataset.marketGroup).map(i=>i.symbol));
  }
  document=parseHTML(renderPage({...context,marketCategory:'funds'})).document;
  assert.equal(document.querySelectorAll('[data-market-group]').length,1);
  assert.equal(document.querySelector('[data-market-group]').dataset.marketGroup,'funds');
  document=parseHTML(renderPage({...context,marketSearch:'Foolad'})).document;
  assert.equal(document.querySelectorAll('[data-market-group]').length,1);
  assert.equal(document.querySelector('[data-market-group]').dataset.marketGroup,'stocks');
  document=parseHTML(renderPage({...context,marketSearch:'<missing>'})).document;
  assert.equal(document.querySelectorAll('[data-market-group]').length,0);
  assert.match(document.documentElement.textContent,/No matching instruments/);
});

test('guests are offered sign in instead of a submit action; authenticated form has bounded fields',()=>{
  let document=parseHTML(marketRequestMarkup(false)).document;
  assert.equal(document.querySelector('[type="submit"]'),null);
  assert.ok(document.querySelector('[data-request-login]'));
  document=parseHTML(marketRequestMarkup(true)).document;
  assert.ok(document.querySelector('[type="submit"]'));
  assert.equal(document.querySelector('[name="symbol"]').getAttribute('maxlength'),'120');
  assert.equal(document.querySelector('[name="details"]').getAttribute('maxlength'),'1000');
});

test('requests require an API receipt and preserve failures instead of accepting static fallback HTML',async()=>{
  const input={symbol:'NEW',category:'stocks',details:'Example'},id=crypto.randomUUID();
  assert.deepEqual(await sendMarketRequest(input,async body=>{assert.deepEqual(body,input);return new Response(JSON.stringify({id}));}),{id});
  await assert.rejects(sendMarketRequest(input,async()=>new Response('<html>Static page</html>')),/Could not submit/);
  await assert.rejects(sendMarketRequest(input,async()=>new Response('{}')),/Could not submit/);
  await assert.rejects(sendMarketRequest(input,async()=>new Response('',{status:401})),/Sign in/);
  await assert.rejects(sendMarketRequest(input,async()=>new Response('',{status:429})),/Too many/);
  await assert.rejects(sendMarketRequest(input,async()=>new Response(JSON.stringify({error:'This instrument is already in the market.'}),{status:400})),/already/);
  await assert.rejects(sendMarketRequest(input,async()=>{throw Error('Network failure');}),/Could not submit/);
});
