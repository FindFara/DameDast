import {validIso} from './calendar.js';

export function lockedAssetOverdue(data,today) {
  return !data.released && !!data.releaseDate && data.releaseDate < today;
}
export function validateLockedRelease(records,data,id) {
  const old=records.find(r=>r.id===id&&r.kind==='locked')?.data;
  if(!data.release){
    if(data.released&&(!old?.released||old.release))throw Error('Choose an account to release this asset.');
    return;
  }
  const release=data.release;
  if(!data.released||!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(release.transactionId||'')||/^0{8}-0{4}-0{4}-0{4}-0{12}$/.test(release.transactionId)||release.transactionId===id||!validIso(release.date)||release.date<'2000-01-01'||release.date>'2100-12-31'
    ||!records.some(r=>r.id===release.accountId&&r.kind==='account'&&!r.deleted))throw Error('Choose an account to release this asset.');
  const transaction=records.find(r=>r.id===release.transactionId);
  if(transaction&&(transaction.deleted||transaction.kind!=='transaction'||transaction.data.lockedAssetId!==id))
    throw Error('This release transaction is already in use.');
}
export function checkLockedReleaseChange(records,change) {
  const old=records.find(r=>r.id===change.id);
  if(change.kind==='transaction'&&(old?.data.lockedAssetId||(!change.delete&&change.data?.lockedAssetId)))
    throw Error('Manage this transfer from its locked asset.');
  if(old?.kind!=='locked'||!old.data.release)return;
  if(change.delete||change.kind!=='locked')throw Error('Reverse the release before deleting or changing the asset type.');
  if(change.data.release&&change.data.release.transactionId!==old.data.release.transactionId)
    throw Error('Reverse the release before replacing its transfer.');
}
export function lockedReleaseEffect(records,change) {
  if(change.kind!=='locked'||change.delete)return null;
  const old=records.find(r=>r.id===change.id)?.data,release=change.data.release||old?.release;
  if(!release)return null;
  const previous=records.find(r=>r.id===release.transactionId);
  return {id:release.transactionId,kind:'transaction',version:(previous?.version||0)+1,deleted:!change.data.release,
    data:change.data.release?{accountId:release.accountId,destinationId:null,type:'transfer',amount:change.data.amount,
      category:'Other',date:release.date,note:change.data.name,lockedAssetId:change.id}:previous?.data};
}
