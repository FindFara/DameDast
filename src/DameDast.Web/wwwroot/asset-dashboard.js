import {instruments} from './market-catalog.js';
import {decimalUnits,decimalText,marketValueCents} from './assets.js';
import {tehranParts} from './organizer.js';
export function unitValueCents(asset) {
  if(asset.valueCents==null||asset.quantity==null)return null;
  try{const quantity=decimalUnits(asset.quantity);return quantity>0n?(asset.valueCents*10n**18n+quantity/2n)/quantity:null;}catch{return null;}
}
export function assetDashboardTotals(positions,tracked) {
  const valued=positions.filter(a=>a.valueCents!==null),known=positions.filter(a=>a.profitCents!==null);
  const holdings=valued.reduce((sum,a)=>sum+a.valueCents,0n),cost=known.reduce((sum,a)=>sum+a.costCents,0n),profit=known.reduce((sum,a)=>sum+a.profitCents,0n);
  const capturedLocked=valued.reduce((sum,a)=>{let locked=0n;try{locked=decimalUnits(a.source?.lockedValue??'0',2);}catch{}return sum+(locked>a.valueCents?a.valueCents:locked);},0n);
  const locked=tracked.filter(r=>r.kind==='locked').reduce((sum,r)=>sum+BigInt(r.amount)*100n,0n)+capturedLocked;
  const receivables=tracked.filter(r=>r.kind==='receivable').reduce((sum,r)=>sum+BigInt(r.amount)*100n,0n);
  return {total:holdings+locked-capturedLocked+receivables,holdings,available:holdings-capturedLocked,locked,receivables,profit,cost,known:known.length,valued:valued.length,count:positions.length};
}
export function portfolioAllocation(positions) {
  const groups=new Map();
  for(const a of positions)if(a.valueCents>0n){const key=a.symbol||a.name,old=groups.get(key);if(old)old.value+=a.valueCents;else groups.set(key,{label:a.name,value:a.valueCents});}
  const sorted=[...groups.values()].sort((a,b)=>a.value>b.value?-1:a.value<b.value?1:0);
  return sorted.length>6?[...sorted.slice(0,5),{label:'Other assets',value:sorted.slice(5).reduce((sum,a)=>sum+a.value,0n)}]:sorted;
}
export function assetValueHistory(asset,quotes=[],fx=[],days=30,now=new Date()) {
  const end=new Date(now).getTime(),since=end-days*86400000,points=new Map();
  const foreign=instruments.find(i=>i.symbol===asset.symbol)?.unit.startsWith('USD');
  const rates=[...fx].filter(p=>p.timestamp*1000<=end).sort((a,b)=>a.timestamp-b.timestamp);let rateIndex=-1;
  const observed=asset.source?.quantity,recorded=asset.position.lots.filter(l=>l.boughtOn<=tehranParts(now).date).reduce((s,l)=>s+decimalUnits(l.quantity),0n);
  const quantitiesMatch=observed==null||recorded===decimalUnits(observed);
  for(const quote of [...quotes].sort((a,b)=>a.timestamp-b.timestamp)){
    const stamp=quote.timestamp*1000;if(stamp<since||stamp>end||!quantitiesMatch)continue;
    const date=tehranParts(stamp).date,lots=asset.position.lots.filter(l=>l.boughtOn<=date);if(!lots.length)continue;
    while(rateIndex+1<rates.length&&rates[rateIndex+1].timestamp<=quote.timestamp)rateIndex++;
    const rate=rates[rateIndex];if(foreign&&(!rate||tehranParts(rate.timestamp*1000).date!==date))continue;
    const quantity=lots.reduce((s,l)=>s+decimalUnits(l.quantity),0n),value=marketValueCents(decimalText(quantity),quote.price,foreign?rate.price:null);
    if(value!==null)points.set(quote.timestamp,{date,timestamp:quote.timestamp,value:Number(value)/100});
  }
  for(const valuation of asset.position.valuations){const stamp=Date.parse(valuation.date+'T12:00:00+03:30');if(stamp>=since&&stamp<=end)points.set(stamp/1000,{date:valuation.date,timestamp:stamp/1000,value:Number(decimalUnits(valuation.valueToman,2))/100});}
  if(asset.asOf&&asset.valueCents!==null){const stamp=Date.parse(asset.asOf);if(stamp>=since&&stamp<=end)points.set(stamp/1000,{date:tehranParts(asset.asOf).date,timestamp:stamp/1000,value:Number(asset.valueCents)/100});}
  return [...new Map([...points.values()].sort((a,b)=>a.timestamp-b.timestamp).map(p=>[days===1?p.timestamp:p.date,p])).values()];
}
export function recoveryProgress(records) {
  const claims=records.filter(r=>!r.deleted&&r.kind==='receivable'),blocked=records.filter(r=>!r.deleted&&r.kind==='locked');
  const totalClaims=claims.reduce((s,r)=>s+r.data.amount,0),returned=claims.reduce((s,r)=>s+r.data.returned,0),totalBlocked=blocked.reduce((s,r)=>s+r.data.amount,0),released=blocked.filter(r=>r.data.released).reduce((s,r)=>s+r.data.amount,0);
  return [{label:'Receivables collected',value:returned,total:totalClaims},{label:'Locked funds released',value:released,total:totalBlocked}];
}
