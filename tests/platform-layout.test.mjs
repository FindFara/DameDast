import assert from "node:assert/strict";
import test from "node:test";
import { activeCatalog, accepts, firstPosition, instantiate, fitLayout, mergeLayoutProjection, individualBookmarks, suggestedSizes, moveWithReflow, columnsForViewport, setColumns, maximumColumns, transferTranslators } from "../src/DameDast.Web/wwwroot/platform/shared/layout.js";
import { toolGridShape, serviceGroupMarkup } from "../src/DameDast.Web/wwwroot/platform/damedast/widgets.js";
import { cashForAccount } from "../src/DameDast.Web/wwwroot/platform/dastpor/widgets.js";

const definition = {
  key: "damedast.clock", defaultSize: { width: 4, height: 2 }, minimumSize: { width: 3, height: 2 },
  maximumSize: { width: 12, height: 8 }
};

test("layout keeps stable instance IDs and prevents overlaps or going outside the grid", () => {
  const [first] = instantiate([{ positionX: 0, positionY: 0, width: 4, height: 2, widgetKey: definition.key }]);
  assert.ok(accepts([first], { ...first, width: 5 }, definition));
  const second = firstPosition([first], definition);
  assert.notEqual(first.id, second.id);
  assert.equal(second.positionX, 4);
  assert.equal(accepts([first], { ...second, positionX: 3 }, definition), false);
  assert.equal(accepts([first], { ...second, width: 12 }, definition), false);
  assert.equal(accepts([first], { ...second, positionY: 256 }, definition), false);
});

test("DastPor transfers preserve total balance with exact integer arithmetic", () => {
  const cash = { id: "cash", data: { openingBalance: 600_000_000_001 } };
  const bank = { id: "bank", data: { openingBalance: 400_000_000_000 } };
  const rows = [
    { data: { accountId: cash.id, destinationId: bank.id, type: "transfer", amount: 125_000_000_005 } },
    { data: { accountId: cash.id, type: "expense", amount: 4 } },
    { data: { accountId: bank.id, type: "income", amount: 11 } }
  ];
  assert.equal(cashForAccount(cash, rows), 474_999_999_992n);
  assert.equal(cashForAccount(bank, rows), 525_000_000_016n);
  assert.equal(cashForAccount(cash, rows) + cashForAccount(bank, rows), 1_000_000_000_008n);
});

test("fixed desktop board has 150 cells and never spills beyond row ten", () => {
  const tile={key:"damedast.bookmark",defaultSize:{width:1,height:1},minimumSize:{width:1,height:1},maximumSize:{width:15,height:10}};
  const items=[];
  for(let n=0;n<150;n++) {
    const item=firstPosition(items,tile,String(n));
    assert.ok(item);
    items.push(item);
  }
  assert.equal(firstPosition(items,tile),null);
  assert.equal(items.at(-1).positionX,14);
  assert.equal(items.at(-1).positionY,9);
});

test("unplaced items stay unplaced across reloads without displacing visible cards", () => {
 const parked={id:"parked",widgetKey:definition.key,positionX:-1,positionY:-1,width:4,height:2,configuration:{title:"keep"}};
 const visible={id:"visible",widgetKey:definition.key,positionX:0,positionY:0,width:4,height:2,configuration:null};
 const fitted=fitLayout([parked,visible],[definition]);
 assert.deepEqual(fitted,[parked,visible]);
 assert.deepEqual(fitLayout(fitted,[definition]),fitted);
});

test("legacy bookmark containers become individual one-cell items without placeholder tiles", () => {
 const source=[{id:"old",widgetKey:"damedast.quick-links",positionX:0,positionY:0,width:6,height:2}];
 const records=[{id:"one",kind:"bookmark",data:{title:"One",url:"https://example.com/",tags:["quick"]}}];
 const upgraded=individualBookmarks(source,records);
 assert.equal(upgraded.length,1);
 assert.equal(upgraded[0].id,"one");
 assert.equal(upgraded[0].width,1);
 assert.equal(upgraded[0].height,1);
 assert.equal(upgraded[0].widgetKey,"damedast.bookmark");
 assert.deepEqual(individualBookmarks(upgraded,records),upgraded);
 assert.deepEqual(individualBookmarks(source,[]),[]);
 assert.equal(source[0].id,"old");
});

const tileDefinition={key:"damedast.bookmark",defaultSize:{width:1,height:1},minimumSize:{width:1,height:1},maximumSize:{width:15,height:10}};
test("size presets respect registry bounds and put the default first",()=>{
 assert.deepEqual(suggestedSizes(tileDefinition),[{width:1,height:1}]);
 assert.deepEqual(suggestedSizes({...tileDefinition,key:"damedast.prices",defaultSize:{width:3,height:4},minimumSize:{width:3,height:2}}),[{width:3,height:4},{width:3,height:2},{width:3,height:6}]);
 assert.deepEqual(suggestedSizes({...tileDefinition,key:"damedast.tools",defaultSize:{width:3,height:3},minimumSize:{width:2,height:3}}),[{width:3,height:3},{width:3,height:6},{width:2,height:4},{width:2,height:6}]);
 for(const key of ["damedast.stopwatch","damedast.timer"])assert.deepEqual(suggestedSizes({...tileDefinition,key,defaultSize:{width:2,height:2},minimumSize:{width:2,height:2}}),[{width:2,height:2}]);
 assert.deepEqual(suggestedSizes({...tileDefinition,key:"damedast.calendar",defaultSize:{width:3,height:3}}),[{width:3,height:3},{width:4,height:3},{width:4,height:4}]);
 assert.deepEqual(suggestedSizes({...tileDefinition,maximumSize:{width:1,height:1}}),[{width:1,height:1}]);
});
test("a full board swaps a displaced neighbour into the vacated cell without data loss",()=>{
 const items=Array.from({length:150},(_,i)=>({id:String(i),widgetKey:tileDefinition.key,positionX:i%15,positionY:Math.floor(i/15),width:1,height:1,configuration:{title:String(i)}}));
 const before=structuredClone(items),next=moveWithReflow(items,"0",1,0,[tileDefinition]);
 assert.ok(next);assert.equal(next.length,150);assert.deepEqual(items,before);
 assert.equal(next[0].positionX,1);assert.equal(next[1].positionX,0);
 for(const item of next){assert.ok(accepts(next,item,tileDefinition));assert.deepEqual(item.configuration,items[Number(item.id)].configuration);}
 assert.deepEqual(next.slice(2),items.slice(2));
 assert.equal(moveWithReflow(items,"0",15,0,[tileDefinition]),null);
});
test("moving a large card reflows collisions and preserves sizes and parked items",()=>{
 const big={id:"big",widgetKey:tileDefinition.key,positionX:0,positionY:0,width:2,height:2,configuration:{title:"keep"}};
 const items=[big,...Array.from({length:4},(_,i)=>({id:"n"+i,widgetKey:tileDefinition.key,positionX:2+i%2,positionY:Math.floor(i/2),width:1,height:1,configuration:null})),
  {id:"parked",widgetKey:tileDefinition.key,positionX:-1,positionY:-1,width:1,height:1,configuration:{url:"https://example.com"}}];
 const next=moveWithReflow(items,"big",2,0,[tileDefinition]);
 assert.ok(next);assert.deepEqual(next.at(-1),items.at(-1));
 next.filter(item=>item.positionX>=0).forEach(item=>assert.ok(accepts(next,item,tileDefinition)));
 assert.deepEqual(next.map(({id,width,height,configuration})=>({id,width,height,configuration})),items.map(({id,width,height,configuration})=>({id,width,height,configuration})));
 assert.equal(moveWithReflow(items,"missing",0,0,[tileDefinition]),null);
});

test("wide boards expose cells beyond column fifteen without mutating narrower projections",()=>{
 assert.ok(columnsForViewport(1800,800,8)>15);
 assert.ok(columnsForViewport(2400,800,8)>columnsForViewport(1800,800,8));
 assert.equal(columnsForViewport(360,700,2),15);
 try {
  setColumns(24);
  const old=Array.from({length:15},(_,x)=>({id:String(x),widgetKey:tileDefinition.key,positionX:x,positionY:0,width:1,height:1}));
  assert.equal(firstPosition(old,tileDefinition,"extra").positionX,15);
  const far={id:"wide",widgetKey:tileDefinition.key,positionX:23,positionY:1,width:1,height:1,configuration:{title:"keep"}};
  assert.ok(accepts([],far,tileDefinition));
  assert.equal(accepts([],{...far,positionX:24},tileDefinition),false);
  const source=[far],small=fitLayout(source,[tileDefinition],15);
  assert.notEqual(small[0].positionX,23);assert.equal(source[0].positionX,23);
  assert.deepEqual(fitLayout(source,[tileDefinition],24),source);
 }finally{setColumns(15);}
});
test("edits on a narrow board preserve saved positions that the edit does not touch",()=>{
 const far={id:"far",widgetKey:tileDefinition.key,positionX:19,positionY:1,width:1,height:1,configuration:{title:"Keep me"}};
 const near={...far,id:"near",positionX:1};
 const saved=[far,near],projection=fitLayout(saved,[tileDefinition],15);
 const moved={...projection[1],positionY:2};
 assert.deepEqual(mergeLayoutProjection(saved,projection,[projection[0],moved],[tileDefinition]),[far,moved]);
 assert.deepEqual(mergeLayoutProjection(saved,projection,[projection[0]],[tileDefinition]),[far]);
 const movedFar={...projection[0],positionY:3};
 assert.deepEqual(mergeLayoutProjection(saved,projection,[movedFar],[tileDefinition]),[movedFar]);
});
test("translator transfer preserves identity and configuration and retries without duplicating the target",()=>{
 const definition={...tileDefinition,key:"sarzaboon.translator",minimumSize:{width:3,height:2},defaultSize:{width:3,height:3}},
  old={id:"translator",widgetKey:"damedast.translator",positionX:0,positionY:6,width:3,height:3,configuration:{title:"My translator"}};
 const moved=transferTranslators([old],[],definition);
 assert.equal(moved.source.length,0);assert.equal(moved.target[0].id,old.id);
 assert.deepEqual(moved.target[0].configuration,old.configuration);
 assert.equal(moved.target[0].widgetKey,"sarzaboon.translator");
 assert.deepEqual(transferTranslators([old],moved.target,definition).target,moved.target);
 assert.equal(transferTranslators([old],[{...old,widgetKey:"sarzaboon.grammar"}],definition).source.length,1);
});

test("icon-only everyday tools use accessible names and auto-arrange on all four footprints",()=>{
 for(const [w,h] of [[3,3],[3,6],[2,4],[2,6]]){
  const shape=toolGridShape(13,w,h);
  assert.ok(shape.rows*shape.columns>=13);
  assert.ok(shape.rows*shape.columns<20);
  const markup=serviceGroupMarkup("tools",{},["gmail","gemini"],{width:w,height:h});
  assert.match(markup,/aria-label="(?:Gmail|جیمیل)"/);
  assert.doesNotMatch(markup,/<span>/);
  assert.match(markup,/gemini\.svg/);
 }
});

test("retired desk widgets are removed even from old cached catalogs and unplaced layouts", () => {
 const retired=["banking","search","games","key-generator","calculator"].map(key=>"damedast."+key);
 const templates=retired.map(key=>({...tileDefinition,key}));
 const defaults=retired.map(widgetKey=>({widgetKey,positionX:-1,positionY:-1,width:1,height:1}));
 const oldCatalog=[{definition:{key:"damedast"},widgets:[...templates,tileDefinition],defaults:[...defaults,{widgetKey:tileDefinition.key,positionX:2,positionY:1,width:1,height:1}]}];
 const filtered=activeCatalog(oldCatalog);
 assert.deepEqual(filtered[0].widgets,[tileDefinition]);
 assert.equal(filtered[0].defaults.length,1);
 const kept={...filtered[0].defaults[0],id:"kept",configuration:{title:"Keep me"}};
 const old=defaults.map((item,index)=>({...item,id:"old"+index}));
 assert.deepEqual(fitLayout([...old,kept],oldCatalog[0].widgets),[kept]);
 assert.equal(oldCatalog[0].widgets.length,6);
});

test('comfortable laptop projection keeps widgets larger without mutating saved positions or IDs', () => {
 const saved=[{id:'one',widgetKey:definition.key,positionX:20,positionY:1,width:4,height:3,configuration:{title:'Kept'}}];
 const before=structuredClone(saved);
 for(const [width,height] of [[1318,636],[1392,768],[1488,732]]) {
  const cols=columnsForViewport(width,height,8,84);
  assert.ok(cols>=15 && cols<=16);
  assert.ok((width-8*(cols-1))/cols>=80);
  const fitted=fitLayout(saved,[definition],cols);
  assert.equal(fitted[0].id,'one');assert.deepEqual(fitted[0].configuration,saved[0].configuration);
  assert.equal(fitted[0].width,4);assert.equal(fitted[0].height,3);
  assert.ok(fitted[0].positionX<cols);
  assert.deepEqual(saved,before);
 }
 assert.deepEqual(fitLayout(saved,[definition],30),saved);
});
