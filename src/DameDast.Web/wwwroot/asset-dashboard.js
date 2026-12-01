import {balance} from './finance.js';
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
  const locked=tracked.filter(r=>r.kind==='locked'&&!positions.some(a=>a.lockedRecord&&a.lockedRecord.id===r.id)).reduce((sum,r)=>sum+BigInt(r.amount)*100n,0n)+capturedLocked;
  const receivables=tracked.filter(r=>r.kind==='receivable').reduce((sum,r)=>sum+BigInt(r.amount)*100n,0n);
  return {total:holdings+locked-capturedLocked+receivables,holdings,available:holdings-capturedLocked,locked,receivables,profit,cost,known:known.length,valued:valued.length,count:positions.length};
}
const allocationGroups = [
  ['dollar', 'Dollar assets'], ['gold', 'Gold assets'], ['stocks', 'Stock market'],
  ['crypto', 'Cryptocurrencies'], ['cash', 'Cash assets'], ['other', 'Other assets'],
];
const normalizedAssetText = value => String(value || '').normalize('NFKC').replace(/ي/g,'ی').replace(/ك/g,'ک').replace(/[\u200c\u200f]/g,' ').trim().toUpperCase();
function allocationGroup(asset) {
  const source=asset.source, imported=asset.position?.imported;
  const symbol=normalizedAssetText(asset.symbol || source?.symbol || imported?.symbol);
  const instrument=instruments.find(i=>i.symbol===symbol);
  const names=[asset.name,source?.name,symbol,instrument?.name,instrument?.nameFa].map(normalizedAssetText).join(' ');
  const type=source?.assetType || imported?.assetType;
  if(symbol==='USD')return 'dollar';
  if(instrument?.category==='crypto' || type==='crypto')return 'crypto';
  if(/(?:^|[^A-Z])USD(?:$|[^A-Z])|DOLLAR|دلار/.test(names))return 'dollar';
  if(['GOLD','GOLD24','GOLD_MITHQAL','METHGHAL','MESGHAL','AYAR','TALA'].includes(symbol) || /(?:^|[\s_-])(?:GOLD|طلا|مثقال|عیار)(?:$|[\s_-])/.test(names))return 'gold';
  if(type==='cash' || ['IRT','IRR','CASH','TOMAN','RIAL'].includes(symbol) || /(?:^|[\s_-])(?:CASH|نقد|نقدی|تومان|ریال)(?:$|[\s_-])/.test(names))return 'cash';
  if(['stocks','funds'].includes(instrument?.category) || type==='equity')return 'stocks';
  return 'other';
}
export function accountCashCents(records) {
  const active=records.filter(record=>!record.deleted);
  const transactions=active.filter(record=>record.kind==='transaction');
  const total=active.filter(record=>record.kind==='account').reduce((sum,account)=>sum+BigInt(balance(account,transactions))*100n,0n);
  return total>0n?total:0n;
}
export function portfolioAllocation(positions, cashCents) {
  const totals=new Map();
  for(const asset of positions)if(asset.valueCents>0n){
    const group=allocationGroup(asset);
    if(group==='cash' && cashCents!==undefined)continue;
    totals.set(group,(totals.get(group)||0n)+asset.valueCents);
  }
  if(cashCents>0n)totals.set('cash',cashCents);
  return allocationGroups.filter(([key])=>totals.has(key)).map(([key,label])=>({key,label,value:totals.get(key)}));
}
function assetValueObservations(asset,quotes=[],fx=[],days=30,now=new Date(),includeEarlier=false) {
  const end=new Date(now).getTime(),since=includeEarlier?-Infinity:end-days*86400000,points=new Map();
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
    if(value!==null)points.set(quote.timestamp,{date,timestamp:quote.timestamp,valueCents:value});
  }
  for(const valuation of asset.position.valuations){const stamp=Date.parse(valuation.date+'T12:00:00+03:30');if(stamp>=since&&stamp<=end)points.set(stamp/1000,{date:valuation.date,timestamp:stamp/1000,valueCents:decimalUnits(valuation.valueToman,2)});}
  if(asset.asOf&&asset.valueCents!==null){const stamp=Date.parse(asset.asOf);if(stamp>=since&&stamp<=end)points.set(stamp/1000,{date:tehranParts(asset.asOf).date,timestamp:stamp/1000,valueCents:asset.valueCents});}
  return [...new Map([...points.values()].sort((a,b)=>a.timestamp-b.timestamp).map(p=>[days===1?p.timestamp:p.date,p])).values()];
}
export function assetValueHistory(asset,quotes=[],fx=[],days=30,now=new Date()) {
  return assetValueObservations(asset,quotes,fx,days,now).map(({valueCents,...point})=>({...point,value:Number(valueCents)/100}));
}
export function portfolioValueHistory(positions,curves={},days=30,now=new Date()) {
  if(!positions.length)return [];
  const end=new Date(now).getTime()/1000,since=end-days*86400;
  const histories=positions.map(asset=>assetValueObservations(asset,curves[asset.symbol]||[],curves.USD||[],days,now,true));
  const inception=positions.map(asset=>asset.position.lots.length?asset.position.lots.map(lot=>lot.boughtOn).sort()[0]:null);
  const events=histories.flatMap((history,index)=>history.map(point=>({...point,index}))).sort((a,b)=>a.timestamp-b.timestamp);
  if(!events.length)return [];
  // Longer periods are end-of-day portfolio values, rather than individual holding updates.
  const checkpoints=days===1?[...new Set(events.filter(p=>p.timestamp>=since).map(p=>p.timestamp))]:[];
  if(days!==1){
    const first=tehranParts(since*1000).date,last=tehranParts(now).date;
    for(let day=first;day<=last;day=new Date(Date.parse(day+'T12:00:00Z')+86400000).toISOString().slice(0,10))
      checkpoints.push(Math.min(end,Date.parse(day+'T23:59:59+03:30')/1000));
  }
  const latest=new Array(positions.length),points=[];let offset=0;
  for(const timestamp of checkpoints){
    while(offset<events.length&&events[offset].timestamp<=timestamp){const point=events[offset++];latest[point.index]=point;}
    const date=tehranParts(timestamp*1000).date;
    const active=positions.map((asset,index)=>({asset,index})).filter(({index})=>!inception[index]||inception[index]<=date);
    // Unknown prices stay unknown. A previous value cannot cover a later purchase.
    if(!active.length||active.some(({asset,index})=>!latest[index]||asset.position.lots.some(lot=>lot.boughtOn>latest[index].date&&lot.boughtOn<=date)))continue;
    const valueCents=active.reduce((sum,{index})=>sum+latest[index].valueCents,0n);
    points.push({date,timestamp,valueCents,value:Number(valueCents)/100});
  }
  return points;
}
export function portfolioHistorySymbols(positions) {
  const symbols=[...new Set(positions.filter(a=>a.position.lots.length&&instruments.some(i=>i.symbol===a.symbol)).map(a=>a.symbol))];
  if(symbols.some(symbol=>instruments.find(i=>i.symbol===symbol).unit.startsWith('USD'))&&!symbols.includes('USD'))symbols.push('USD');
  return symbols;
}
export function recoveryProgress(records) {
  const claims=records.filter(r=>!r.deleted&&r.kind==='receivable'),blocked=records.filter(r=>!r.deleted&&r.kind==='locked');
  const totalClaims=claims.reduce((s,r)=>s+r.data.amount,0),returned=claims.reduce((s,r)=>s+r.data.returned,0),totalBlocked=blocked.reduce((s,r)=>s+r.data.amount,0),released=blocked.filter(r=>r.data.released).reduce((s,r)=>s+r.data.amount,0);
  return [{label:'Receivables collected',value:returned,total:totalClaims},{label:'Locked funds released',value:released,total:totalBlocked}];
}
