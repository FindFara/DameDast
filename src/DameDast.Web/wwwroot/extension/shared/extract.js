import { digits, normalizeSnapshot, FORMAT } from './portfolio.js';
// Runs only after the extension action is invoked. Never reads inputs, storage, cookies or network traffic.
export function captureVisibleTables() {
  const roots='table,[role="grid"],[role="table"],.ag-root,.dx-datagrid';
  const headerSelector='thead th,[role="columnheader"],.ag-header-cell,.ag-header-cell-text,.dx-header-row td';
  const rowSelector='tbody tr,[role="row"],.ag-row';
  const cellSelector='td,[role="cell"],[role="gridcell"],.ag-cell';
  const visible=el=>!!el.getClientRects().length && getComputedStyle(el).visibility!=='hidden' && !el.closest('[aria-hidden="true"]');
  const clean=el=>String(el.innerText||'').replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g,' ').trim().slice(0,300);
  const outer=(root,selector)=>[...root.querySelectorAll(selector)].filter(el=>visible(el)&&!el.parentElement?.closest(selector));
  const columnKey=el=>el.getAttribute('col-id')||el.getAttribute('data-col-id')||(el.hasAttribute('aria-colindex')?'index:'+el.getAttribute('aria-colindex'):null);
  const tables=[];let remaining=250000;
  for(const root of document.querySelectorAll(roots)) {
    if(!visible(root)||root.parentElement?.closest(roots))continue;
    const definitions=[],seen=new Set();
    for(const el of outer(root,headerSelector)) {
      const key=columnKey(el),label=clean(el.querySelector('.ag-header-cell-text')||el).replace(/\s+/g,' ');
      if(key&&seen.has(key))continue;if(key)seen.add(key);
      definitions.push({key,label});
    }
    let candidates=outer(root,rowSelector).map(row=>({
      key:row.hasAttribute('row-id')?'id:'+row.getAttribute('row-id'):row.hasAttribute('data-row-id')?'id:'+row.getAttribute('data-row-id'):row.hasAttribute('row-index')?'row:'+row.getAttribute('row-index'):row.hasAttribute('aria-rowindex')?'row:'+row.getAttribute('aria-rowindex'):null,
      cells:outer(row,cellSelector).map(el=>({key:columnKey(el),text:clean(el)}))
    })).filter(row=>row.cells.length&&row.cells.some(cell=>cell.text));
    if(!definitions.length){const tr=root.querySelector('tr');if(tr){definitions.push(...[...tr.querySelectorAll('th,td')].filter(visible).map(el=>({key:null,label:clean(el)})));if(candidates.length&&JSON.stringify(candidates[0].cells.map(c=>c.text))===JSON.stringify(definitions.map(d=>d.label)))candidates.shift();}}
    // Pinned AG Grid columns are separate fragments of the same logical row.
    const keyed=definitions.length&&definitions.every(d=>d.key)&&candidates.every(r=>r.cells.every(c=>c.key));
    let rows;
    if(keyed){
      const merged=new Map();let index=0;
      for(const row of candidates){const key=row.key||'anonymous:'+index++;if(!merged.has(key))merged.set(key,new Map());const cells=merged.get(key);for(const cell of row.cells)if(!cells.has(cell.key)||!cells.get(cell.key))cells.set(cell.key,cell.text);}
      rows=[...merged.values()].map(cells=>definitions.map(d=>cells.get(d.key)||''));
    }else rows=candidates.map(row=>row.cells.map(cell=>cell.text));
    rows=rows.slice(0,500);const headers=definitions.map(d=>d.label);
    if(!headers.length||!rows.length||!/(تعداد|ارزش|مبلغ|موجودی|مانده|سررسید|quantity|balance|amount|value|due)/i.test(headers.join(' ')))continue;
    const encoded=JSON.stringify({headers,rows}).length;if(encoded>remaining)continue;remaining-=encoded;
    const width=Math.max(headers.length,...rows.map(r=>r.length));if(width>40)continue;
    while(headers.length<width)headers.push('Column '+(headers.length+1));
    tables.push({headers,rows});if(tables.length>=12)break;
  }
  return {host:location.hostname,capturedAt:new Date().toISOString(),tables};
}
export function parseDelimited(input,maxRows=500) {
  if(typeof input!=='string'||input.length>250000)throw Error('Table is too large.');
  const delimiter=input.includes('\t')?'\t':',',rows=[];let row=[],cell='',quoted=false;
  for(let i=0;i<input.length;i++) {const c=input[i];if(c==='"'){if(quoted&&input[i+1]==='"'){cell+='"';i++;}else quoted=!quoted;}
    else if(c===delimiter&&!quoted){row.push(cell.trim());cell='';}
    else if((c==='\n'||c==='\r')&&!quoted){if(c==='\r'&&input[i+1]==='\n')i++;row.push(cell.trim());if(row.some(Boolean))rows.push(row);row=[];cell='';}
    else cell+=c;
  }
  if(quoted)throw Error('Unclosed CSV quote.');row.push(cell.trim());if(row.some(Boolean))rows.push(row);
  if(rows.length<2||rows.length>maxRows+1||rows.some(r=>r.length>40))throw Error('Provide a header and 1–500 data rows.');
  return {headers:rows[0],rows:rows.slice(1)};
}
export function parseNumber(raw,scale=2) {
  if(digits(raw).split(/[\r\n]+/).filter(line=>/\d/.test(line)).length>1)throw Error('Invalid numeric cell.');
  const clean=digits(raw).replace(/[\u200c\u200e\u200f\u061c]/g,'').replace(/(?:تومان|ریال|تومن|IRR|IRT|TMN|تعداد|سهم)/gi,'').trim();
  if(/\s/.test(clean)&&!new RegExp('^\\+?\\d{1,3}(?:[ \u00a0\u202f]+\\d{3})+(?:[.٫]\\d{1,'+scale+'})?$').test(clean))throw Error('Invalid numeric cell.');
  const value=clean.replace(/[٬,\s]/g,'').replace(/٫/g,'.');
  if(!new RegExp('^\\+?\\d{1,15}(?:\\.\\d{1,'+scale+'})?$').test(value))throw Error('Invalid numeric cell.');
  const [whole,part='']=value.replace(/^\+/,'').split('.');return (whole.replace(/^0+(?=\d)/,'')||'0')+(part?'.'+part:'');
}
const withoutPercent=raw=>digits(raw).replace(/\(?\s*[+\-−]?\d+(?:[.٫]\d+)?\s*[%٪]\s*\)?/g,' ').trim();
function moneyUnits(raw){const s=String(raw);return {rial:/ریال|(?:^|[^a-z])IRR(?=$|[^a-z])|rialbalance/i.test(s),toman:/تومان|تومن|(?:^|[^a-z])(?:IRT|TMN)(?=$|[^a-z])/i.test(s)};}
export function parseMoney(raw,unit) {
  const s=String(raw);const {rial:hasRial,toman:hasToman}=moneyUnits(s);
  if((hasRial&&unit!=='rial')||(hasToman&&unit!=='toman'))throw Error('Currency label conflicts with selected unit.');
  const amount=withoutPercent(raw);
  const n=parseNumber(amount,unit==='rial'?1:2);if(unit==='toman')return n;
  const [a,b='']=n.split('.'),hundredth=BigInt(a)*10n+BigInt(b.padEnd(1,'0'));
  return `${hundredth/100n}.${String(hundredth%100n).padStart(2,'0')}`;
}
const persianMonths=['فروردین','اردیبهشت','خرداد','تیر','مرداد','شهریور','مهر','آبان','آذر','دی','بهمن','اسفند'];
const jalaliCache=new Map();
function jalaliDate(y,m,d) {
  if(!jalaliCache.has(y)) {
    const map=new Map(),fmt=new Intl.DateTimeFormat('en-u-ca-persian',{year:'numeric',month:'numeric',day:'numeric',timeZone:'UTC'});
    const start=Date.UTC(y+621,2,18);for(let i=0;i<370;i++){const dt=new Date(start+i*86400000),p=Object.fromEntries(fmt.formatToParts(dt).map(p=>[p.type,p.value]));map.set(`${+p.year}/${+p.month}/${+p.day}`,dt.toISOString().slice(0,10));}jalaliCache.set(y,map);
  }
  return jalaliCache.get(y).get(`${y}/${m}/${d}`)||null;
}
export function parseDate(raw) {
  let s=digits(raw).trim(),match=s.match(/^(\d{4})[\/.\-](\d{1,2})[\/.\-](\d{1,2})(?:\s.*)?$/);
  if(!match){const month=persianMonths.findIndex(m=>s.includes(m));const numbers=s.match(/\d+/g);if(month>=0&&numbers?.length===2)match=[s,numbers[1],String(month+1),numbers[0]];}
  if(!match)throw Error('Use an explicit Persian or Gregorian date.');
  const [y,m,d]=match.slice(1).map(Number);if(y>=1300&&y<1500){const iso=jalaliDate(y,m,d);if(!iso)throw Error('Invalid Persian date.');return iso;}
  const iso=`${y}-${String(m).padStart(2,'0')}-${String(d).padStart(2,'0')}`;
  if(y<2000||y>2099||!Number.isFinite(Date.parse(iso+'T12:00:00Z'))||new Date(iso+'T12:00:00Z').toISOString().slice(0,10)!==iso)throw Error('Invalid date.');return iso;
}
export function parseStatus(raw) {
  const s=String(raw).trim().toLowerCase().replace(/\u200c/g,' ');
  if(/پرداخت نشده|پرداخت\s*نشده|تسویه نشده|سررسید|معوق|بدهکار|unpaid|overdue|pending/.test(s))return 'unpaid';
  if(/پرداخت شده|پرداخت\s*شده|تسویه شده|^paid$|settled/.test(s))return 'paid';
  return 'unknown';
}
const normalized=s=>digits(s).toLowerCase().replace(/[\s\u200c\u200f\u200e\(\)\[\]\-_/]/g,'').replace(/ي/g,'ی').replace(/ك/g,'ک');
export function suggestMapping(headers,category) {
  const patterns=category==='installments'?{label:['عنوان','نامفروشگاه','شرح','title','description','merchant'],key:['شناسهقسط','کدقسط','شمارهقسط','reference','installmentid'],amountToman:['مبلغقسط','مبلغبدهی','مبلغ','amount','debt'],dueDate:['سررسید','تاریخسررسید','duedate'],status:['وضعیت','status']}
    :{label:['نامنماد','نماد','نامدارایی','رمزارز','ارز','asset','symbol','currency'],quantity:['کلموجودی','موجودیکل','totalbalance','تعداد','تعدادسپرده','تعدادسهام','ماندهتعداد','quantity','amount','balance','موجودی'],valueToman:['ارزشفعلی','ارزشتقریبی','estimatedvalue','approximatevalue','ارزشروز','ارزشدارایی','ارزشپرتفو','معادلریالی','rialbalance','currentvalue','marketvalue','ارزش','value']};
  const header=h=>normalized(String(h).replace(/\(\s*[\d۰-۹٠-٩,٬]+\s*\)/g,'').replace(/\b(?:IRR|IRT|TMN)\b|ریالی?|تومانی?|تومن/gi,''));
  return Object.fromEntries(Object.entries(patterns).map(([key,list])=>{let found=-1;for(const pattern of list){found=headers.findIndex(h=>header(h)===normalized(pattern));if(found>=0)break;}return [key,found];}));
}
export function suggestMoneyUnit(table,mapping,fallback='rial') {
  if(!(mapping.valueToman>=0))return fallback;
  const texts=[table.headers[mapping.valueToman],...table.rows.map(row=>row[mapping.valueToman])];
  const found=texts.map(moneyUnits),rial=found.some(u=>u.rial),toman=found.some(u=>u.toman);
  return rial&&!toman?'rial':toman&&!rial?'toman':fallback;
}
const holdingTickers=label=>[...new Set((String(label).match(/[a-z][a-z0-9]{1,19}/gi)||[]).map(s=>s.toUpperCase()))];
function holdingQuantity(raw,label) {
  let value=String(raw).trim();
  for(const ticker of holdingTickers(label)){
    value=value.replace(new RegExp('^'+ticker+'\\s*','i'),'').replace(new RegExp('\\s*'+ticker+'$','i'),'').trim();
  }
  return parseNumber(value,18);
}
const assetName=raw=>String(raw).split(/[\n\r]+|جایزه/).map(s=>s.trim()).find(s=>s&&!/^(جایزه|جزئیات)$/.test(s))?.replace(/\s+/g,' ')||'';
function addDecimals(a,b,scale) {
  if(a===null||b===null)return null;
  const units=value=>{const [whole,fraction='']=value.split('.');return BigInt(whole)*10n**BigInt(scale)+BigInt(fraction.padEnd(scale,'0'));};
  const total=units(a)+units(b),base=10n**BigInt(scale),fraction=String(total%base).padStart(scale,'0').replace(/0+$/,'');
  return String(total/base)+(fraction?'.'+fraction:'');
}
function bonusHolding(label,quantity,value,unit) {
  if(!/جایزه/.test(label))return null;
  // Only the explicit bonus-share row may contain multiple quantities/values.
  // Keep ordinary numeric parsing strict: "92 55" must never become "9255" here.
  const currencies=String(value).match(/تومان|تومن|ریال|\b(?:IRR|IRT|TMN)\b/gi)||[];
  for(const currency of currencies)parseMoney('0 '+currency,unit);
  const parts=raw=>digits(raw).replace(/[\u200c\u200e\u200f\u061c]/g,'').trim().split(/\s+/).filter(Boolean);
  const counts=parts(String(quantity).replace(/تعداد|سهم/g,''));
  const values=parts(withoutPercent(value).replace(/تومان|تومن|ریال|\b(?:IRR|IRT|TMN)\b/gi,''));
  if(counts.length<=1&&values.length<=1)return null;
  if(counts.length<2||counts.length!==values.length)throw Error('Bonus share quantities and values do not match.');
  const name=assetName(label.split('جایزه')[0]||label.split('جایزه')[1]);
  if(!name)throw Error('Choose a label column.');
  return {label:name,quantity:counts.map(part=>parseNumber(part,18)).reduce((sum,n)=>addDecimals(sum,n,18),'0'),valueToman:values.map(part=>parseMoney(part,unit)).reduce((sum,n)=>addDecimals(sum,n,2),'0')};
}
export function mapTable(table,options) {
  const {mapping,category}=options;const failures=[],items=[];
  if(options.requireHoldingFields && category==='assets' && ['label','quantity','valueToman'].some(k=>!(mapping[k]>=0)))throw Error('Choose the symbol name, quantity and current value columns.');
  for(const key of category==='assets'?['valueToman','lockedToman']:['amountToman'])if(mapping[key]>=0 && /دلار|تتر|یورو|\b(?:USD|USDT|EUR|BTC)\b/i.test(table.headers[mapping[key]]))throw Error('Only rial or toman value columns are supported.');
  for(let index=0;index<table.rows.length;index++) {
    const cells=table.rows[index];const cell=k=>mapping[k]>=0?String(cells[mapping[k]]??'').trim():'';
    try {
      const label=category==='assets'?assetName(cell('label')):cell('label');if(!label)throw Error('Choose a label column.');
      const row={label,key:cell('key')||''};
      if(category==='assets') {
        row.assetType=options.assetType;row.symbol=mapping.symbol>=0?assetName(cell('symbol')):'';
        const bonus=bonusHolding(cell('label'),cell('quantity'),cell('valueToman'),options.unit);
        row.quantity=bonus?bonus.quantity:cell('quantity')?holdingQuantity(cell('quantity'),cell('label')):null;
        if(holdingTickers(cell('label')).some(ticker=>['IRT','IRR','TMN'].includes(ticker)))row.assetType='cash';
        row.valueToman=bonus?bonus.valueToman:cell('valueToman')?parseMoney(cell('valueToman'),options.unit):null;
        if(bonus)row.label=bonus.label;
        row.lockedToman=cell('lockedToman')?parseMoney(cell('lockedToman'),options.unit):null;
        row.key ||= row.symbol||row.label;
      } else {
        row.amountToman=parseMoney(cell('amountToman'),options.unit);
        row.dueDate=cell('dueDate')?parseDate(cell('dueDate')):null;
        row.status=mapping.status>=0?parseStatus(cell('status')):options.defaultStatus;
        row.key ||= `${row.label}|${row.dueDate||'unknown'}`;
      }
      items.push(row);
    }catch(error){failures.push({row:options.sourceRows?.[index]??index+1,label:category==='assets'?assetName(cell('label')):cell('label'),message:error.message});}
  }
  // Never silently skip failed rows or silently aggregate ambiguous installments.
  if(failures.length)return {items,failures};
  if(category==='assets' && !(mapping.key>=0)){
    const positions=new Map();
    for(const row of items){const old=positions.get(row.key);if(!old)positions.set(row.key,row);else{old.quantity=addDecimals(old.quantity,row.quantity,18);old.valueToman=addDecimals(old.valueToman,row.valueToman,2);old.lockedToman=addDecimals(old.lockedToman,row.lockedToman,2);}}
    items.splice(0,items.length,...positions.values());
  }
  const snapshot=normalizeSnapshot({format:FORMAT,captureId:options.captureId||crypto.randomUUID(),provider:options.provider,account:options.account,scope:options.scope,category,capturedAt:options.capturedAt||new Date().toISOString(),coverage:options.coverage||'partial',items});
  return {snapshot,items,failures};
}
