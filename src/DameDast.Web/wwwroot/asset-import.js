import { assetSourceKey, inferredSymbol, validatePosition, normalizeDecimal } from './assets.js';
import { normalizeSnapshot, scopeKey } from './extension/shared/portfolio.js';

// Stable identities let offline imports on two devices converge on the same holding.
async function stableId(text) {
  const bytes=new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(text))).slice(0,16);
  bytes[6]=(bytes[6]&15)|128;bytes[8]=(bytes[8]&63)|128;
  const hex=Array.from(bytes,b=>b.toString(16).padStart(2,'0')).join('');
  return `${hex.slice(0,8)}-${hex.slice(8,12)}-${hex.slice(12,16)}-${hex.slice(16,20)}-${hex.slice(20)}`;
}
const sourceOf=record=>record.kind==='assetPosition'?record.data.sourceKey:record.data.assetTypeData?.assetPosition?.sourceKey;
function belongsTo(key,snapshot) {
  try{const parts=JSON.parse(key);return parts[0]==='external'&&JSON.stringify(parts.slice(1,5))===scopeKey(snapshot);}catch{return false;}
}
export function importedAssetFromForm(values,imported,now=new Date()) {
  if(!imported)return null;
  const quantity=values.importedQuantity?.trim()?normalizeDecimal(values.importedQuantity,18):null,valueToman=values.currentValue===undefined?imported.valueToman:values.currentValue?.trim()?normalizeDecimal(values.currentValue,2):null,lockedToman=values.importedLocked?.trim()?normalizeDecimal(values.importedLocked,2):null;
  return {...imported,quantity,valueToman,lockedToman,observedAt:quantity!==imported.quantity||valueToman!==imported.valueToman||lockedToman!==imported.lockedToman?new Date(now).toISOString():imported.observedAt};
}
export async function selectedAssetSnapshots(snapshots,selected) {
  const result=await Promise.all(snapshots.map(async(snapshot,s)=>{
    const items=snapshot.items.filter((_,i)=>selected.has(`${s}:${i}`));
    const complete=items.length===snapshot.items.length;
    const captureId=complete?snapshot.captureId:await stableId('asset-selection:'+snapshot.captureId+JSON.stringify(items.map(i=>i.key)));
    return {...snapshot,items,captureId,coverage:complete?snapshot.coverage:'partial'};
  }));
  return result.filter(snapshot=>snapshot.items.length);
}
export async function importedAssetChanges(records,snapshots) {
  const linked=new Map(records.filter(r=>r.data&&sourceOf(r)).map(r=>[sourceOf(r),r])),changes=[];
  for(const input of snapshots.filter(s=>s.category==='assets')){
    const snapshot=normalizeSnapshot(input),seen=new Set();
    for(const item of snapshot.items){
      const key=assetSourceKey(snapshot,item),current=linked.get(key);seen.add(key);
      // A user deletion or classification always wins over automatic import.
      if(current&&(current.deleted||current.kind!=='assetPosition'))continue;
      const captureId=await stableId('asset-observation:'+JSON.stringify(item));
      const old=current?.data.imported;
      if(old?.present!==false&&old?.captureId===captureId)continue;
      if(old&&Date.parse(old.observedAt)>Date.parse(item.observedAt))continue;
      const imported={captureId,provider:snapshot.provider,assetType:item.assetType,symbol:item.symbol,quantity:item.quantity,valueToman:item.valueToman,lockedToman:item.lockedToman,observedAt:item.observedAt,present:true};
      const data={...(current?.data||{name:item.label,sourceKey:key,marketSymbol:inferredSymbol(item),lots:[],valuations:[]}),imported};
      validatePosition(data);
      const id=current?.id||await stableId('damdast:imported-asset:'+key),version=current?.version||0;
      changes.push({operationId:await stableId(`asset-import:${id}:${captureId}:${version}`),id,kind:'assetPosition',expectedVersion:version,delete:false,data});
      linked.set(key,{id,kind:'assetPosition',version:version+1,deleted:false,data});
    }
    if(snapshot.coverage==='complete')for(const [key,current] of linked){
      const old=current.data.imported;
      if(current.deleted||current.kind!=='assetPosition'||!old||old.present===false||seen.has(key)||!belongsTo(key,snapshot)||Date.parse(old.observedAt)>Date.parse(snapshot.capturedAt))continue;
      const captureId=await stableId(`asset-absent:${snapshot.captureId}`),data={...current.data,imported:{...old,captureId,observedAt:snapshot.capturedAt,present:false}};
      changes.push({operationId:await stableId(`asset-import:${current.id}:${captureId}:${current.version}`),id:current.id,kind:'assetPosition',expectedVersion:current.version,delete:false,data});
      linked.set(key,{...current,version:current.version+1,data});
    }
  }
  return changes;
}
