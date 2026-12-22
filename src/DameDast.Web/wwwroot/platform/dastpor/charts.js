import { escapeHtml as esc } from "../../finance.js";
import { localizedNumber, getLanguage, t } from "../../i18n.js";
import { jalaliParts, monthOf, monthBounds, faMonths, enMonths } from "../../calendar.js";
import { bilingual } from "../shared/text.js";
import { cashForAccount } from "./widgets.js";

export const chartTypes=["bar","line","area","horizontal","pie"];
export function chartLabel(type){return bilingual(({bar:"Columns",line:"Line",area:"Area",horizontal:"Bars",pie:"Pie"})[type],({bar:"ستونی",line:"خطی",area:"ناحیه‌ای",horizontal:"افقی",pie:"دایره‌ای"})[type]);}
export function hasChart(key){return /^dastpor\.(year-income|year-expenses|year-balance|category-expenses|monthly-income|monthly-expenses|cash-flow|accounts)$/.test(key);}
export function chartThumb(type){
 if(type==="pie")return '<svg viewBox="0 0 96 64" aria-hidden="true"><path d="M47 6a26 26 0 1 0 26 26H47Z" fill="currentColor" opacity=".45"/><path d="M53 3v23h23A26 26 0 0 0 53 3Z" fill="currentColor"/></svg>';
 const line='<path d="M10 48 32 20 52 34 82 10" fill="none" stroke="currentColor" stroke-width="4"/>';
 return `<svg viewBox="0 0 96 64" aria-hidden="true" fill="currentColor">${type==="bar"?'<rect x="10" y="35" width="13" height="22" rx="3"/><rect x="31" y="20" width="13" height="37" rx="3"/><rect x="52" y="29" width="13" height="28" rx="3"/><rect x="73" y="8" width="13" height="49" rx="3"/>':type==="horizontal"?'<rect x="10" y="8" width="65" height="10" rx="3"/><rect x="10" y="27" width="40" height="10" rx="3"/><rect x="10" y="46" width="76" height="10" rx="3"/>':(type==="area"?'<path d="M10 48 32 20 52 34 82 10V57H10Z" opacity=".2"/>':"")+line}</svg>`;
}
export function financeSeries(key,c){
 const records=c.records.filter(r=>!r.deleted),tx=records.filter(r=>r.kind==="transaction"),year=jalaliParts(c.today).year;
 if(key==="accounts"){const a=records.filter(r=>r.kind==="account");return {labels:a.map(r=>r.data.name),values:a.map(r=>cashForAccount(r,tx))};}
 if(key==="category-expenses"){
  const map=new Map();for(const r of tx)if(r.data.type==="expense" && monthOf(r.data.date)===monthOf(c.today)){const label=t(r.data.category);map.set(label,(map.get(label)||0n)+BigInt(r.data.amount));}
  const entries=[...map].sort((a,b)=>a[1]>b[1]?-1:a[1]<b[1]?1:0);return {labels:entries.map(x=>x[0]),values:entries.map(x=>x[1])};
 }
 if(key.startsWith("year-") || key==="cash-flow"){
  const values=Array(12).fill(0n);
  for(const r of tx){const p=jalaliParts(r.data.date);if(p.year!==year || !["income","expense"].includes(r.data.type))continue;
   if(key==="year-income" && r.data.type!=="income" || key==="year-expenses" && r.data.type!=="expense")continue;
   values[p.month-1]+=BigInt(r.data.amount)*(["year-balance","cash-flow"].includes(key)&&r.data.type==="expense"?-1n:1n);
  }
  return {labels:getLanguage()==="fa"?faMonths:enMonths,values,year};
 }
 const {start,end}=monthBounds(monthOf(c.today)),values=Array(Math.round((Date.parse(end)-Date.parse(start))/86400000)).fill(0n);
 for(const r of tx)if(r.data.type===(key==="monthly-income"?"income":"expense") && r.data.date>=start && r.data.date<end)values[jalaliParts(r.data.date).day-1]+=BigInt(r.data.amount);
 return {labels:values.map((_,i)=>localizedNumber(i+1)),values};
}
export function financeChart(key,c){
 if(!c.amountsVisible && !c.widgetPreview)return `<p>${bilingual("Amounts hidden","مبالغ پنهان است")}</p>`;
 const series=financeSeries(key,c.widgetPreview && !c.amountsVisible ? {...c,records:[]} : c),sample=c.widgetPreview && !series.values.some(v=>v!==0n);
 let {labels,values}=series;
 if(sample){labels=labels.length?labels:key==="category-expenses"?[bilingual("Food","خوراک"),bilingual("Transport","رفت‌وآمد"),bilingual("Home","خانه")]:[bilingual("Account 1","حساب ۱"),bilingual("Account 2","حساب ۲"),bilingual("Account 3","حساب ۳")];values=labels.map((_,i)=>BigInt([24,38,31,56,47,63,59,76,68,82,73,95][i%12])*1000000n);}
 if(!values.length)return `<p>${bilingual("No records yet","هنوز داده‌ای ثبت نشده است.")}</p>`;
 const type=chartTypes.includes(c.widgetConfiguration?.chartType)?c.widgetConfiguration.chartType:"bar",abs=v=>v<0n?-v:v,max=values.reduce((m,v)=>abs(v)>m?abs(v):m,1n),scale=v=>Number(v*10000n/max)/10000;
 const neg=values.some(v=>v<0n),base=neg?110:196,amp=neg?82:166,points=values.map((v,i)=>[28+(i+.5)*584/values.length,base-scale(v)*amp]);
 const title=i=>esc(labels[i]+" · "+localizedNumber(values[i])+" "+t("toman"));
 let shapes;
 if(type==="pie"){
  const colors=["#6574f7","#24b8a6","#efad45","#b77bea","#e77f99","#56a5da","#88b96a","#d28e62","#8791bc","#ce86c5","#739b9d","#aeac61"];
  if(neg){
   shapes='<text x="320" y="115" text-anchor="middle" font-size="15" fill="var(--platform-muted)">'+esc(bilingual("Pie charts require non-negative values; choose another chart.","برای مقادیر منفی، نمودار دیگری انتخاب کن."))+'</text>';
  }else{
   let slices=values.map((v,i)=>({value:v,label:labels[i]})).filter(x=>x.value>0n);
   if(slices.length>12)slices=[...slices.slice(0,11),{label:bilingual("Other","سایر"),value:slices.slice(11).reduce((sum,x)=>sum+x.value,0n)}];
   const total=slices.reduce((sum,x)=>sum+x.value,0n);
   let cumulative=0n;
   shapes=total===0n?'<circle cx="170" cy="112" r="87" fill="none" stroke="currentColor" stroke-width="2" opacity=".2"/>':slices.map((slice,i)=>{
    const start=Number(cumulative*1000000000n/total)/1e9*Math.PI*2-Math.PI/2;
    cumulative+=slice.value;
    const end=i===slices.length-1?Math.PI*1.5:Number(cumulative*1000000000n/total)/1e9*Math.PI*2-Math.PI/2;
    const percent=Number(slice.value*10000n/total)/100,color=colors[i];
    const label=esc(slice.label+" · "+localizedNumber(slice.value)+" "+t("toman")+" · "+localizedNumber(percent,1)+"%");
    const shape=slices.length===1?'<circle cx="170" cy="112" r="87" fill="'+color+'"><title>'+label+'</title></circle>':
     '<path d="M170 112 L'+(170+87*Math.cos(start))+' '+(112+87*Math.sin(start))+' A87 87 0 '+(end-start>Math.PI?1:0)+' 1 '+(170+87*Math.cos(end))+' '+(112+87*Math.sin(end))+' Z" fill="'+color+'" stroke="var(--platform-surface)" stroke-width="1"><title>'+label+'</title></path>';
    return shape+'<g><rect x="305" y="'+(12+i*18)+'" width="10" height="10" rx="3" fill="'+color+'"/><text x="325" y="'+(21+i*18)+'" font-size="11" fill="var(--platform-ink)">'+esc(slice.label.slice(0,24))+' · '+localizedNumber(percent,1)+'%</text></g>';
   }).join("");
  }
 }else if(type==="horizontal"){
  const step=190/values.length,zero=neg?316:165,width=neg?252:430;
  shapes=values.map((v,i)=>{const n=scale(v)*width;return `<g><title>${title(i)}</title><text x="8" y="${18+i*step+step*.5}" font-size="10" fill="currentColor">${esc(labels[i].slice(0,24))}</text><rect x="${Math.min(zero,zero+n)}" y="${14+i*step}" width="${Math.abs(n)}" height="${Math.max(2,step-5)}" rx="3" fill="${v<0n?"var(--glass-danger,#e96a80)":"currentColor"}"/></g>`;}).join("");
 }else if(type==="bar"){
  const w=Math.min(32,440/values.length);shapes=values.map((v,i)=>`<g><title>${title(i)}</title><rect x="${points[i][0]-w/2}" y="${Math.min(base,points[i][1])}" width="${w}" height="${Math.abs(base-points[i][1])}" rx="3" fill="${v<0n?"var(--glass-danger,#e96a80)":"currentColor"}"/></g>`).join("");
 }else{
  const path=points.map(([x,y],i)=>(i?"L":"M")+x+" "+y).join(" ");
  shapes=(type==="area"?`<path d="M${points[0][0]} ${base} ${path.replace(/^M/,"L")} L${points.at(-1)[0]} ${base}Z" opacity=".18"/>`:"")+`<path d="${path}" fill="none" stroke="currentColor" stroke-width="3" stroke-linejoin="round"/>`+points.map(([x,y],i)=>`<circle cx="${x}" cy="${y}" r="3"><title>${title(i)}</title></circle>`).join("");
 }
 const ticks=["horizontal","pie"].includes(type)?"":points.map(([x],i)=>i%Math.max(1,Math.ceil(labels.length/12))===0?`<text x="${x}" y="226" font-size="9" text-anchor="middle" fill="var(--platform-muted)">${esc(labels[i].slice(0,4))}</text>`:"").join("");
 return `<div class="finance-chart" data-chart-type="${type}">${sample?`<small class="finance-chart-sample">${bilingual("Sample data · preview only","دادهٔ نمونه · فقط پیش‌نمایش")}</small>`:""}<div class="finance-chart-total">${localizedNumber(values.reduce((s,v)=>s+v,0n))} <small>${t("toman")}${series.year?" · "+localizedNumber(series.year):""}</small></div><svg viewBox="0 0 640 240" role="img" aria-label="${esc(chartLabel(type))}" preserveAspectRatio="xMidYMid meet">${type==="pie"?"":`<line x1="20" y1="${base}" x2="620" y2="${base}" stroke="currentColor" opacity=".15"/>`}${shapes}${ticks}</svg><table class="sr-only"><caption>${esc(chartLabel(type))}</caption><tbody>${labels.map((label,i)=>`<tr><th>${esc(label)}</th><td>${localizedNumber(values[i])}</td></tr>`).join("")}</tbody></table>${!sample && values.every(v=>v===0n)?`<small>${bilingual("No activity recorded","برای این بازه فعالیتی ثبت نشده است.")}</small>`:""}</div>`;
}
