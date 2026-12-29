import test from 'node:test';
import assert from 'node:assert/strict';
import * as vm from 'node:vm';
import {readFileSync} from 'node:fs';
import {resolve,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {webcrypto} from 'node:crypto';
import {fitLayout,suggestedSizes} from '../src/DameDast.Web/wwwroot/platform/shared/layout.js';
import * as tools from '../src/DameDast.Web/wwwroot/platform/damedast/programming-data.js';
import {programmingWidgetKeys,widgetLibraryGroup,matchesWidgetLibrary} from '../src/DameDast.Web/wwwroot/platform/damedast/programming-catalog.js';
const web=fileURLToPath(new URL('../src/DameDast.Web/wwwroot/',import.meta.url));
const bilingual=(en,fa)=>fa;
const escapeHtml=value=>String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');

test('JSON formatting preserves large numbers, duplicate keys, strings and their escapes',()=>{
 const input=' { "large": 900719925474099312345, "x": 1, "x": 2, "items": [ true, null, {"text":" a \\"b\\" "} ], "empty": {} } ';
 const pretty=tools.formatDeveloperJson(input),compact=tools.formatDeveloperJson(input,true);
 assert.ok(pretty.includes('900719925474099312345'));assert.ok(compact.includes('900719925474099312345'));
 assert.equal((compact.match(/"x":/g)||[]).length,2);
 assert.deepEqual(JSON.parse(pretty),JSON.parse(input));assert.deepEqual(JSON.parse(compact),JSON.parse(input));
 assert.ok(pretty.includes('\n  "large":'));assert.ok(compact.includes('" a \\"b\\" "'));
 for(const source of ['{}','[]','null','false','-0','"hello"'])assert.equal(tools.formatDeveloperJson(source),source);
 assert.throws(()=>tools.formatDeveloperJson('{"x":}'));assert.throws(()=>tools.formatDeveloperJson(' '.repeat(200001)));
 assert.throws(()=>tools.formatDeveloperJson('['.repeat(201)+'0'+']'.repeat(201)));
});

test('Timestamp conversion keeps units explicit and handles milliseconds and dates before the epoch',()=>{
 assert.equal(tools.timestampDetails('0').iso,'1970-01-01T00:00:00.000Z');
 assert.equal(tools.timestampDetails('1700000000.123').milliseconds,1700000000123);
 assert.equal(tools.timestampDetails('1700000000123','milliseconds').iso,'2023-11-14T22:13:20.123Z');
 assert.equal(tools.timestampDetails('-0.001').milliseconds,-1);
 assert.equal(tools.timestampDetails('-1').iso,'1969-12-31T23:59:59.000Z');
 assert.throws(()=>tools.timestampDetails('1.5','milliseconds'));assert.throws(()=>tools.timestampDetails('1','minutes'));
 assert.throws(()=>tools.timestampDetails('999999999999999999999'));assert.throws(()=>tools.timestampDetails('1e3'));
 const local=tools.dateTimestampDetails('2024-02-29T12:34:56.123');assert.equal(new Date(local.milliseconds).getFullYear(),2024);
 assert.throws(()=>tools.dateTimestampDetails('2023-02-29T12:00'));assert.throws(()=>tools.dateTimestampDetails('2024-02-30T12:00'));
 assert.throws(()=>tools.dateTimestampDetails('2024-12-01T25:00'));assert.throws(()=>tools.dateTimestampDetails('not-a-date'));
});

test('UUID generator produces v4 strings through the standard secure APIs and validates batch size',()=>{
 const values=tools.generateDeveloperUuids(20,webcrypto).split('\n');
 assert.equal(values.length,20);assert.equal(new Set(values).size,20);
 for(const value of values)assert.match(value,/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
 assert.equal(tools.generateDeveloperUuids(1,{getRandomValues:bytes=>bytes.fill(0)}),'00000000-0000-4000-8000-000000000000');
 assert.throws(()=>tools.generateDeveloperUuids(0,webcrypto));assert.throws(()=>tools.generateDeveloperUuids(21,webcrypto));assert.throws(()=>tools.generateDeveloperUuids(1,{}));
});

test('JWT decoder reads Unicode JSON locally, preserves large claims and rejects encrypted or malformed input',()=>{
 const part=text=>Buffer.from(text).toString('base64url');
 const header='{"alg":"example","typ":"JWT"}',payload='{"name":"فرا 🙂","id":900719925474099312345}';
 const result=tools.decodeDeveloperJwt(`${part(header)}.${part(payload)}.dummy`);
 assert.equal(JSON.parse(result.header).typ,'JWT');assert.equal(JSON.parse(result.payload).name,'فرا 🙂');assert.ok(result.payload.includes('900719925474099312345'));
 assert.equal(JSON.parse(tools.decodeDeveloperJwt(`${part(header)}.${part('{}')}.`).payload).constructor,Object);
 assert.throws(()=>tools.decodeDeveloperJwt('one.two.three.four.five'));assert.throws(()=>tools.decodeDeveloperJwt('bad!.body.signature'));
 assert.throws(()=>tools.decodeDeveloperJwt(`${part(header)}._w.signature`));assert.throws(()=>tools.decodeDeveloperJwt(`${part('[]')}.${part('{}')}.x`));
});

test('Developer widgets have a separate Programming category and category search remains scoped',()=>{
 assert.equal(programmingWidgetKeys.length,4);
 for(const key of programmingWidgetKeys)assert.equal(widgetLibraryGroup(key),'programming');
 assert.equal(widgetLibraryGroup('damedast.network'),'tech');
 assert.equal(matchesWidgetLibrary('damedast.json-formatter','مرتب‌ساز JSON','programming',' json '),true);
 assert.equal(matchesWidgetLibrary('damedast.json-formatter','مرتب‌ساز JSON','information','json'),false);
 assert.equal(matchesWidgetLibrary('damedast.network','شبکه','information',''),false);
 assert.equal(matchesWidgetLibrary('damedast.uuid','سازندهٔ UUID','tech','JWT'),false);
});

async function linkedModule(path,stubs,context){
 const cache=new Map();const get=key=>{if(cache.has(key))return cache.get(key);const values=stubs[key],module=values?new vm.SyntheticModule(Object.keys(values),function(){for(const[k,v]of Object.entries(values))this.setExport(k,v);},{context,identifier:key}):new vm.SourceTextModule(readFileSync(resolve(web,key),'utf8'),{context,identifier:key});cache.set(key,module);return module;};
 const entry=get(path);await entry.link((specifier,parent)=>get(resolve('/',dirname(parent.identifier),specifier).slice(1)));await entry.evaluate();return entry;
}

test('All four widget templates have independent inputs and escaped titles; JWT warns about unverified claims', {skip:!vm.SourceTextModule},async()=>{
 for(const name of ['json-formatter','timestamp','uuid','jwt-decoder']){
  const entry=await linkedModule(`platform/damedast/components/${name}.js`,{'platform/shared/text.js':{bilingual},'finance.js':{escapeHtml}});
  const markup=entry.namespace.default({widgetId:'widget-1',widgetConfiguration:{title:'<script>bad</script>'}});
  assert.match(markup,new RegExp(`data-programming-widget="${name}"`));assert.doesNotMatch(markup,/<script>/);assert.match(markup,/data-dev-output/);assert.match(markup,/data-dev-id="widget-1"/);
  if(name==='json-formatter')assert.doesNotMatch(markup,/<h[1-6]\b/);
  if(['timestamp','jwt-decoder'].includes(name))assert.match(markup,/<h3>/);
  if(name==='jwt-decoder')assert.match(markup,/امضا بررسی نمی‌شود/);
  if(name==='uuid'){assert.doesNotMatch(markup,/data-dev-count|developer-hint|<textarea|<h[1-6]\b/);assert.match(markup,/data-dev-status class="uuid-status"/);assert.match(markup,/class="uuid-output-field"/);assert.match(markup,/<input type="text" data-dev-output[^>]*readonly/);assert.equal((markup.match(/data-dev-action="copy"/g)||[]).length,1);assert.equal((markup.match(/data-dev-action="uuid"/g)||[]).length,1);const row=markup.match(/<div class="uuid-controls">([\s\S]*)<\/div><span data-dev-status/);assert.ok(row);assert.match(row[1],/uuid-output-field/);assert.match(row[1],/data-dev-action="uuid"/);}
 }
});

test('Tool controllers isolate widget drafts, keep them only in memory, clear accounts and handle copy errors', {skip:!vm.SourceTextModule},async()=>{
 const copied=[],navigator={clipboard:{writeText:async value=>copied.push(value)}};
 const context=vm.createContext({navigator,crypto:webcrypto,Date,localStorage:{setItem(){throw Error('must not persist');}},fetch(){throw Error('must not send developer input');}});
 const entry=await linkedModule('platform/damedast/programming.js',{'platform/shared/text.js':{bilingual},'platform/damedast/programming-data.js':tools},context);
 function fixture(id,source=''){
  const fields={'[data-dev-source]':{value:source},'[data-dev-output]':{value:''},'[data-dev-status]':{textContent:'',dataset:{}},'[data-dev-action="copy"]':{disabled:true}};
  const root={dataset:{devId:id,programmingWidget:'json-formatter'},isConnected:true,closest:()=>null,contains:()=>true,querySelector:selector=>fields[selector]||null};return{root,fields};
 }
 const first=fixture('one'),second=fixture('two'),controller=new entry.namespace.ProgrammingTools();
 controller.attach({querySelectorAll:()=>[first.root,second.root]},'account-a');
 first.fields['[data-dev-source]'].value='{"a":1}';first.root.oninput();await controller.run('format',first.root,controller.states.get('one'));
 assert.equal(first.fields['[data-dev-output]'].value,'{\n  "a": 1\n}');assert.equal(second.fields['[data-dev-output]'].value,'');
 await controller.run('copy',first.root,controller.states.get('one'));assert.equal(copied.length,1);assert.equal(first.fields['[data-dev-status]'].textContent,'خروجی کپی شد');
 navigator.clipboard.writeText=async()=>{throw Error('denied');};await controller.run('copy',first.root,controller.states.get('one'));assert.match(first.fields['[data-dev-status]'].textContent,/خروجی را انتخاب کن/);
 const rerender=fixture('one');controller.attach({querySelectorAll:()=>[rerender.root]},'account-a');assert.equal(rerender.fields['[data-dev-source]'].value,'{"a":1}');
 rerender.fields['[data-dev-source]'].value='{';rerender.root.oninput();await controller.run('format',rerender.root,controller.states.get('one'));assert.equal(rerender.fields['[data-dev-output]'].value,'');assert.equal(rerender.fields['[data-dev-status]'].dataset.error,'true');
 controller.attach({querySelectorAll:()=>[rerender.root]},'account-b');assert.equal(rerender.fields['[data-dev-source]'].value,'');assert.equal(rerender.fields['[data-dev-output]'].value,'');
});


test('UUID widget always generates one value and its inline copy action copies that value', {skip:!vm.SourceTextModule},async()=>{
 const calls=[],copied=[],expected='12345678-1234-4234-8234-123456789abc';
 const context=vm.createContext({navigator:{clipboard:{writeText:async value=>copied.push(value)}}});
 const entry=await linkedModule('platform/damedast/programming.js',{'platform/shared/text.js':{bilingual},'platform/damedast/programming-data.js':{...tools,generateDeveloperUuids:count=>{calls.push(count);return expected;}}},context);
 const fields={'[data-dev-output]':{value:''},'[data-dev-status]':{textContent:'',dataset:{}},'[data-dev-action="copy"]':{disabled:true}};
 const root={dataset:{devId:'uuid-one',programmingWidget:'uuid'},isConnected:true,closest:()=>null,contains:()=>true,querySelector:selector=>fields[selector]||null};
 const controller=new entry.namespace.ProgrammingTools();controller.attach({querySelectorAll:()=>[root]},'account-a');
 const state=controller.states.get('uuid-one');state.count='20';
 await controller.run('uuid',root,state);assert.deepEqual(calls,[1]);assert.equal(fields['[data-dev-output]'].value,expected);assert.equal(fields['[data-dev-action="copy"]'].disabled,false);
 await controller.run('copy',root,state);assert.deepEqual(copied,[expected]);assert.equal(fields['[data-dev-status]'].textContent,'');
 await controller.run('uuid',root,state);assert.deepEqual(calls,[1,1]);assert.equal(fields['[data-dev-output]'].value.split('\n').length,1);
});


test('UUID placements use one row and offer only four- and five-column sizes',()=>{
 const provider=readFileSync(new URL('../src/Modules/DameDast.Modules.Workspace/Widgets/WorkspaceWidgets.cs',import.meta.url),'utf8');
 const size=provider.match(/Define\("uuid"[^\n]*width:\s*(\d+),\s*height:\s*(\d+)\)\s*with\s*\{\s*MinimumSize\s*=\s*new\((\d+),\s*(\d+)\),\s*MaximumSize\s*=\s*new\((\d+),\s*(\d+)\)/);
 assert.ok(size,'UUID size definition');const [width,height,minWidth,minHeight,maxWidth,maxHeight]=size.slice(1).map(Number);
 assert.equal(height,1);assert.equal(minHeight,1);assert.equal(maxHeight,1);
 const definition={key:'damedast.uuid',defaultSize:{width,height},minimumSize:{width:minWidth,height:minHeight},maximumSize:{width:maxWidth,height:maxHeight}};
 const old={id:'11111111-1111-4111-8111-111111111111',widgetKey:definition.key,positionX:2,positionY:2,width:3,height:5,configuration:{title:'My UUID'}};
 const [fitted]=fitLayout([old],[definition]);assert.equal(fitted.height,1);assert.equal(fitted.width,4);assert.equal(fitted.id,old.id);assert.equal(fitted.positionX,old.positionX);assert.equal(fitted.positionY,old.positionY);assert.deepEqual(fitted.configuration,old.configuration);assert.equal(old.height,5);
 const [wide]=fitLayout([{...old,width:6,height:1}],[definition]);assert.equal(wide.width,5);assert.equal(wide.id,old.id);assert.equal(wide.height,1);
 const presets=suggestedSizes(definition);assert.ok(presets.length>0);assert.deepEqual(presets,[{width:4,height:1},{width:5,height:1}]);
});

test('Every provider widget receives the same controls and edit mode keeps content inert', {skip:!vm.SourceTextModule},async()=>{
 const entry=await linkedModule('platform/shared/workspace.js',{
  'finance.js':{escapeHtml},'i18n.js':{t:x=>x,localizedNumber:String},
  'platform/shared/text.js':{bilingual,platformText:x=>x},
  'platform/damedast/clocks.js':{workspaceClockGroup:[],clockCatalogKey:x=>x,workspaceClockMarkup:()=>''},
  'platform/damedast/day-calendar.js':{calendarWidgetTypes:[],calendarCatalogKey:x=>x,calendarModel:()=>'',calendarSystem:()=>'',calendarKey:()=>''},
  'platform/damedast/shortcuts.js':{bookmarkChoices:()=>[],bookmarkMark:()=>''},
  'platform/dastpor/charts.js':{chartTypes:[],chartThumb:()=>'',chartLabel:()=>'',hasChart:()=>false}
 });
 const Grid=entry.namespace.WorkspaceGrid,grid=new Grid({});
 const keys=['damedast.prices','damedast.tools','damedast.uuid','dastpor.accounts','sarosamoon.tasks','sarzaboon.flashcards'];
 const definitions=keys.map(key=>({key,displayName:key,icon:'notes',defaultSize:{width:1,height:1},minimumSize:{width:1,height:1},maximumSize:{width:2,height:2}}));
 const layout={widgets:keys.map((widgetKey,index)=>({id:'item-'+index,widgetKey,positionX:index,positionY:0,width:1,height:1}))};
 const markup=grid.markup(layout,definitions,()=>'<span>content</span>');
 assert.equal((markup.match(/class="widget-chrome"/g)||[]).length,keys.length);
 assert.equal((markup.match(/class="widget-options"/g)||[]).length,keys.length);
 assert.equal((markup.match(/fi-rr-menu-dots/g)||[]).length,keys.length);
 assert.equal((markup.match(/fi-rr-plus/g)||[]).length,keys.length);
 assert.equal((markup.match(/data-desk-action="choose-prices"/g)||[]).length,1);
 assert.equal((markup.match(/data-desk-action="choose-tools"/g)||[]).length,1);
 assert.doesNotMatch(markup,/class="widget-delete"/);
 grid.editing=true;
 const editing=grid.markup(layout,definitions,()=>'<span>content</span>');
 assert.doesNotMatch(editing,/class="widget-chrome"/);
 assert.equal((editing.match(/class="widget-delete"/g)||[]).length,keys.length);
 assert.equal((editing.match(/class="product-widget-content" inert/g)||[]).length,keys.length);
 assert.equal((editing.match(/fi-rr-cross/g)||[]).length,keys.length);
});

test('Compact network size is four columns by two rows and existing placements fit it',()=>{
 const provider=readFileSync(new URL('../src/Modules/DameDast.Modules.Workspace/Widgets/WorkspaceWidgets.cs',import.meta.url),'utf8');
 const size=provider.match(/Define\("network"[^\n]*width:\s*(\d+),\s*height:\s*(\d+)\)\s*with\s*\{\s*MinimumSize\s*=\s*new\((\d+),\s*(\d+)\),\s*MaximumSize\s*=\s*new\((\d+),\s*(\d+)\)/);
 assert.ok(size);const [width,height,minWidth,minHeight,maxWidth,maxHeight]=size.slice(1).map(Number);
 const definition={key:'damedast.network',defaultSize:{width,height},minimumSize:{width:minWidth,height:minHeight},maximumSize:{width:maxWidth,height:maxHeight}};
 assert.deepEqual(suggestedSizes(definition),[{width:4,height:2}]);
 const [fitted]=fitLayout([{id:'network-one',widgetKey:definition.key,positionX:0,positionY:0,width:3,height:4}],[definition]);
 assert.equal(fitted.width,4);assert.equal(fitted.height,2);assert.equal(fitted.id,'network-one');
});
