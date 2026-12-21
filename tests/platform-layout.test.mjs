import assert from "node:assert/strict";
import test from "node:test";
import { accepts, firstPosition, instantiate, fitLayout, individualBookmarks } from "../src/DameDast.Web/wwwroot/platform/shared/layout.js";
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
