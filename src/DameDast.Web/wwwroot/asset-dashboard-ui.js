import {savedPortfolioHistory,currentPortfolioPoint} from './portfolio-history-store.js';
import {assetCategory} from './asset-categories.js';
import {contextHelp} from './context-help.js';
import {lockedAssetOverdue} from "./locked-assets.js";
import {tehranParts} from "./organizer.js";
import {assetImportPicker} from './asset-import-ui.js';
import {assetEntries,assetWholeToman} from './assets.js';
import {separateAssetEntries} from './asset-types.js';
import {receivableEntries} from './finance-collections.js';
import {assetDashboardTotals,accountCashCents,portfolioAllocation,portfolioValueHistory} from './asset-dashboard.js';
import {t,getLanguage,localizedNumber} from './i18n.js';
import {escapeHtml as esc,money} from './finance.js';
import {groupedNumeric} from './number-inputs.js';
import {solarText} from './calendar.js';
const colors=['#0096ff','#22b573','#9b6ae8','#eab308','#50cddd','#efaa43'];
const segmentColors={dollar:'#eab308',gold:'#efaa43',stocks:'#0096ff',crypto:'#9b6ae8',cash:'#22b573','Available assets':'#22b573','Locked assets':'#9b6ae8','Money lent':'#eab308'};
const amount=(value,c={})=>{
 if(c.amountsVisible===false)return `<span class="asset-hidden-amount" aria-label="${t('Amount hidden')}">****</span>`;
 if(value==null)return '—';
 const formatted=groupedNumeric(assetWholeToman(value),getLanguage());
 return `<bdi dir="ltr" style="--asset-amount-length:${formatted.length}">${formatted}</bdi>`;
};
const quantity=value=>value==null?'—':`<bdi dir="ltr">${esc(groupedNumeric(value,getLanguage()))}</bdi>`;
const currency=(value,c)=>`${amount(value,c)} <small>${t('toman')}</small>`;
const name=(c,text)=>esc(c.space==='demo'?t(text):text);
const badge=kind=>`<span class="asset-kind-badge">${t({assetPosition:'Asset',locked:'Locked asset',receivable:'Money lent'}[kind])}</span>`;
const percentBadge=(value,tone='')=>`<bdi class="asset-percent-badge ${tone}" dir="ltr">${localizedNumber(value,2)}٪</bdi>`;
function metric(c,label,value,icon,{eye=false,tone='',percentage=''}={}) {
 const visible=c.amountsVisible!==false;
 const control=eye?`<button type="button" class="icon-button amounts-toggle" data-action="dashboard-privacy" aria-label="${t(visible?'Hide amounts':'Show amounts')}" aria-pressed="${visible}" title="${t(visible?'Hide amounts':'Show amounts')}">${icon(visible?'eye':'eyeOff')}</button>`:icon('wallet');
 return `<article class="asset-metric"><div><span>${t(label)}</span>${control}</div><strong class="${tone}">${amount(value,c)}</strong>${percentage?`<small>${percentage}</small>`:''}</article>`;
}
function donut(c,title,segments,pending=[]){
 const emptyText=t(pending.length?'Choose asset categories to see the portfolio allocation.':'No valued assets yet.');
 const total=segments.reduce((s,d)=>s+d.value,0n);let offset=0;
 const slices=segments.map((d,i)=>{const percent=total?Number(d.value)*100/Number(total):0,start=offset;offset+=percent;return {...d,percent,color:segmentColors[d.key||d.label]||colors[i%colors.length],start};});
 const description=slices.map(s=>`${c.space==='demo'||s.key?t(s.label):s.label}: ${c.amountsVisible===false?localizedNumber(s.percent,2)+'٪':groupedNumeric(assetWholeToman(s.value),getLanguage())+' '+t('toman')}`).join(' · ');
 return `<section class="asset-dash-panel asset-donut-panel"><div class="asset-panel-heading"><h2>${t(title)}</h2>${title==='Portfolio allocation'?contextHelp(t('Cash includes the current balance of all your accounts. Captured cash rows are replaced by this account total.')):''}</div>${pending.length?`<div class="asset-category-pending"><span>${localizedNumber(pending.length)} ${t('Assets awaiting a category')}</span>${contextHelp(t('Uncategorized assets remain in your totals and Holdings. Choose their category to include them in this chart; percentages currently cover categorized assets only.'))}<button type="button" class="text-button" data-action="${pending[0].lockedRecord?'edit':'asset-edit'}" data-key="${esc(pending[0].key)}" ${pending[0].lockedRecord?`data-id="${esc(pending[0].lockedRecord.id)}"`:''}>${t('Choose asset category')}</button></div>`:''}<div class="asset-donut-layout"><div class="asset-donut"><svg viewBox="0 0 180 180" role="img" aria-label="${t(title)}"><title>${esc(description||emptyText)}</title><circle cx="90" cy="90" r="72" fill="none" stroke="${slices.length?'var(--surface)':'var(--surface-soft)'}" stroke-width="20"/>${slices.map(s=>{const gap=slices.length>1?Math.min(.8,s.percent/3):0;return `<circle cx="90" cy="90" r="72" pathLength="100" fill="none" stroke="${s.color}" stroke-width="20" stroke-linecap="butt" stroke-dasharray="${s.percent-gap} ${100-s.percent+gap}" stroke-dashoffset="${-s.start-gap/2}" transform="rotate(-90 90 90)"/>`;}).join('')}</svg></div><div class="asset-donut-legend">${slices.map(s=>`<div class="asset-allocation-item"><span><i style="--slice:${s.color}"></i><span dir="auto" title="${esc(s.key?t(s.label):s.label)}">${s.key||title==='Asset status'?esc(t(s.label)):name(c,s.label)}</span></span>${percentBadge(s.percent)}<small>${currency(s.value,c)}</small></div>`).join('')||`<p class="small-note">${emptyText}</p>`}</div></div></section>`;
}
function trend(c,positions){
 const total=positions.some(a=>a.valueCents!==null)?positions.reduce((sum,a)=>sum+(a.valueCents??0n),0n):null;
 const periods=`<div class="asset-periods">${[[1,'Daily'],[7,'Weekly'],[30,'Monthly']].map(([days,label])=>`<button type="button" data-action="asset-period" data-days="${days}" class="${(c.assetPeriod||30)===days?'active':''}" aria-pressed="${(c.assetPeriod||30)===days}">${t(label)}</button>`).join('')}</div>`;
 const period=c.assetPeriod||30,stored=savedPortfolioHistory(c.records,period,c.now),today=tehranParts(c.now).date;
 const live=currentPortfolioPoint(positions,c.now);
 const points=period===1?portfolioValueHistory(positions,c.assetCurves||{},1,c.now):[...stored.filter(p=>p.date!==today||!live),...(live?[live]:[])];
 let chart=`<div class="asset-trend-empty">${t(c.assetHistoryLoading?'Loading':positions.length?'Record values for every asset at two or more times to see the portfolio trend.':'Add assets to see the portfolio trend.')}</div>`;
 if(points.length>=2){
  const W=typeof innerWidth==='number'&&innerWidth<700?420:760,H=210,left=75,right=16,top=16,bottom=30,values=points.map(p=>p.value),min=Math.max(0,Math.min(...values)*.9),max=Math.max(...values)*1.05||1,range=max-min||1,start=points[0].timestamp,span=points.at(-1).timestamp-start||1;
  const xy=points.map(p=>[left+(p.timestamp-start)/span*(W-left-right),top+(max-p.value)/range*(H-top-bottom)]),line=xy.map(p=>p.join(',')).join(' '),area=`${left},${H-bottom} ${line} ${W-right},${H-bottom}`;
  chart=`<div class="asset-value-chart" dir="ltr"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${t('Portfolio value trend')}"><title>${esc(points.map(p=>`${solarText(p.date)}: ${c.amountsVisible===false?t('Amount hidden'):money(p.value)+' '+t('toman')}`).join(' · '))}</title>${[0,.5,1].map(step=>{const y=top+step*(H-top-bottom);return `<line x1="${left}" x2="${W-right}" y1="${y}" y2="${y}" stroke="var(--border)" stroke-dasharray="3 6"/><text x="${left-10}" y="${y+4}" text-anchor="end">${c.amountsVisible===false?'****':esc(money(max-step*range))}</text>`;}).join('')}<polygon points="${area}" fill="#8b70f414"/><polyline points="${line}" fill="none" stroke="#8b70f4" stroke-width="3" vector-effect="non-scaling-stroke"/>${xy.map(([x,y],i)=>`<circle cx="${x}" cy="${y}" r="4" fill="#8b70f4" stroke="var(--surface)" stroke-width="2"><title>${solarText(points[i].date)} · ${c.amountsVisible===false?t('Amount hidden'):money(points[i].value)+' '+t('toman')}</title></circle>`).join('')}<text x="${left}" y="${H-5}" text-anchor="start">${solarText(points[0].date)}</text><text x="${W-right}" y="${H-5}" text-anchor="end">${solarText(points.at(-1).date)}</text></svg></div>`;
 }
 return `<section class="asset-dash-panel asset-trend-panel" id="asset-performance"><div class="asset-panel-heading"><div class="asset-trend-heading"><h2>${t('Portfolio value trend')}</h2>${contextHelp(t('Each day shows the combined value of all portfolio assets, including variable-value locked holdings. The latest known valuation is carried forward until a new one is recorded.'))}</div>${periods}</div><div class="asset-trend-controls"><span>${t('Portfolio value')}</span><strong>${currency(total,c)}</strong></div>${chart}</section>`;
}
function holdingsTable(c,positions,tracked,icon){
 const tab=['assetPosition','receivable','locked'].includes(c.assetHoldingsTab)?c.assetHoldingsTab:'assetPosition';
 const shown=positions.filter(a=>(a.lockedRecord?'locked':'assetPosition')===tab);
 const headers=['Asset','Quantity','Total value (toman)','Profit / loss','Actions'];
 const sortValues=shown.map(a=>({valueCents:a.valueCents,profitCents:a.profitCents}));
 const header=(label)=>{
  const field={'Total value (toman)':'valueCents','Profit / loss':'profitCents'}[label];
  if(!field)return `<th scope="col">${t(label)}</th>`;
  const current=c.assetSort?.field===field?c.assetSort.direction:null;
  return `<th scope="col" aria-sort="${current==='asc'?'ascending':current==='desc'?'descending':'none'}"><span class="asset-sort-heading">${t(label)}<span class="asset-sort-controls">${['asc','desc'].map(direction=>`<button type="button" data-action="asset-sort" data-field="${field}" data-direction="${direction}" aria-pressed="${current===direction}" aria-label="${esc(t(label)+' · '+t(direction==='asc'?'Ascending':'Descending'))}" title="${esc(t(direction==='asc'?'Ascending':'Descending'))}"><svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="${direction==='asc'?'m4 10 4-4 4 4':'m4 6 4 4 4-4'}"/></svg></button>`).join('')}</span></span></th>`;
 };

 const rows=shown.map(a=>`<tr class="${a.lockedRecord&&lockedAssetOverdue(a.lockedRecord.data,tehranParts(c.now).date)?'locked-overdue':''}" data-finance-type="${a.lockedRecord?'locked':'assetPosition'}" data-asset-key="${esc(a.key)}"><td><div class="asset-row-name"><span class="asset-row-symbol" title="${esc(a.name)}"><strong dir="auto">${name(c,a.name)}</strong></span><div>${a.symbol&&a.symbol!==a.name?`<bdi class="asset-row-ticker" dir="auto">${esc(a.symbol)}</bdi>`:''}${a.lockedRecord?badge('locked'):''}${a.lockedRecord&&lockedAssetOverdue(a.lockedRecord.data,tehranParts(c.now).date)?`<span class="locked-overdue-label">${t('Release overdue')}</span>`:''}<small>${t(a.valueSource||a.source?.source||'Personal asset')}</small></div></div></td><td data-caption="${t('Quantity')}">${quantity(a.quantity)}</td><td data-caption="${t('Total value (toman)')}" class="asset-row-total">${amount(a.valueCents,c)}</td><td data-caption="${t('Profit / loss')}" class="${a.profitCents<0n?'negative':a.profitCents>0n?'positive':''}">${amount(a.profitCents,c)}${a.profitPercent!=null?`<small>${percentBadge(a.profitPercent)}</small>`:''}</td><td><div class="asset-row-actions"><button type="button" class="icon-button" data-action="${a.lockedRecord?'edit':'asset-edit'}" data-key="${esc(a.key)}" ${a.lockedRecord?`data-id="${esc(a.lockedRecord.id)}"`:''} aria-label="${t('Edit')}">${icon('edit')}</button>${a.record?`<button type="button" class="icon-button" data-action="delete" data-id="${a.record.id}" aria-label="${t('Delete')}">${icon('trash')}</button>`:''}</div></td></tr>`);
 const cash=accountCashCents(c.records);
 if(tab==='assetPosition'){sortValues.push({valueCents:cash,profitCents:null});
 rows.push(`<tr class="asset-cash-row" data-finance-type="cash"><td><div class="asset-row-name"><span class="asset-row-symbol"><strong>${t('Cash assets')}</strong></span><div><small>${t('All accounts')}</small></div></div></td><td>—</td><td class="asset-row-total">${amount(cash,c)}</td><td>—</td><td><div class="asset-row-actions"><a class="icon-button" href="#accounts" aria-label="${t('Accounts')}" title="${t('Accounts')}">${icon('accounts')}</a></div></td></tr>`);
 }
 const extraTracked=tracked.filter(r=>r.kind===tab&&!positions.some(a=>a.lockedRecord&&a.lockedRecord.id===r.id));
 sortValues.push(...extraTracked.map(r=>({valueCents:BigInt(r.amount)*100n,profitCents:null})));
 for(const r of extraTracked)rows.push(`<tr class="${r.kind==='locked'&&lockedAssetOverdue(r.data,tehranParts(c.now).date)?'locked-overdue':''}" data-finance-type="${r.kind}" data-finance-record="${r.id}"><td><div class="asset-row-name"><span class="asset-row-symbol" title="${esc(r.data.person||r.data.name)}"><strong dir="auto">${name(c,r.data.person||r.data.name)}</strong></span><div>${badge(r.kind)}${r.kind==='locked'&&lockedAssetOverdue(r.data,tehranParts(c.now).date)?`<span class="locked-overdue-label">${t('Release overdue')}</span>`:''}<small>${r.date?solarText(r.date):t(r.kind==='locked'?'No release date':'No due date')}</small></div></div></td><td data-caption="${t('Quantity')}">—</td><td data-caption="${t('Total value (toman)')}" class="asset-row-total">${amount(BigInt(r.amount)*100n,c)}</td><td>—</td><td><div class="asset-row-actions"><button type="button" class="icon-button" data-action="edit" data-id="${r.id}" aria-label="${t('Edit')}">${icon('edit')}</button><button type="button" class="icon-button" data-action="delete" data-id="${r.id}" aria-label="${t('Delete')}">${icon('trash')}</button></div></td></tr>`);
 const sortedRows=rows.map((html,index)=>({html,index,...sortValues[index]}));
 if(c.assetSort && ['valueCents','profitCents'].includes(c.assetSort.field))sortedRows.sort((a,b)=>{
  const left=a[c.assetSort.field],right=b[c.assetSort.field];
  if(left==null)return right==null?a.index-b.index:1;
  if(right==null)return -1;
  return (left<right?-1:left>right?1:0)*(c.assetSort.direction==='asc'?1:-1)||a.index-b.index;
 });
 return `<section class="asset-dash-panel asset-holdings-panel"><div class="asset-panel-heading"><div class="asset-holdings-title"><h2>${t('Holdings')}</h2>${contextHelp(t('Creating an asset does not change account balances; releasing it transfers the amount to your account.'),{label:t('About')+' '+t('Holdings')})}</div><nav class="asset-holdings-tabs" aria-label="${t('Holdings')}">${[['assetPosition','Assets'],['receivable','Money lent'],['locked','Locked assets']].map(([value,label])=>`<button type="button" data-action="asset-holdings-tab" data-tab="${value}" aria-pressed="${tab===value}">${t(label)}</button>`).join('')}</nav></div><div class="asset-table-scroll" role="region" tabindex="0" aria-label="${t('Holdings')}"><table class="asset-holdings-table"><thead><tr>${headers.map(header).join('')}</tr></thead><tbody>${sortedRows.map(row=>row.html).join('')||`<tr><td colspan="5" class="asset-table-empty">${t('Add an asset or receive your holdings from the extension.')}</td></tr>`}</tbody></table></div></section>`;
}
export function assetDashboardPage(c,{pageHeading,icon}) {
 const positions=separateAssetEntries(assetEntries(c.records,c.assetSnapshots ?? c.connectedSnapshots,c.marketData,c.now),c.records);
 const tracked=receivableEntries(c.records),stats=assetDashboardTotals(positions,tracked),imports=assetImportPicker(c.assetImportDraft);
 const hasProfit=stats.known>0,profit=hasProfit?stats.profit:null,tone=profit>0n?'positive':profit<0n?'negative':'';
 const profitPercentage=hasProfit&&stats.cost>0n?percentBadge(Number(stats.profit)*100/Number(stats.cost),tone):'';
 return `<div class="assets-dashboard">${pageHeading(c,'Assets','assetPosition')}${imports?`<div class="asset-dash-toolbar"><div class="asset-toolbar-actions">${imports}</div></div>`:''}<div class="asset-metrics">${metric(c,'My total asset value',stats.total,icon,{eye:true})}${metric(c,'Portfolio value',stats.holdings,icon)}${metric(c,'Overall profit / loss',profit,icon,{tone,percentage:profitPercentage})}${metric(c,'Locked assets and receivables',stats.locked+stats.receivables,icon)}</div><div class="asset-dash-layout">${trend(c,positions)}<div class="asset-allocation-slot">${donut(c,'Portfolio allocation',portfolioAllocation(positions,accountCashCents(c.records)),positions.filter(a=>a.valueCents>0n&&!assetCategory(a)))}</div><div class="asset-side-stack"><div class="asset-status-slot">${donut(c,'Asset status',[{label:'Available assets',value:stats.available},{label:'Locked assets',value:stats.locked},{label:'Money lent',value:stats.receivables}].filter(d=>d.value>0n))}</div></div>${holdingsTable(c,positions,tracked,icon)}</div><input type="file" id="connected-file" accept="application/json,.json" hidden></div>`;
}
