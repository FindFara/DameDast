import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {parseHTML} from 'linkedom';
import {companionDefaults,companionCatalog,isCompanionPreset,usesCompanionGrid} from '../src/DameDast.Web/wwwroot/platform/shared/companion-presets.js';
import {refreshCompanionDefaults} from '../src/DameDast.Web/wwwroot/platform/shared/companion-defaults.js';
import {firstPosition,accepts,fitLayout} from '../src/DameDast.Web/wwwroot/platform/shared/layout.js';
import {financeWidgets} from '../src/DameDast.Web/wwwroot/platform/dastpor/widgets.js';
import {productivityWidgets} from '../src/DameDast.Web/wwwroot/platform/sarosamoon/widgets.js';
import {languageWidgets} from '../src/DameDast.Web/wwwroot/platform/sarzaboon/widgets.js';
import {setLanguage} from '../src/DameDast.Web/wwwroot/i18n.js';
const modules={dastpor:'DastPor',sarosamoon:'SarOSamoon',sarzaboon:'SarZaboon'};
const context={today:'2026-12-31',now:new Date('2026-12-31T12:00:00Z'),records:[],amountsVisible:true,connectedSnapshots:[],marketData:{}};
function oldPacked(key,specs){
 const items=[];
 for(const [name,width,height] of specs)items.push(firstPosition(items,{key:key+'.'+name,defaultSize:{width,height},minimumSize:{width:3,height:2},maximumSize:{width:15,height:10}},'old-'+name,15));
 return {id:'workspace',revision:0,widgets:items};
}
const previous={
 dastpor:{id:'workspace',revision:0,widgets:['year-income','year-expenses','year-balance','category-expenses'].map((name,i)=>({id:'old-'+i,widgetKey:'dastpor.'+name,width:6,height:4,positionX:i%2*6,positionY:Math.floor(i/2)*4}))},
 sarosamoon:oldPacked('sarosamoon',[['tasks',3,6],['today',6,2],['notes',3,4],...['routines','habits','goals','reminders','daily-progress'].map(name=>[name,4,2])]),
 sarzaboon:oldPacked('sarzaboon',[['daily-words',8,2],...['flashcards','review','grammar','learning-progress','study-calendar'].map(name=>[name,4,2])]),
};

test('six-card presets agree with server defaults and fit the base grid without overlaps',()=>{
 for(const [key,module] of Object.entries(modules)){
  const source=readFileSync(new URL(`../src/Modules/DameDast.Modules.${module}/Widgets/${module}Widgets.cs`,import.meta.url),'utf8');
  const keys=source.match(/DefaultWidgets => Defaults\(([^)]+)\)/)[1].match(/"[^"]+"/g).map(x=>key+'.'+JSON.parse(x));
  const defaults=companionDefaults(key);assert.equal(defaults.length,6);assert.deepEqual(keys,defaults.map(x=>x.widgetKey));
  const positions=new Map([...source.matchAll(/\["([^"]+)"\] = \((\d+), (\d+)\)/g)].map(([,name,x,y])=>[name,[+x,+y]]));
  const parsed=new Map([...source.matchAll(/Define\("([^"]+)", "[^"]+", "[^"]+", "[^"]+", width: (\d+), height: (\d+)\)/g)].map(([,name,width,height])=>[key+'.'+name,{width:+width,height:+height}]));
  const placed=[];
  for(const item of defaults){
   assert.deepEqual([item.positionX,item.positionY],positions.get(item.widgetKey));
   assert.deepEqual({width:item.width,height:item.height},parsed.get(item.widgetKey));
   assert.ok(accepts(placed,{...item,id:item.widgetKey},{minimumSize:{width:3,height:2},maximumSize:{width:15,height:10}},15),item.widgetKey);
   placed.push({...item,id:item.widgetKey});
  }
  assert.ok(isCompanionPreset({widgets:placed}));
  const definitions=placed.map(item=>({key:item.widgetKey,defaultSize:item,minimumSize:{width:3,height:2},maximumSize:{width:15,height:10}}));
  assert.deepEqual(fitLayout(placed,definitions,15),placed);
 }
});

test('only exact revision-zero legacy presets migrate and customized boards retain their identity',()=>{
 for(const key of Object.keys(modules)){
  const layout=previous[key],snapshot=structuredClone(layout),app={definition:{key},defaults:companionDefaults(key)};
  const updated=refreshCompanionDefaults(layout,app);
  assert.notEqual(updated,layout);assert.equal(updated.id,layout.id);assert.equal(updated.widgets.length,6);
  assert.deepEqual(layout,snapshot);
  for(const item of updated.widgets){const previous=layout.widgets.find(old=>old.widgetKey===item.widgetKey);assert.ok(item.id);if(previous)assert.equal(item.id,previous.id,"preserve per-instance drafts and preferences");}
  for(const mutate of [x=>x.revision=1,x=>x.widgets[0].positionX++,x=>x.widgets[0].width++,x=>x.widgets[0].configuration={title:'My title'},x=>x.widgets[0].configuration={chartType:'pie'},x=>x.widgets.pop()]){
   const custom=structuredClone(layout);mutate(custom);assert.equal(refreshCompanionDefaults(custom,app),custom);
  }
  assert.equal(refreshCompanionDefaults(updated,app),updated);
  assert.equal(refreshCompanionDefaults(layout,{...app,defaults:[]}),layout);
 }
});

test('cached companion catalogs adopt current defaults while unrelated or incomplete catalogs stay intact',()=>{
 for(const key of Object.keys(modules)){
  const defaults=companionDefaults(key),widgets=defaults.map(item=>({key:item.widgetKey,minimumSize:{width:3,height:2},maximumSize:{width:15,height:10},defaultSize:{width:4,height:2}})),old={definition:{key},widgets,defaults:[]};
  const app=companionCatalog(old);assert.deepEqual(app.defaults,defaults);assert.deepEqual(old.defaults,[]);
  for(const item of defaults)assert.deepEqual(app.widgets.find(type=>type.key===item.widgetKey).defaultSize,{width:item.width,height:item.height});
  const incomplete={...old,widgets:widgets.slice(1)};assert.equal(companionCatalog(incomplete),incomplete);
 }
 const other={definition:{key:'damedast'},widgets:[],defaults:[]};assert.equal(companionCatalog(other),other);
});

test('every default widget has an honest empty state without production sample records or unconnected translation claims',()=>{
 setLanguage('fa');
 for(const [key,renderer] of Object.entries({dastpor:financeWidgets,sarosamoon:productivityWidgets,sarzaboon:languageWidgets})){
  for(const item of companionDefaults(key)){
   const html=renderer(item.widgetKey.slice(key.length+1),{...context,widgetSize:{width:item.width,height:item.height},panel:{},draft:{}});
   assert.ok(html.length>20,item.widgetKey);assert.doesNotMatch(html,/undefined|NaN|Infinity|data-chart-sample|سرویس ترجمه متصل نیست/);
   const {document}=parseHTML(html);
   assert.equal(document.querySelector('script'),null,item.widgetKey);
  }
 }
});

test('finance privacy covers values and language card content is escaped with bounded progress',()=>{
 setLanguage('fa');
 const records=[{id:'bank',kind:'account',data:{name:'Daily',openingBalance:'987654321'}},{id:'tx',kind:'transaction',data:{type:'income',amount:'123456789',note:'salary',category:'Salary',date:context.today,accountId:'bank'}}];
 for(const name of ['net-worth','monthly-income','monthly-expenses','recent-transactions','accounts']){
  const html=financeWidgets(name,{...context,records,amountsVisible:false});assert.match(html,/••••/);assert.doesNotMatch(html,/987654321|123456789/);
 }
 const evil='<img src=x onerror=alert(1)>';
 const language=[{kind:'languageVocabulary',id:'words',data:{date:context.today,words:[{term:evil,meaning:evil,example:evil}]}},{kind:'languageLesson',id:'lesson',data:{title:evil,topic:evil,date:context.today}},{kind:'languageGoal',id:'goal',data:{dailyWords:0}}];
 for(const name of ['daily-words','grammar','learning-progress','flashcards']){
  const html=languageWidgets(name,{...context,records:language}),{document}=parseHTML(html);
  assert.equal(document.querySelector('img,script'),null);assert.doesNotMatch(html,/NaN|Infinity/);
 }
 const html=productivityWidgets('goals',{...context,records:[{kind:'personalGoal',data:{title:evil,progress:150}}]});
 assert.match(html,/width:100%/);assert.doesNotMatch(html,/<img/);
});


test('the base companion grid remains stable after moving a card or customizing its title',()=>{
 for(const key of Object.keys(modules)){
  const widgets=companionDefaults(key).map(item=>({...item}));
  widgets[0].configuration={title:'Mine'};widgets[0].positionX=9;widgets[0].width=4;
  assert.ok(!isCompanionPreset({widgets}));assert.ok(usesCompanionGrid({widgets}));
  const wide=structuredClone(widgets);wide[0].positionX=15;assert.equal(usesCompanionGrid({widgets:wide}),false);
 }
 assert.equal(usesCompanionGrid({widgets:[{widgetKey:'damedast.clock',positionX:0,width:4}]}),false);
});
