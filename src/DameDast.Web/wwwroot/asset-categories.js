import {instruments} from './market-catalog.js';
export const assetCategories = [
  ['dollar', 'Dollar assets'], ['gold', 'Gold assets'], ['stocks', 'Stock market'],
  ['crypto', 'Cryptocurrencies'], ['cash', 'Cash assets'],
];
const normalizedAssetText = value => String(value || '').normalize('NFKC').replace(/ي/g,'ی').replace(/ك/g,'ک').replace(/[\u200c\u200f]/g,' ').trim().toUpperCase();
export function assetCategory(asset) {
  const selected=asset.position?.allocationCategory || asset.allocationCategory;
  if(assetCategories.some(([key])=>key===selected))return selected;
  const source=asset.source, imported=asset.position?.imported || asset.imported;
  const symbol=normalizedAssetText(asset.symbol || asset.marketSymbol || asset.position?.marketSymbol || source?.symbol || imported?.symbol);
  const instrument=instruments.find(i=>i.symbol===symbol);
  const names=[asset.name,source?.name,symbol,instrument?.name,instrument?.nameFa].map(normalizedAssetText).join(' ');
  const type=source?.assetType || imported?.assetType;
  if(symbol==='USD')return 'dollar';
  if(instrument?.category==='crypto' || type==='crypto')return 'crypto';
  if(/(?:^|[^A-Z])USD(?:$|[^A-Z])|DOLLAR|دلار/.test(names))return 'dollar';
  if(['GOLD','GOLD24','GOLD_MITHQAL','METHGHAL','MESGHAL','AYAR','TALA'].includes(symbol) || /(?:^|[\s_-])(?:GOLD|طلا|مثقال|عیار)(?:$|[\s_-])/.test(names))return 'gold';
  if(type==='cash' || ['IRT','IRR','CASH','TOMAN','RIAL'].includes(symbol) || /(?:^|[\s_-])(?:CASH|نقد|نقدی|تومان|ریال)(?:$|[\s_-])/.test(names))return 'cash';
  if(['stocks','funds'].includes(instrument?.category) || type==='equity')return 'stocks';
  return null;
}
