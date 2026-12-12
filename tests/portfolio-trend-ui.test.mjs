import test from 'node:test';
import assert from 'node:assert/strict';
import {parseHTML} from 'linkedom';
import {assetDashboardPage} from '../src/DameDast.Web/wwwroot/asset-dashboard-ui.js';
import {setLanguage} from '../src/DameDast.Web/wwwroot/i18n.js';

test('asset chart shows the entire portfolio and ignores a previously selected holding',()=>{
 setLanguage('en');
 const record=(id,name,values)=>({id,kind:'assetPosition',data:{name,marketSymbol:null,sourceKey:null,lots:[],valuations:values.map((value,i)=>({date:['2026-11-20','2026-11-25'][i],valueToman:String(value)}))}});
 const savedDay={id:'portfolio-day',kind:'portfolioDay',data:{date:'2026-11-20',valueToman:'300',finalized:true}};
 const context={records:[record('a','First holding',[100,150]),record('b','Second holding',[200,250]),savedDay],space:'guest',now:'2026-11-30T10:00:00Z',assetKey:'a',assetCurves:{}};
 const helpers={pageHeading:()=>'',icon:()=>'<svg></svg>'};
 const {document}=parseHTML(assetDashboardPage(context,helpers)),panel=document.querySelector('.asset-trend-panel');
 assert.equal(panel.querySelector('select,[data-asset-chart]'),null);
 assert.equal(panel.querySelector('h2').textContent,'Portfolio value trend');
 assert.match(panel.querySelector('.asset-trend-controls strong').textContent,/400/);
 const title=panel.querySelector('svg[role="img"] title').textContent;
 assert.match(title,/300/);assert.match(title,/400/);
 assert.equal(document.querySelector('[data-action="asset-select"]'),null);
 assert.equal(assetDashboardPage({...context,assetKey:'b'},helpers),assetDashboardPage(context,helpers));
});
