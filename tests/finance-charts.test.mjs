import test from "node:test";
import assert from "node:assert/strict";
import { financeSeries,financeChart,chartTypes } from "../src/DameDast.Web/wwwroot/platform/dastpor/charts.js";
import { fromJalali } from "../src/DameDast.Web/wwwroot/calendar.js";
const day=(year,month,date=1)=>fromJalali(year,month,date);
const tx=(type,amount,date,extra={})=>({kind:"transaction",data:{type,amount,date,category:"food"},...extra});
test("annual income has exactly 12 Persian months, excludes transfers, deleted and other years, and sums exact integers",()=>{
 const c={today:day(1405,10),records:[tx("income",9007199254740991,day(1405,1)),tx("income",2,day(1405,1,2)),tx("expense",99,day(1405,1)),tx("transfer",100,day(1405,1)),tx("income",80,day(1404,12)),tx("income",9,day(1405,2),{deleted:true})]};
 const series=financeSeries("year-income",c);
 assert.equal(series.values.length,12);assert.equal(series.values[0],9007199254740993n);
 assert.equal(series.values[1],0n);
 assert.equal(financeSeries("year-balance",c).values[0],9007199254740894n);
});
test("all chart types render finite geometry with negatives, and privacy omits data even from accessible markup",()=>{
 const c={today:day(1405,10),amountsVisible:true,records:[tx("expense",40,day(1405,2)),tx("income",20,day(1405,3))]};
 for(const chartType of chartTypes){
  const html=financeChart("year-balance",{...c,widgetConfiguration:{chartType}});
  assert.match(html,new RegExp('data-chart-type="'+chartType+'"'));assert.doesNotMatch(html,/NaN|Infinity/);
 }
 assert.doesNotMatch(financeChart("year-balance",{...c,amountsVisible:false}),/<svg|<table|40|20/);
 const blank={...c,records:[],widgetPreview:true};
 assert.match(financeChart("year-income",blank),/finance-chart-sample/);
 assert.doesNotMatch(financeChart("year-income",{...blank,widgetPreview:false}),/finance-chart-sample/);
});

test("privacy uses only labelled sample data in the picker and never reveals account names",()=>{
 const html=financeChart("accounts",{today:day(1405,1),widgetPreview:true,amountsVisible:false,records:[{id:"private",kind:"account",data:{name:"Secret account",openingBalance:987654321}}]});
 assert.match(html,/finance-chart-sample/);assert.match(html,/<svg/);
 assert.doesNotMatch(html,/Secret account|987654321/);
});

test("pie handles one slice, zero totals, mixed zeros and negative balances honestly",()=>{
 const c={today:day(1405,1),amountsVisible:true,widgetConfiguration:{chartType:"pie"},records:[tx("income",10,day(1405,1))]};
 const single=financeChart("year-income",c);
 assert.match(single,/<circle cx="170"/);assert.doesNotMatch(single,/NaN|Infinity/);
 assert.match(financeChart("year-income",{...c,records:[]}),/<circle/);
 const mixed=financeChart("year-income",{...c,records:[...c.records,tx("income",30,day(1405,2))]});
 assert.match(mixed,/<path d="M170/);assert.doesNotMatch(mixed,/NaN|Infinity/);
 const negative=financeChart("year-balance",{...c,records:[tx("expense",5,day(1405,1))]});
 assert.doesNotMatch(negative,/<path d="M170/);
 assert.match(negative,/non-negative|مقادیر منفی/);
});
