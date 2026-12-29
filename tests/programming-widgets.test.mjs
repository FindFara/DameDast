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

const part=value=>Buffer.from(typeof value==='string'?value:JSON.stringify(value)).toString('base64url');
const jwt=(header,payload)=>`${part(header)}.${part(payload)}.signature`;

test('UUID generation uses secure v4 APIs',()=>{
 const uuids=tools.generateDeveloperUuids(20,webcrypto).split('\n');
 assert.equal(new Set(uuids).size,20);
 for(const value of uuids)assert.match(value,/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
 assert.match(tools.generateDeveloperUuids(1,{getRandomValues:array=>webcrypto.getRandomValues(array)}),/^[0-9a-f-]{36}$/);
 assert.throws(()=>tools.generateDeveloperUuids(0,webcrypto));assert.throws(()=>tools.generateDeveloperUuids(1,{}));
});

test('JWT keeps Unicode, large numbers and duplicate claims without verifying signatures',()=>{
 const payload='{"name":"فرا","large":900719925474099312345,"x":1,"x":2}',decoded=tools.decodeDeveloperJwt(jwt({alg:'HS256'},payload));
 assert.match(decoded.payload,/فرا/);assert.match(decoded.payload,/900719925474099312345/);assert.equal((decoded.payload.match(/"x":/g)||[]).length,2);
 assert.throws(()=>tools.decodeDeveloperJwt('not-a-token'));
 assert.throws(()=>tools.decodeDeveloperJwt(`${part({alg:'none'})}._w.signature`));
 assert.throws(()=>tools.decodeDeveloperJwt(jwt([],{})));
 assert.throws(()=>tools.decodeDeveloperJwt(jwt({},'['.repeat(201)+'0'+']'.repeat(201))));
 assert.throws(()=>tools.decodeDeveloperJwt('a'.repeat(200001)));
});

test('Random integers include both limits, handle negative/full safe ranges and reject modulo bias',()=>{
 const sample=value=>({getRandomValues(words){words[0]=Number(value>>32n);words[1]=Number(value&0xffffffffn);return words;}});
 assert.equal(tools.generateRandomInteger('-10','10',sample(0n)),-10);
 assert.equal(tools.generateRandomInteger(-10,10,sample(20n)),10);
 assert.equal(tools.generateRandomInteger(7,7,webcrypto),7);
 const min=Number.MIN_SAFE_INTEGER,max=Number.MAX_SAFE_INTEGER;
 assert.equal(tools.generateRandomInteger(min,max,sample(0n)),min);
 assert.equal(tools.generateRandomInteger(min,max,sample(BigInt(max)-BigInt(min))),max);
 const values=[(1n<<64n)-1n,9n];let calls=0;
 const provider={getRandomValues(words){calls++;return sample(values.shift()).getRandomValues(words);}};
 assert.equal(tools.generateRandomInteger(0,9,provider),9);assert.equal(calls,2);
 for(let i=0;i<100;i++){const value=tools.generateRandomInteger(-100,100,webcrypto);assert.ok(Number.isInteger(value)&&value>=-100&&value<=100);}
 for(const [a,b] of [['',1],[0,''],[2,1],[0.5,2],[0,Infinity],[true,10],[0,max+1]])assert.throws(()=>tools.generateRandomInteger(a,b,webcrypto));
 assert.throws(()=>tools.generateRandomInteger(0,1,{}));
});

test('Passwords honor length and every selected class, with lowercase always included',()=>{
 const symbolSet=new Set('!@#$%^&*()-_=+[]{};:,.?');
 for(const numbers of [false,true])for(const uppercase of [false,true])for(const symbols of [false,true])for(const length of [4,16,128]){
  const value=tools.generatePassword({length,numbers,uppercase,symbols},webcrypto);
  assert.equal(value.length,length);assert.match(value,/[a-z]/);
  assert.equal(/[0-9]/.test(value),numbers);assert.equal(/[A-Z]/.test(value),uppercase);
  assert.equal([...value].some(char=>symbolSet.has(char)),symbols);
  assert.ok([...value].every(char=>/[a-z]/.test(char)||(numbers&&/[0-9]/.test(char))||(uppercase&&/[A-Z]/.test(char))||(symbols&&symbolSet.has(char))));
 }
 assert.notEqual(tools.generatePassword({},webcrypto),tools.generatePassword({},webcrypto));
 for(const length of ['',3,129,4.5,Infinity])assert.throws(()=>tools.generatePassword({length},webcrypto));
 assert.throws(()=>tools.generatePassword({},{}));
});

test('Only the current developer widgets are available in Programming',()=>{
 assert.deepEqual(programmingWidgetKeys,['damedast.random-number','damedast.password','damedast.uuid','damedast.jwt-decoder']);
 for(const key of programmingWidgetKeys)assert.equal(widgetLibraryGroup(key),'programming');
 assert.equal(widgetLibraryGroup('damedast.network'),'tech');
 assert.equal(matchesWidgetLibrary('damedast.random-number','عدد تصادفی','programming','تصادفی'),true);
 assert.equal(matchesWidgetLibrary('damedast.password','رمز عبور','information','رمز'),false);
 const registry=readFileSync(resolve(web,'platform/damedast/widgets.js'),'utf8'),shell=readFileSync(resolve(web,'sw.js'),'utf8');
 assert.doesNotMatch(registry,/json-formatter|timestamp/);assert.doesNotMatch(shell,/components\/(?:json-formatter|timestamp)\.js/);
 for(const name of ['random-number','password'])assert.ok(shell.includes(`/components/${name}.js`));
 assert.ok(shell.includes('/components/shared/compact-generator.js'));
});

async function linkedModule(path,stubs,context){
 const cache=new Map();const get=key=>{if(cache.has(key))return cache.get(key);const values=stubs[key],module=values?new vm.SyntheticModule(Object.keys(values),function(){for(const[k,v]of Object.entries(values))this.setExport(k,v);},{context,identifier:key}):new vm.SourceTextModule(readFileSync(resolve(web,key),'utf8'),{context,identifier:key});cache.set(key,module);return module;};
 const entry=get(path);await entry.link((specifier,parent)=>get(resolve('/',dirname(parent.identifier),specifier).slice(1)));await entry.evaluate();return entry;
}

test('Compact generators share one output/copy row and no visible headings or success text', {skip:!vm.SourceTextModule},async()=>{
 for(const name of ['uuid','random-number','password','jwt-decoder']){
  const entry=await linkedModule(`platform/damedast/components/${name}.js`,{'platform/shared/text.js':{bilingual},'finance.js':{escapeHtml}});
  const markup=entry.namespace.default({widgetId:'widget-1',widgetConfiguration:{title:'<script>bad</script>'}});
  assert.match(markup,new RegExp(`data-programming-widget="${name}"`));assert.doesNotMatch(markup,/<script>/);assert.match(markup,/data-dev-id="widget-1"/);
  if(name==='jwt-decoder'){assert.match(markup,/امضا بررسی نمی‌شود/);assert.match(markup,/<h3>/);continue;}
  assert.doesNotMatch(markup,/data-dev-count|developer-hint|<textarea|<h[1-6]\b/);assert.match(markup,/class="uuid-controls"/);assert.match(markup,/<input type="text" data-dev-output[^>]*readonly/);
  assert.equal((markup.match(/data-dev-action="copy"/g)||[]).length,1);assert.equal((markup.match(new RegExp(`data-dev-action="${name}"`,'g'))||[]).length,1);
  assert.match(markup,/fi-rr-copy/);assert.match(markup,/fi-sr-copy/);assert.match(markup,/data-dev-status class="uuid-status"/);
  if(name==='random-number'){assert.match(markup,/data-dev-minimum/);assert.match(markup,/data-dev-maximum/);}
  if(name==='password')for(const field of ['length','numbers','uppercase','symbols'])assert.match(markup,new RegExp(`data-dev-${field}`));
 }
});

test('Controller isolates drafts, preserves options across renders, clears accounts and handles clipboard denial', {skip:!vm.SourceTextModule},async()=>{
 const copied=[],navigator={clipboard:{writeText:async value=>copied.push(value)}};
 const context=vm.createContext({navigator,crypto:webcrypto,localStorage:{setItem(){throw Error('must not persist');}},fetch(){throw Error('must not transmit');}});
 const entry=await linkedModule('platform/damedast/programming.js',{'platform/shared/text.js':{bilingual},'platform/damedast/programming-data.js':tools},context);
 const fixture=(id,type='password')=>{
  const fields={'[data-dev-source]':{value:''},'[data-dev-minimum]':{value:'1'},'[data-dev-maximum]':{value:'100'},'[data-dev-length]':{value:'16'},'[data-dev-numbers]':{checked:true},'[data-dev-uppercase]':{checked:true},'[data-dev-symbols]':{checked:false},'[data-dev-output]':{value:''},'[data-dev-status]':{textContent:'',dataset:{}},'[data-dev-action="copy"]':{disabled:true,dataset:{}}};
  const root={dataset:{devId:id,programmingWidget:type},isConnected:true,closest:()=>null,contains:()=>true,querySelector:selector=>fields[selector]||null};return {root,fields};
 };
 const first=fixture('one'),second=fixture('two'),controller=new entry.namespace.ProgrammingTools();
 controller.attach({querySelectorAll:()=>[first.root,second.root]},'account-a');
 first.fields['[data-dev-symbols]'].checked=true;first.fields['[data-dev-length]'].value='24';first.root.oninput();
 await controller.run('password',first.root,controller.states.get('one'));
 const password=first.fields['[data-dev-output]'].value;assert.equal(password.length,24);assert.equal(second.fields['[data-dev-output]'].value,'');
 await controller.run('copy',first.root,controller.states.get('one'));assert.deepEqual(copied,[password]);assert.equal(first.fields['[data-dev-status]'].textContent,'');assert.equal(first.fields['[data-dev-action="copy"]'].dataset.copied,'true');
 const rerender=fixture('one');controller.attach({querySelectorAll:()=>[rerender.root]},'account-a');assert.equal(rerender.fields['[data-dev-symbols]'].checked,true);assert.equal(rerender.fields['[data-dev-length]'].value,'24');assert.equal(rerender.fields['[data-dev-output]'].value,password);
 navigator.clipboard.writeText=async()=>{throw Error('denied');};await controller.run('copy',rerender.root,controller.states.get('one'));assert.match(rerender.fields['[data-dev-status]'].textContent,/خروجی را انتخاب کن/);assert.equal(rerender.fields['[data-dev-action="copy"]'].dataset.copied,'false');
 rerender.fields['[data-dev-length]'].value='3';rerender.root.onchange();assert.equal(rerender.fields['[data-dev-output]'].value,'');
 await controller.run('password',rerender.root,controller.states.get('one'));assert.equal(rerender.fields['[data-dev-status]'].dataset.error,'true');assert.equal(rerender.fields['[data-dev-action="copy"]'].disabled,true);
 const random=fixture('random','random-number');controller.attach({querySelectorAll:()=>[random.root]},'account-a');
 random.fields['[data-dev-minimum]'].value='0';random.fields['[data-dev-maximum]'].value='0';await controller.run('random-number',random.root,controller.states.get('random'));assert.equal(random.fields['[data-dev-output]'].value,'0');assert.equal(random.fields['[data-dev-action="copy"]'].disabled,false);
 random.fields['[data-dev-minimum]'].value='9';await controller.run('random-number',random.root,controller.states.get('random'));assert.equal(random.fields['[data-dev-output]'].value,'');assert.equal(random.fields['[data-dev-status]'].dataset.error,'true');
 controller.attach({querySelectorAll:()=>[rerender.root]},'account-b');assert.equal(rerender.fields['[data-dev-output]'].value,'');assert.equal(rerender.fields['[data-dev-length]'].value,'16');assert.equal(rerender.fields['[data-dev-symbols]'].checked,false);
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

test('Workspace does not inject generic controls and edit mode keeps content inert', {skip:!vm.SourceTextModule},async()=>{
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
 assert.doesNotMatch(markup,/widget-chrome|widget-options|fi-rr-menu-dots|fi-rr-plus/);
 assert.doesNotMatch(markup,/data-desk-action="choose-prices"|data-desk-action="choose-tools"|data-grid="add"/);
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

test('Generator sizes stay compact and retired tools disappear from saved layouts',()=>{
 const provider=readFileSync(new URL('../src/Modules/DameDast.Modules.Workspace/Widgets/WorkspaceWidgets.cs',import.meta.url),'utf8');
 const definition=key=>{
  const match=provider.match(new RegExp(`Define\\("${key}"[^\\n]*width:\\s*(\\d+),\\s*height:\\s*(\\d+)\\)\\s*with\\s*\\{\\s*MinimumSize\\s*=\\s*new\\((\\d+),\\s*(\\d+)\\),\\s*MaximumSize\\s*=\\s*new\\((\\d+),\\s*(\\d+)\\)`));
  assert.ok(match,key);const [width,height,minWidth,minHeight,maxWidth,maxHeight]=match.slice(1).map(Number);
  return {key:'damedast.'+key,defaultSize:{width,height},minimumSize:{width:minWidth,height:minHeight},maximumSize:{width:maxWidth,height:maxHeight}};
 };
 assert.deepEqual(suggestedSizes(definition('random-number')),[{width:5,height:1},{width:4,height:1}]);
 assert.deepEqual(suggestedSizes(definition('password')),[{width:5,height:2},{width:4,height:2}]);
 const kept={id:'keep-uuid',widgetKey:'damedast.uuid',positionX:0,positionY:0,width:4,height:1,configuration:{title:'Personal UUID'}};
 const retired=['json-formatter','timestamp'].map((key,index)=>({id:'old-'+index,widgetKey:'damedast.'+key,positionX:5,positionY:index*5,width:4,height:5}));
 const fitted=fitLayout([kept,...retired],[definition('uuid'),definition('random-number'),definition('password')]);
 assert.equal(fitted.length,1);assert.equal(fitted[0].id,kept.id);assert.deepEqual(fitted[0].configuration,kept.configuration);
});

test('Components opt into shared action glyphs and expose only their own actions', {skip:!vm.SourceTextModule},async()=>{
 const stubs={
  'finance.js':{escapeHtml},'i18n.js':{t:x=>x,localizedNumber:String},'platform/shared/text.js':{bilingual},
  'desk-markets.js':{deskMarketQuote:()=>null,marketMark:()=>'',defaultMarketSymbols:[]},'market-catalog.js':{instruments:[]},
  'google-services.js':{googleServices:[],googleServiceIcon:()=>''},'platform/damedast/bookmarks.js':{bookmarkUrl:()=>null}
 };
 const shared=await linkedModule('platform/shared/widget-button.js',stubs);
 const {widgetButton,widgetControls}=shared.namespace;
 assert.equal(widgetControls(),'');assert.equal(widgetControls([]),'');
 assert.match(widgetButton('Add','add','＋'),/fi-rr-plus-small/);assert.match(widgetButton('More','more','⋯'),/fi-rr-menu-dots/);
 assert.match(widgetButton('<script>','add','plus'),/&lt;script&gt;/);
 const prices=await linkedModule('platform/damedast/components/prices.js',stubs);
 const priceMarkup=prices.namespace.default({marketSymbols:[],marketData:{}});
 assert.equal((priceMarkup.match(/class="widget-chrome"/g)||[]).length,1);
 assert.equal((priceMarkup.match(/data-desk-action=/g)||[]).length,2);
 assert.match(priceMarkup,/data-desk-action="choose-prices"/);assert.match(priceMarkup,/data-desk-action="edit-prices"/);
 assert.match(priceMarkup,/fi-rr-menu-dots/);assert.match(priceMarkup,/fi-rr-plus/);
 const tools=await linkedModule('platform/damedast/components/tools.js',stubs);
 const toolMarkup=tools.namespace.default({toolIds:[],widgetSize:{width:3,height:3}});
 assert.equal((toolMarkup.match(/data-desk-action=/g)||[]).length,1);assert.match(toolMarkup,/data-desk-action="choose-tools"/);
 assert.match(toolMarkup,/fi-rr-plus/);assert.doesNotMatch(toolMarkup,/fi-rr-menu-dots/);
 assert.doesNotMatch(priceMarkup+toolMarkup,/data-grid="(?:add|edit|remove)"/);
});

test('UUID, random and password copy indicators reset for new output and ignore stale clipboard completion', {skip:!vm.SourceTextModule},async()=>{
 let finishCopy;const navigator={clipboard:{writeText:async()=>{}}};
 const entry=await linkedModule('platform/damedast/programming.js',{'platform/shared/text.js':{bilingual},'platform/damedast/programming-data.js':tools},vm.createContext({navigator,crypto:webcrypto}));
 for(const type of ['uuid','random-number','password']){
  const fields={'[data-dev-output]':{value:''},'[data-dev-status]':{textContent:'',dataset:{}},'[data-dev-action="copy"]':{disabled:true,dataset:{}}};
  const root={dataset:{devId:type,programmingWidget:type},isConnected:true,closest:()=>null,contains:()=>true,querySelector:selector=>fields[selector]||null};
  const controller=new entry.namespace.ProgrammingTools();controller.attach({querySelectorAll:()=>[root]},'account-a');const state=controller.states.get(type);
  await controller.run(type,root,state);await controller.run('copy',root,state);
  assert.equal(fields['[data-dev-action="copy"]'].dataset.copied,'true');assert.equal(fields['[data-dev-status]'].textContent,'');
  await controller.run(type,root,state);assert.equal(fields['[data-dev-action="copy"]'].dataset.copied,'false');
  navigator.clipboard.writeText=()=>new Promise(resolve=>finishCopy=resolve);
  const pending=controller.run('copy',root,state);controller.attach({querySelectorAll:()=>[root]},'account-b');finishCopy();await pending;
  assert.equal(fields['[data-dev-action="copy"]'].dataset.copied,'false');assert.equal(fields['[data-dev-output]'].value,'');
  navigator.clipboard.writeText=async()=>{};
 }
});

test('Empty copy is a complete no-op for UUID, random numbers and passwords', {skip:!vm.SourceTextModule},async()=>{
 let copies=0;
 const entry=await linkedModule('platform/damedast/programming.js',{'platform/shared/text.js':{bilingual},'platform/damedast/programming-data.js':tools},vm.createContext({navigator:{clipboard:{writeText:async()=>{copies++;}}},crypto:webcrypto}));
 for(const type of ['uuid','random-number','password']){
  const fields={'[data-dev-output]':{value:''},'[data-dev-status]':{textContent:'',dataset:{}},'[data-dev-action="copy"]':{disabled:true,dataset:{devAction:'copy'}}};
  const root={dataset:{devId:type,programmingWidget:type},isConnected:true,closest:()=>null,contains:()=>true,querySelector:selector=>fields[selector]||null};
  const controller=new entry.namespace.ProgrammingTools();controller.attach({querySelectorAll:()=>[root]},'account-a');const state=controller.states.get(type),before=JSON.stringify(state);
  await controller.run('copy',root,state);assert.equal(JSON.stringify(state),before);assert.equal(copies,0);
  let stopped=0;root.onclick({target:{closest:()=>fields['[data-dev-action="copy"]']},preventDefault(){},stopPropagation(){stopped++;}});
  assert.equal(stopped,1);assert.equal(copies,0);assert.equal(fields['[data-dev-action="copy"]'].disabled,true);assert.equal(fields['[data-dev-action="copy"]'].dataset.copied,'false');assert.equal(fields['[data-dev-status]'].textContent,'');
 }
});
