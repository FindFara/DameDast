import test from 'node:test';
import {parseHTML} from 'linkedom';
import assert from 'node:assert/strict';
import {captureVisibleTables,suggestMapping,mapTable,parseMoney} from '../src/DameDast.Web/wwwroot/extension/shared/extract.js';
import {mergeSnapshot,portfolioTotals} from '../src/DameDast.Web/wwwroot/extension/shared/portfolio.js';
const at='2026-11-28T10:00:00Z';
const options=table=>({provider:'easytrader',account:'Main',scope:'Portfolio',category:'assets',assetType:'equity',unit:'rial',capturedAt:at,mapping:suggestMapping(table.headers,'assets'),requireHoldingFields:true});
test('the EasyTrader holdings mapping needs only symbol name, quantity and current value, never unit prices or profit',()=>{
 const headers=['آخرین قیمت','قیمت سربه‌سر','سود و زیان فعلی','ارزش','ارزش فعلی (ریال)','تعداد','نماد (۶)'];
 assert.deepEqual(suggestMapping(headers,'assets'),{label:6,quantity:5,valueToman:4});
 assert.equal(suggestMapping(['نماد','تعداد','آخرین قیمت','سود و زیان فعلی'],'assets').valueToman,-1);
 assert.equal(suggestMapping(['نماد','تعداد','ارزش فعلی (تومان)'],'assets').valueToman,2);
});
test('holdings retain exact count and rial total without multiplying by the quantity',()=>{
 const table={headers:['نماد (6)','تعداد','ارزش فعلی','قیمت سربه‌سر','آخرین قیمت'],rows:[['مثقال','۸٬۸۸۴','۱٬۸۴۴٬۸۵۵٬۹۵۳','۲۰۲٬۷۸۳','۲۰۷٬۹۱۰']]};
 const {snapshot,failures}=mapTable(table,options(table));assert.deepEqual(failures,[]);assert.equal(snapshot.items[0].label,'مثقال');assert.equal(snapshot.items[0].symbol,'');assert.equal(snapshot.items[0].quantity,'8884');assert.equal(snapshot.items[0].valueToman,'184485595.30');assert.equal(snapshot.items[0].lockedToman,null);
});
test('bonus and ordinary shares of the same symbol combine exactly once into a stable position',()=>{
 const table={headers:['نماد','تعداد','ارزش فعلی'],rows:[['رهیاب\nجزئیات','۹۲','۶۴۱٬۹۸۰'],['رهیاب\nجایزه\nرهیاب','۵۵','۳۸۳٬۷۹۲']]};
 const {snapshot,failures}=mapTable(table,options(table));assert.deepEqual(failures,[]);assert.equal(snapshot.items.length,1);assert.equal(snapshot.items[0].key,'رهیاب');assert.equal(snapshot.items[0].quantity,'147');assert.equal(snapshot.items[0].valueToman,'102577.2');
 const next=mapTable(table,{...options(table),captureId:'next',capturedAt:'2026-11-28T11:00:00Z'}).snapshot;
 const merged=mergeSnapshot(snapshot,next);assert.equal(merged.items.length,1);assert.equal(portfolioTotals([merged]).assets,'102577.20');
});
test('money cells can contain a separate change percentage but a percentage alone is never a valuation',()=>{
 assert.equal(parseMoney('۱٬۸۴۴٬۸۵۵٬۹۵۳ (۲.۵۲٪)','rial'),'184485595.30');
 assert.equal(parseMoney('(−2.5%) 1,000 ریال','rial'),'100.00');
 assert.throws(()=>parseMoney('2.52%','rial'));assert.throws(()=>parseMoney('100\n200','rial'));assert.throws(()=>parseMoney('-100 (2%)','rial'));assert.throws(()=>parseMoney('100 USD (2%)','rial'));
});
test('missing selected columns and invalid source rows cannot produce a saved holdings snapshot',()=>{
 const table={headers:['نماد','تعداد','ارزش فعلی'],rows:[['A','not loaded','100']]};
 assert.equal(mapTable(table,options(table)).snapshot,undefined);assert.equal(mapTable(table,options(table)).failures[0].row,1);
 assert.throws(()=>mapTable(table,{...options(table),mapping:{label:0,quantity:1,valueToman:-1}}),/Choose the symbol/);
});

test('nested AG Grid header text and pinned row fragments form one aligned holdings table',t=>{
 const original={document:globalThis.document,location:globalThis.location,getComputedStyle:globalThis.getComputedStyle};
 t.after(()=>{for(const [key,value] of Object.entries(original))if(value===undefined)delete globalThis[key];else globalThis[key]=value;});
 const {document}=parseHTML(`<div class="ag-root"><div role="grid">
 <div><div role="columnheader" col-id="symbol"><span class="ag-header-cell-text">نماد (6)</span></div><div role="columnheader" col-id="quantity"><span class="ag-header-cell-text">تعداد</span></div>
 <div class="ag-row" role="row" row-id="one"><div class="ag-cell" role="gridcell" col-id="symbol">مثقال</div><div class="ag-cell" role="gridcell" col-id="quantity">8,884</div></div></div>
 <div><div role="columnheader" col-id="value"><span class="ag-header-cell-text">ارزش فعلی</span></div><div role="columnheader" col-id="profit"><span class="ag-header-cell-text">سود و زیان فعلی</span></div>
 <div class="ag-row" role="row" row-id="one"><div class="ag-cell" role="gridcell" col-id="profit">45,494,093 (2.52%)</div><div class="ag-cell" role="gridcell" col-id="value">1,844,855,953</div></div></div>
 <div role="columnheader" col-id="value"><span class="ag-header-cell-text">ارزش فعلی</span></div>
 </div></div>`);
 for(const el of document.querySelectorAll('*'))el.getClientRects=()=>[{}];
 globalThis.document=document;globalThis.location={hostname:'d.easytrader.ir'};globalThis.getComputedStyle=()=>({visibility:'visible'});
 const capture=captureVisibleTables();assert.equal(capture.tables.length,1);assert.deepEqual(capture.tables[0].headers,['نماد (6)','تعداد','ارزش فعلی','سود و زیان فعلی']);assert.deepEqual(capture.tables[0].rows,[['مثقال','8,884','1,844,855,953','45,494,093 (2.52%)']]);
 const mapped=mapTable(capture.tables[0],options(capture.tables[0]));assert.deepEqual(mapped.failures,[]);assert.equal(mapped.items[0].quantity,'8884');assert.equal(mapped.items[0].valueToman,'184485595.30');
});
