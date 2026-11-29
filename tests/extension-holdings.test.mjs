import test from 'node:test';
import {parseHTML} from 'linkedom';
import assert from 'node:assert/strict';
import {captureVisibleTables,suggestMapping,mapTable,parseMoney,parseNumber,suggestMoneyUnit} from '../src/DameDast.Web/wwwroot/extension/shared/extract.js';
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

test('ordinary and bonus shares packed inside one cell match the reported EasyTrader row',()=>{
 for(const [label,quantity,value] of [
  ['رهیاب جایزه رهیاب','92 55','641,980 383,792'],
  ['رهیاب\nجایزه\nرهیاب','۹۲\n۵۵','۶۴۱٬۹۸۰\n۳۸۳٬۷۹۲'],
  ['رهیاب جایزه رهیاب','92 55','641,980 ریال (2%)\n383,792 ریال (3%)']
 ]){
  const table={headers:['نماد (6)','تعداد','ارزش فعلی'],rows:[[label,quantity,value]]};
  const result=mapTable(table,options(table));assert.deepEqual(result.failures,[]);assert.equal(result.items[0].label,'رهیاب');assert.equal(result.items[0].key,'رهیاب');assert.equal(result.items[0].quantity,'147');assert.equal(result.items[0].valueToman,'102577.2');assert.equal(result.snapshot.items.length,1);
 }
});
test('compound bonus counts and values must match; errors identify the original selected source row',()=>{
 const table={headers:['نماد','تعداد','ارزش فعلی'],rows:[['رهیاب جایزه رهیاب','92 55','641,980']]};
 const result=mapTable(table,{...options(table),sourceRows:[5]});assert.equal(result.snapshot,undefined);assert.equal(result.failures[0].row,5);assert.equal(result.failures[0].label,'رهیاب');assert.match(result.failures[0].message,/do not match/);
 for(const quantity of ['92 invalid','92 -55'])assert.equal(mapTable({...table,rows:[['رهیاب جایزه رهیاب',quantity,'641,980 383,792']]},options(table)).snapshot,undefined);
});
test('separate ordinary numbers are not concatenated while valid space thousands separators still work',()=>{
 assert.throws(()=>parseNumber('92 55',18));assert.throws(()=>parseMoney('641,980 383,792','rial'));assert.throws(()=>parseNumber('92\n55',18));
 assert.equal(parseNumber('1 000',18),'1000');assert.equal(parseMoney('۱ ۰۰۰ ریال','rial'),'100.00');
});

test('Nobitex total balance and estimated value columns select themselves and preserve IRT as toman',()=>{
 const table={headers:['رمزارز','کل موجودی','ارزش تقریبی','بازدهی ۷ روز گذشته','قیمت سر به سر'],rows:[
  ['تومان\nIRT','IRT 3,317','IRT 3,317','IRT 0','IRT 1'],
  ['بیتکوین\nBTC','BTC 0.001206','IRT21,635,833','IRT 1,724,449','IRT 21,649,319,154'],
  ['اتریوم ETH','0.04196 ETH','20,914,195 IRT','IRT 914,079','IRT 477,758,325'],
  ['پلوم PLUME','PLUME 2,422.9','IRT 7,302,831','IRT 222,913','IRT 4,898'],
  ['تتر USDT','USDT 0','IRT 109','IRT 10','IRT 245,712']
 ]};
 const mapping=suggestMapping(table.headers,'assets');assert.deepEqual(mapping,{label:0,quantity:1,valueToman:2});assert.equal(suggestMoneyUnit(table,mapping),'toman');
 const result=mapTable(table,{...options(table),provider:'nobitex',assetType:'crypto',unit:suggestMoneyUnit(table,mapping)});assert.deepEqual(result.failures,[]);assert.equal(result.items[0].assetType,'cash');assert.equal(result.items[0].valueToman,'3317');assert.equal(result.items[1].quantity,'0.001206');assert.equal(result.items[1].valueToman,'21635833');assert.equal(result.items[2].quantity,'0.04196');assert.equal(result.items[3].quantity,'2422.9');assert.equal(result.items[4].quantity,'0');
 assert.throws(()=>parseMoney('IRT100','rial'));assert.equal(suggestMoneyUnit({headers:['ارزش ریالی'],rows:[['1000']]},{valueToman:0},'toman'),'rial');
});
test('crypto quantity suffixes must belong to the named asset and retain tiny fractions',()=>{
 const table={headers:['رمزارز','کل موجودی','ارزش تقریبی'],rows:[['Bitcoin BTC','BTC0.000000000000000001','IRT 1']]};
 const result=mapTable(table,{...options(table),provider:'nobitex',assetType:'crypto',unit:'toman'});assert.equal(result.items[0].quantity,'0.000000000000000001');
 assert.equal(mapTable({...table,rows:[['Bitcoin BTC','ETH 1','IRT 100']]},{...options(table),provider:'nobitex',assetType:'crypto',unit:'toman'}).snapshot,undefined);
});
