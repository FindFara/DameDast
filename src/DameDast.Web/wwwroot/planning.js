import {monthOf,inMonth,validMonth,monthBounds,dateInMonth,budgetBounds} from './calendar.js';
export const categoryColors=['#75b29a','#dabf83','#829bc9','#bb94c8','#db9a81','#8fb6bc','#a9ba7c','#b5a59d','#b8cbbd','#91a6bc','#cfb1b6','#95b3a4'];
export const extraCategories=['Investment','Savings'];
export const customCategoryId=id=>'custom:'+id;
export function categoryList(records,base){return [...base.map((name,i)=>({id:name,name,color:categoryColors[i%categoryColors.length],builtin:true})),...extraCategories.map((name,i)=>({id:name,name,color:categoryColors[(i+6)%categoryColors.length],builtin:true})),...records.filter(r=>r.kind==='category'&&!r.deleted).map(r=>({id:customCategoryId(r.id),name:r.data.name,color:r.data.color,builtin:false,recordId:r.id}))];}
export function categoryInfo(records,base,id){return categoryList(records,base).find(c=>c.id===id)||{id,name:'Deleted category',color:'#9aaba2',builtin:true};}
export function validatePlan(data){if(!validMonth(data.month)||!Number.isSafeInteger(data.total)||data.total<=0||data.total>1e12||!Array.isArray(data.rows)||data.rows.length<1||data.rows.length>30)throw Error('Enter a valid monthly amount and categories.');if(new Set(data.rows.map(r=>r.category)).size!==data.rows.length)throw Error('Each category can appear only once.');if(data.rows.some(r=>!Number.isInteger(r.basisPoints)||r.basisPoints<0||r.basisPoints>10000)||data.rows.reduce((s,r)=>s+r.basisPoints,0)>10000)throw Error('Percentages must total 100% or less.');}
export function allocate(total,rows){const all=[...rows.map(r=>({...r})),{category:'__unassigned',basisPoints:10000-rows.reduce((s,r)=>s+r.basisPoints,0)}];if(!Number.isSafeInteger(total)||total<0||all.some(r=>!Number.isInteger(r.basisPoints)||r.basisPoints<0)||all.reduce((s,r)=>s+r.basisPoints,0)!==10000)throw Error('Invalid allocation.');const result=all.map((r,i)=>{const value=BigInt(total)*BigInt(r.basisPoints);return {...r,amount:Number(value/10000n),remainder:value%10000n,index:i};});let remaining=total-result.reduce((s,r)=>s+r.amount,0);const order=[...result].sort((a,b)=>a.remainder===b.remainder?a.index-b.index:a.remainder>b.remainder?-1:1);for(let i=0;i<remaining;i++)order[i].amount++;return result.map(({remainder,index,...r})=>r);}
export function monthActual(records,month){const result=new Map();for(const r of records.filter(r=>r.kind==='transaction'&&!r.deleted&&inMonth(r.data.date,month))){if(r.data.type==='expense'||r.data.type==='transfer'&&r.data.category!=='Other')result.set(r.data.category,(result.get(r.data.category)||0)+r.data.amount);}return result;}
export function comparePlan(records,month){const plan=records.find(r=>r.kind==='allocationPlan'&&!r.deleted&&r.data.month===month),actual=monthActual(records,month),planned=plan?allocate(plan.data.total,plan.data.rows):[];const rows=planned.map(r=>({...r,actual:actual.get(r.category)||0}));for(const [category,amount] of actual)if(!rows.some(r=>r.category===category))rows.push({category,basisPoints:0,amount:0,actual:amount});const spent=[...actual.values()].reduce((s,v)=>s+v,0);return {plan,rows,total:plan?.data.total||0,spent,remaining:(plan?.data.total||0)-spent};}
export function recurringForMonth(records,month){return records.filter(r=>r.kind==='monthlyExpense'&&!r.deleted&&r.data.startMonth<=month&&(!r.data.endMonth||r.data.endMonth>=month)).map(r=>{const payment=records.find(p=>p.kind==='transaction'&&!p.deleted&&p.data.recurringExpenseId===r.id&&p.data.recurringMonth===month);return {...r,dueDate:dateInMonth(month,r.data.day),payment};});}
// Legacy monthly records remain intact; the latest definition becomes the standing limit.
export function visibleBudgets(records,month){
 const latest=new Map();
 const rank=r=>r.data.fixed?'9'+(r.data.updatedAt||''):r.data.updatedAt||budgetBounds(r.data).start;
 for(const r of records.filter(r=>r.kind==='budget'&&!r.deleted)){
  const previous=latest.get(r.data.category);
  if(!previous||rank(r)>rank(previous)||rank(r)===rank(previous)&&r.id>previous.id)latest.set(r.data.category,r);
 }
 return [...latest.values()];
}
export function spentForBudget(records,budget,month){const {start,end}=month?monthBounds(month):budgetBounds(budget.data);return records.filter(r=>r.kind==='transaction'&&!r.deleted&&r.data.type==='expense'&&r.data.category===budget.data.category&&r.data.date>=start&&r.data.date<end).reduce((s,r)=>s+r.data.amount,0);}

export const categoryHasTransactions=(records,category)=>records.some(r=>r.kind==='transaction'&&!r.deleted&&r.data.category===category);
