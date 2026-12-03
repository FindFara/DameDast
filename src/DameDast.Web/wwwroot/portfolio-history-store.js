import {tehranParts} from './organizer.js';
import {validIso} from './calendar.js';
import {decimalUnits,decimalText} from './assets.js';
export const portfolioDayKind='portfolioDay';
export function validatePortfolioDay(data){
 if(!validIso(data.date)||typeof data.finalized!=='boolean'||typeof data.valueToman!=='string'||!/^\d{1,19}(\.\d{1,2})?$/.test(data.valueToman)||decimalUnits(data.valueToman,2)>100000000000000000000n)throw Error('Invalid portfolio day.');
}
export function portfolioDates(days,now=new Date()){
 const today=tehranParts(now).date,first=tehranParts(new Date(now).getTime()-days*86400000).date,result=[];
 for(let date=first;date<=today;date=new Date(Date.parse(date+'T12:00:00Z')+86400000).toISOString().slice(0,10))result.push(date);
 return result;
}
export function savedPortfolioHistory(records,days,now=new Date()){
 const dates=new Set(portfolioDates(days,now)),end=new Date(now).getTime()/1000;
 return records.filter(r=>!r.deleted&&r.kind===portfolioDayKind&&dates.has(r.data.date)).map(r=>({date:r.data.date,timestamp:Math.min(end,Date.parse(r.data.date+'T23:59:59+03:30')/1000),valueCents:decimalUnits(r.data.valueToman,2),value:Number(r.data.valueToman)})).sort((a,b)=>a.date.localeCompare(b.date));
}
export function missingPortfolioDates(records,positions,days,now=new Date()){
 const today=tehranParts(now).date,saved=new Set(records.filter(r=>!r.deleted&&r.kind===portfolioDayKind).map(r=>r.data.date));
 const inception=positions.flatMap(a=>a.position.lots.map(l=>l.boughtOn)).sort()[0];
 return portfolioDates(days,now).filter(date=>date<today&&(!inception||date>=inception)&&!saved.has(date));
}
export function currentPortfolioPoint(positions,now=new Date()){
 if(!positions.length||positions.some(a=>a.valueCents===null))return null;
 const valueCents=positions.reduce((sum,a)=>sum+a.valueCents,0n);
 return {date:tehranParts(now).date,timestamp:new Date(now).getTime()/1000,valueCents,value:Number(valueCents)/100};
}
async function dayId(date){
 const bytes=new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode('damedast:portfolio-day:'+date))).slice(0,16);
 bytes[6]=(bytes[6]&15)|80;bytes[8]=(bytes[8]&63)|128;
 const h=[...bytes].map(b=>b.toString(16).padStart(2,'0')).join('');return `${h.slice(0,8)}-${h.slice(8,12)}-${h.slice(12,16)}-${h.slice(16,20)}-${h.slice(20)}`;
}
export async function portfolioDayChanges(records,points,now=new Date()){
 const today=tehranParts(now).date,existing=new Map(records.filter(r=>!r.deleted&&r.kind===portfolioDayKind).map(r=>[r.data.date,r]));
 const incoming=new Map(points.filter(p=>p.date<=today).map(p=>[p.date,p]));
 // The last recorded value of yesterday becomes final without recalculating it.
 for(const [date,r] of existing)if(date<today&&!r.data.finalized)incoming.set(date,{date,valueCents:decimalUnits(r.data.valueToman,2)});
 const changes=[];
 for(const [date,p] of incoming){
  const previous=existing.get(date);if(previous?.data.finalized)continue;
  const data={date,valueToman:decimalText(p.valueCents,2),finalized:date<today};validatePortfolioDay(data);
  if(previous&&previous.data.valueToman===data.valueToman&&previous.data.finalized===data.finalized)continue;
  changes.push({operationId:crypto.randomUUID(),id:previous?.id||await dayId(date),kind:portfolioDayKind,expectedVersion:previous?.version||0,delete:false,data});
 }
 return changes;
}
