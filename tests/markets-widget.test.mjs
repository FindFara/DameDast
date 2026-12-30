import test from 'node:test';
import assert from 'node:assert/strict';
import * as vm from 'node:vm';
import {readFileSync} from 'node:fs';
import {resolve,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import * as markets from '../src/DameDast.Web/wwwroot/desk-markets.js';
import {refreshFinanceDefaults,currentFinanceDefaults} from '../src/DameDast.Web/wwwroot/platform/dastpor/defaults.js';
import {fitLayout,suggestedSizes} from '../src/DameDast.Web/wwwroot/platform/shared/layout.js';
const web=fileURLToPath(new URL('../src/DameDast.Web/wwwroot/',import.meta.url));
const bilingual=(en,fa)=>fa;
const escapeHtml=value=>String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
async function module(path,document={},globals={}){
 const context=vm.createContext({document,...globals}),cache=new Map(),stubs={'platform/shared/text.js':{bilingual},'i18n.js':{localizedNumber:String},'finance.js':{escapeHtml}};
 const get=path=>{if(cache.has(path))return cache.get(path);const values=stubs[path];const result=values?new vm.SyntheticModule(Object.keys(values),function(){for(const[k,v]of Object.entries(values))this.setExport(k,v);},{context,identifier:path}):new vm.SourceTextModule(readFileSync(resolve(web,path),'utf8'),{context,identifier:path});cache.set(path,result);return result;};
 const entry=get(path);await entry.link((specifier,parent)=>get(resolve('/',dirname(parent.identifier),specifier).slice(1)));await entry.evaluate();return entry.namespace;
}

test('Selected currencies group by their catalog nature, keep order within groups and allow explicit empty selection',()=>{
 const groups=markets.groupMarketSymbols(['ETH','USD','BTC','GOLD','AGAS','FOOLAD','BTC','unknown']);
 assert.deepEqual(groups.map(group=>group.key),['fx','crypto','metals','funds','stocks']);
 assert.deepEqual(groups.find(group=>group.key==='crypto').items.map(item=>item.symbol),['ETH','BTC']);
 assert.deepEqual(markets.selectedMarketSymbols({symbols:''}),[]);assert.deepEqual(markets.selectedMarketSymbols({}),markets.defaultMarketSymbols);
 assert.equal(markets.validMarketSymbols(''),false);assert.equal(markets.validMarketSymbols('',{allowEmpty:true}),true);
 assert.equal(markets.validMarketSymbols('BTC,USD'),true);assert.equal(markets.validMarketSymbols('BTC,BTC'),false);
 assert.equal(markets.validMarketSymbols('unknown'),false);
 assert.equal(markets.validMarketSymbols(markets.marketChoices.slice(0,9).join(',')),true);
 const twenty=markets.marketChoices.slice(0,20).join(',');assert.equal(markets.validMarketSymbols(twenty),true);assert.equal(markets.selectedMarketSymbols({symbols:twenty}).length,20);
 assert.equal(markets.validMarketSymbols(markets.marketChoices.slice(0,21).join(',')),false);
});

test('Price widget keeps its controls in the title row and all selection inside one grouped dropdown', {skip:!vm.SourceTextModule},async()=>{
 const renderer=await module('platform/damedast/components/prices.js');
 const markup=renderer.default({widgetId:'prices-one',widgetConfiguration:{title:'<script>bad</script>'},marketSymbols:['BTC','USD','GOLD'],marketData:{quotes:[]}});
 assert.doesNotMatch(markup,/<script>|edit-prices|remove-price|choose-prices|desk-price-remove|data-price-count|prices-selection-count/);
 assert.match(markup,/<li data-market-symbol="[^"]+"><div class="desk-market-identity"><span class="desk-market-mark">/);
 assert.match(markup,/<\/small><\/span><\/div><div class="desk-price-value"><strong/);
 assert.match(markup,/<header class="prices-heading">/);assert.match(markup,/<details class="prices-menu">/);assert.match(markup,/popover="manual"/);assert.match(markup,/data-price-open/);assert.match(markup,/fi-rr-plus-small/);
 assert.equal((markup.match(/data-price-form/g)||[]).length,1);assert.equal((markup.match(/data-market-symbol=/g)||[]).length,3);
 for(const name of ['ارزهای رایج','رمزارزها','طلا و فلزات'])assert.ok(markup.includes(name));
 const display=markup.split('<div class="prices-groups">')[1];
 assert.doesNotMatch(display,/<h4|prices-group"/);
 assert.deepEqual([...display.matchAll(/data-market-symbol="([^"]+)"/g)].map(match=>match[1]),['BTC','USD','GOLD']);
 assert.match(markup,/data-price-option-group/);
 const empty=renderer.default({marketSymbols:[],marketData:{quotes:[]}});assert.match(empty,/هنوز ارزی انتخاب نکردی/);assert.doesNotMatch(empty,/data-market-symbol=/);
});

function fixture(id,selected=['BTC'],preview=false){
 const symbols=markets.marketChoices.slice(0,21),inputs=symbols.map(value=>({value,checked:selected.includes(value),disabled:false}));
 const choices=symbols.map(symbol=>({dataset:{priceSearchText:symbol==='BTC'?'BTC Bitcoin بیت‌کوین':symbol+' ارز'},hidden:false}));
 const group={hidden:false,querySelectorAll:()=>choices};
 const search={value:'',focus(options){this.focused=true;this.focusOptions=options;}},open={setAttribute(name,value){this[name]=value;}},summary={setAttribute(name,value){this[name]=value;},focus(){this.focused=true;}};
 const menu={open:false,querySelector:()=>summary,contains:()=>false,parentElement:{contains:()=>false}};
 const form={isConnected:true,style:{},removeAttribute(name){if(name==='popover')this.shown=false;},setAttribute(){},shown:false,inside:{},matches(selector){return selector===':popover-open'&&this.shown;},showPopover(){this.shown=true;},hidePopover(){this.shown=false;},contains(target){return target===this.inside;},querySelectorAll:selector=>selector==='input[name="symbols"]'?inputs:selector==='[data-price-search-text]'?choices:selector==='[data-price-option-group]'?[group]:[]};
 const fields={'.prices-menu':menu,'[data-price-form]':form,'[data-price-search]':search,'[data-price-open]':open,'[data-price-no-results]':{hidden:true},'[data-price-clear]':{},'[data-price-error]':{textContent:''}};
 const node={isConnected:true,dataset:{deskId:id},querySelector:selector=>fields[selector],closest:selector=>selector==='[data-instance]'?{dataset:{instance:id}}:preview?{}:null};
 return{node,inputs,choices,group,fields,search,open,menu,form,summary};
}
const event=()=>({key:'',preventDefault(){},stopPropagation(){}});

test('Dropdown adds/removes only its own widget, handles empty selections and respects account changes', {skip:!vm.SourceTextModule},async()=>{
 const listeners=new Map(),document={addEventListener:(name,fn)=>listeners.set(name,fn),removeEventListener:(name,fn)=>{if(listeners.get(name)===fn)listeners.delete(name);}};
 const {PriceControls}=await module('platform/damedast/price-controls.js',document);let scope='a',renders=0;const saved=[];
 const a=fixture('a'),b=fixture('b',['USD']),controller=new PriceControls({scope:()=>scope,save:(id,symbols)=>saved.push({id,symbols}),render:()=>renders++});
 controller.attach({querySelectorAll:()=>[a.node,b.node]});a.open.onclick(event());assert.equal(a.menu.open,true);assert.equal(a.form.shown,true);assert.equal(a.search.focused,true);
 a.inputs.find(input=>input.value==='USD').checked=true;a.form.onsubmit(event());assert.deepEqual(saved,[{id:'a',symbols:'BTC,USD'}]);assert.equal(renders,1);assert.equal(a.form.shown,false);assert.equal(b.inputs.find(input=>input.value==='BTC').checked,false);
 a.fields['[data-price-clear]'].onclick(event());a.form.onsubmit(event());assert.deepEqual(saved.at(-1),{id:'a',symbols:''});
 a.inputs.slice(0,20).forEach(input=>input.checked=true);a.form.onchange();assert.equal(a.inputs[20].disabled,true);
 assert.ok(a.inputs.slice(0,20).every(input=>!input.disabled));
 a.form.onsubmit(event());assert.equal(saved.length,3);assert.equal(markets.selectedMarketSymbols({symbols:saved.at(-1).symbols}).length,20);
 a.inputs[20].checked=true;a.form.onsubmit(event());assert.equal(saved.length,3);assert.match(a.fields['[data-price-error]'].textContent,/اضافه/);assert.doesNotMatch(a.fields['[data-price-error]'].textContent,/[0-9۰-۹]/);
 scope='b';b.form.onsubmit(event());assert.equal(saved.length,3);
 controller.attach({querySelectorAll:()=>[a.node,b.node]});
 const key=event();key.key='Escape';a.menu.onkeydown(key);assert.equal(a.menu.open,false);assert.equal(a.summary.focused,true);
 a.open.onclick(event());listeners.get('scroll')({target:a.form.inside});assert.equal(a.form.shown,true);listeners.get('scroll')({target:{}});assert.equal(a.form.shown,false);
 a.open.onclick(event());listeners.get('pointerdown')({target:{}});assert.equal(a.menu.open,false);assert.equal(a.form.shown,false);
 controller.attach({querySelectorAll:()=>[fixture('preview',[],true).node]});assert.equal(listeners.size,0);
});

test('Search normalizes Persian/Arabic text and updates empty category visibility', {skip:!vm.SourceTextModule},async()=>{
 const {PriceControls,normalizePriceSearch}=await module('platform/damedast/price-controls.js',{addEventListener(){},removeEventListener(){}});
 assert.equal(normalizePriceSearch('  بيت‌كوين  '),'بیت کوین');
 const item=fixture('search'),controller=new PriceControls({scope:()=>'',save(){},render(){}});controller.attach({querySelectorAll:()=>[item.node]});
 item.search.value='بيت كوين';item.search.oninput();assert.equal(item.choices.filter(choice=>!choice.hidden).length,1);assert.equal(item.group.hidden,false);
 item.search.value='missing symbol';item.search.oninput();assert.equal(item.group.hidden,true);assert.equal(item.fields['[data-price-no-results]'].hidden,false);
});

test('Finance presets use mixed summaries and independent widgets and migrate only an untouched original layout',()=>{
 const provider=readFileSync(new URL('../src/Modules/DameDast.Modules.DastPor/Widgets/DastPorWidgets.cs',import.meta.url),'utf8');
 const selected=provider.match(/DefaultWidgets => Defaults\(([^)]+)\)/)[1].match(/"[^"]+"/g).map(key=>'dastpor.'+JSON.parse(key));assert.deepEqual(selected,currentFinanceDefaults);
 const specs=[[10,0,5,2],[5,0,5,2],[0,0,5,2],[0,2,9,4],[9,2,6,7],[0,6,9,3]],defaults=currentFinanceDefaults.map((widgetKey,index)=>({widgetKey,positionX:specs[index][0],positionY:specs[index][1],width:specs[index][2],height:specs[index][3]}));
 const oldKeys=['net-worth','accounts','investments','monthly-income','monthly-expenses','cash-flow','installments','budget','recent-transactions'],oldPositions=[[0,0],[8,0],[0,2],[4,2],[8,2],[0,4],[4,4],[8,4],[0,6]];
 const layout={id:'finance',revision:0,widgets:oldKeys.map((key,index)=>({id:'old-'+index,widgetKey:'dastpor.'+key,configuration:null,width:index===0?8:4,height:2,positionX:oldPositions[index][0],positionY:oldPositions[index][1]}))};
 const app={definition:{key:'dastpor'},defaults};const updated=refreshFinanceDefaults(layout,app);assert.notEqual(updated,layout);assert.equal(updated.id,layout.id);assert.equal(updated.widgets.length,6);
 const definitions=currentFinanceDefaults.map(key=>({key,defaultSize:{width:6,height:4},minimumSize:{width:3,height:2},maximumSize:{width:15,height:10}}));
 assert.deepEqual(fitLayout(updated.widgets,definitions,15),updated.widgets);
 assert.equal(refreshFinanceDefaults({...layout,revision:1},app).revision,1);
 const custom=structuredClone(layout);custom.widgets[0].configuration={title:'Custom'};assert.equal(refreshFinanceDefaults(custom,app),custom);
 const moved=structuredClone(layout);moved.widgets[0].positionX=1;assert.equal(refreshFinanceDefaults(moved,app),moved);
 const foreign={...app,definition:{key:'damedast'}};assert.equal(refreshFinanceDefaults(layout,foreign),layout);
});

test('Google search is one input with no visible heading and has exactly 4x1 and 8x1 sizes', {skip:!vm.SourceTextModule},async()=>{
 const renderer=await module('platform/damedast/components/google-search.js'),markup=renderer.default();
 assert.match(markup,/data-platform-web-search/);assert.match(markup,/role="search"/);assert.match(markup,/<input type="search" name="query"/);assert.match(markup,/جست‌وجو در گوگل/);assert.doesNotMatch(markup,/<h[1-6]|<button|<textarea/);
 const source=readFileSync(new URL('../src/Modules/DameDast.Modules.Workspace/Widgets/WorkspaceWidgets.cs',import.meta.url),'utf8');
 const size=source.match(/Define\("google-search"[^\n]*width:\s*(\d+),\s*height:\s*(\d+)\)\s*with\s*\{\s*MinimumSize\s*=\s*new\((\d+),\s*(\d+)\),\s*MaximumSize\s*=\s*new\((\d+),\s*(\d+)\)/);assert.ok(size);
 const [width,height,minWidth,minHeight,maxWidth,maxHeight]=size.slice(1).map(Number),definition={key:'damedast.google-search',defaultSize:{width,height},minimumSize:{width:minWidth,height:minHeight},maximumSize:{width:maxWidth,height:maxHeight}};
 assert.deepEqual(suggestedSizes(definition),[{width:4,height:1},{width:8,height:1}]);
 const [fitted]=fitLayout([{id:'search',widgetKey:definition.key,positionX:0,positionY:0,width:8,height:2}],[definition]);assert.equal(fitted.width,8);assert.equal(fitted.height,1);
});

test('Price popover placement uses viewport coordinates and opens above low widgets without crossing side edges', {skip:!vm.SourceTextModule},async()=>{
 const {pricePopoverPosition}=await module('platform/damedast/price-controls.js');
 const viewport={left:0,top:0,width:800,height:600},panel={width:290,height:400};
 const top=pricePopoverPosition({left:30,top:40,bottom:62},panel,viewport);assert.equal(top.left,30);assert.equal(top.top,68);assert.equal(top.maxHeight,480);
 const low=pricePopoverPosition({left:750,top:550,bottom:572},panel,viewport);assert.equal(low.left,502);assert.ok(low.top<550);assert.ok(low.top+Math.min(panel.height,low.maxHeight)<=550-6);
 const left=pricePopoverPosition({left:-3,top:250,bottom:272},panel,viewport);assert.equal(left.left,8);
 const shifted=pricePopoverPosition({left:490,top:480,bottom:502},panel,{left:100,top:200,width:400,height:350});assert.ok(shifted.left>=108);assert.ok(shifted.left+panel.width<=492);assert.ok(shifted.top>=208);
});

function listenerFixture(){
 const handlers=new Map();
 return{handlers,document:{addEventListener:(name,fn)=>handlers.set(name,fn),removeEventListener:(name,fn)=>{if(handlers.get(name)===fn)handlers.delete(name);}}};
}

test('Both price triggers remain reusable after repeated toggles and native dismissal', {skip:!vm.SourceTextModule},async()=>{
 const {document}=listenerFixture(),{PriceControls}=await module('platform/damedast/price-controls.js',document);
 const a=fixture('toggle'),b=fixture('other'),controller=new PriceControls({scope:()=>'',save(){},render(){}});
 a.form.hidePopover=function(){assert.equal(a.menu.open,true,'hide before collapsing details');this.shown=false;};
 controller.attach({querySelectorAll:()=>[a.node,b.node]});assert.equal(a.menu.ontoggle,null);
 for(let index=0;index<10;index++){
  a.open.onclick(event());assert.equal(a.form.shown,true);assert.equal(a.open['aria-expanded'],'true');assert.equal(a.summary['aria-expanded'],'true');
  a.summary.onclick(event());assert.equal(a.form.shown,false);assert.equal(a.menu.open,false);
 }
 a.summary.onclick(event());a.form.shown=false;a.form.ontoggle();assert.equal(a.menu.open,false);assert.equal(a.open['aria-expanded'],'false');
 a.open.onclick(event());a.form.ontoggle();assert.equal(a.form.shown,true,'a queued native event must read current state');
 b.open.onclick(event());assert.equal(a.form.shown,false);assert.equal(b.form.shown,true);
 a.summary.onclick(event());assert.equal(a.form.shown,true);assert.equal(b.form.shown,false);
});

test('Detached cleanup and transient native popover failures never block replacement controls', {skip:!vm.SourceTextModule},async()=>{
 const {document,handlers}=listenerFixture(),{PriceControls}=await module('platform/damedast/price-controls.js',document);
 const controller=new PriceControls({scope:()=>'',save(){},render(){}}),old=fixture('old');
 controller.attach({querySelectorAll:()=>[old.node]});old.open.onclick(event());
 const queuedToggle=old.form.ontoggle,staleClick=old.open.onclick;
 old.node.isConnected=false;old.form.isConnected=false;old.form.hidePopover=()=>{throw Error('must not operate on a detached popover');};
 const replacement=fixture('replacement');assert.doesNotThrow(()=>controller.attach({querySelectorAll:()=>[replacement.node]}));
 assert.equal(old.open.onclick,null);assert.equal(old.summary.onclick,null);assert.equal(old.form.ontoggle,null);assert.equal(handlers.size,2);
 queuedToggle();staleClick(event());replacement.open.onclick(event());assert.equal(replacement.form.shown,true);
 replacement.form.hidePopover=()=>{throw Object.assign(Error('native state changed'),{name:'InvalidStateError'});};
 const latest=fixture('latest');assert.doesNotThrow(()=>controller.attach({querySelectorAll:()=>[latest.node]}));assert.equal(replacement.form.shown,false,'fallback resets the native popover attribute');
 let attempts=0;latest.form.showPopover=function(){if(++attempts===1)throw Object.assign(Error('transient native state'),{name:'InvalidStateError'});this.shown=true;};
 assert.doesNotThrow(()=>latest.open.onclick(event()));assert.equal(latest.menu.open,false);assert.equal(latest.open['aria-expanded'],'false');
 latest.summary.onclick(event());assert.equal(latest.form.shown,true,'the next click retries without a reload');
 controller.attach({querySelectorAll:()=>[]});assert.equal(handlers.size,0);assert.equal(latest.form.shown,false);
});

test('Mobile keyboard and viewport resize reposition an open chooser without disabling its buttons', {skip:!vm.SourceTextModule},async()=>{
 const {document}=listenerFixture(),windowEvents=new Map(),viewportEvents=new Map();
 const visualViewport={width:800,height:600,offsetLeft:0,offsetTop:0,addEventListener:(name,fn)=>viewportEvents.set(name,fn),removeEventListener:(name,fn)=>{if(viewportEvents.get(name)===fn)viewportEvents.delete(name);}};
 const globals={visualViewport,innerWidth:800,innerHeight:600,addEventListener:(name,fn)=>windowEvents.set(name,fn),removeEventListener:(name,fn)=>{if(windowEvents.get(name)===fn)windowEvents.delete(name);}};
 const {PriceControls}=await module('platform/damedast/price-controls.js',document,globals),item=fixture('keyboard');
 item.menu.getBoundingClientRect=()=>({left:30,top:40,bottom:62});item.form.getBoundingClientRect=()=>({width:290,height:400});
 const controller=new PriceControls({scope:()=>'',save(){},render(){}});controller.attach({querySelectorAll:()=>[item.node]});item.open.onclick(event());
 assert.equal(item.search.focusOptions.preventScroll,true);
 visualViewport.height=320;viewportEvents.get('resize')();windowEvents.get('resize')();viewportEvents.get('scroll')();
 assert.equal(item.form.shown,true);assert.equal(item.menu.open,true);assert.equal(item.form.style.maxHeight,'244px');
 assert.ok(parseFloat(item.form.style.top)+parseFloat(item.form.style.maxHeight)<=312);
 item.summary.onclick(event());item.open.onclick(event());assert.equal(item.form.shown,true);
 controller.attach({querySelectorAll:()=>[]});assert.equal(windowEvents.size,0);assert.equal(viewportEvents.size,0);
});
