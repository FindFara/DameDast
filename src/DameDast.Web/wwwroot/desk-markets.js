import { instruments } from './market-catalog.js';
export const maximumMarketSymbols = 20;
export const defaultMarketSymbols = ['BTC','GOLD','SILVER','USD'];
export const marketChoices = [...defaultMarketSymbols,...instruments.map(i=>i.symbol).filter(s=>!defaultMarketSymbols.includes(s))];
export function selectedMarketSymbols(options = {}) {
  return validMarketSymbols(options?.symbols,{allowEmpty:true}) ? (options.symbols ? options.symbols.split(',') : []) : [...defaultMarketSymbols];
}
export function validMarketSymbols(value,{allowEmpty=false}={}) {
  if (typeof value !== 'string') return false;
  if(value==='')return allowEmpty;
  const symbols=value.split(',');
  return symbols.length>=1 && symbols.length<=maximumMarketSymbols && new Set(symbols).size===symbols.length && symbols.every(symbol=>instruments.some(i=>i.symbol===symbol));
}
export const marketGroups=Object.freeze([
 {key:'fx',english:'Currencies',persian:'ارزهای رایج'},
 {key:'crypto',english:'Crypto',persian:'رمزارزها'},
 {key:'metals',english:'Gold and metals',persian:'طلا و فلزات'},
 {key:'funds',english:'Funds',persian:'صندوق‌ها'},
 {key:'stocks',english:'Stocks',persian:'سهام'},
 {key:'other',english:'Other',persian:'سایر'}
].map(Object.freeze));
export function groupMarketSymbols(symbols,catalog=instruments) {
 const groups=marketGroups.map(group=>({...group,items:[]}));
 for(const symbol of new Set(symbols)){
  const item=catalog.find(item=>item.symbol===symbol);if(!item)continue;
  (groups.find(group=>group.key===item.category)||groups.at(-1)).items.push(item);
 }
 return groups.filter(group=>group.items.length);
}
export function deskMarketQuote(symbol, market, now) {
  const quote=market?.quotes?.find(q=>q.symbol===symbol);
  if (!quote) return null;
  let price=quote.price, change=quote.changePercent, unit=quote.unit.startsWith('USD')?'USD':'toman', asOf=quote.asOf;
  if (unit==='USD') {
    const dollar=market.quotes.find(q=>q.symbol==='USD');
    if (dollar && dollar.price>0) {
      price*=dollar.price; unit='toman';
      change=change==null || dollar.changePercent==null ? null : ((1+change/100)*(1+dollar.changePercent/100)-1)*100;
      if(Date.parse(dollar.asOf)<Date.parse(asOf))asOf=dollar.asOf;
    }
  }
  return {price,change,unit,asOf,source:quote.source,delayed:market.stale || Date.parse(now)-Date.parse(asOf)>7200000};
}
const marketIconFiles=Object.freeze({
 BTC:"btc",ETH:"eth",USDT:"usdt",TRX:"trx",SOL:"sol",BNB:"bnb",XRP:"xrp",DOGE:"doge",ADA:"ada",LTC:"ltc",DOT:"dot",TON:"ton",PLUME:"plume",
 GOLD:"gold",GOLD24:"gold",GOLD_MITHQAL:"gold",SILVER:"silver",COPPER:"copper",
 USD:"usd",EUR:"eur",GBP:"gbp",AED:"aed",TRY:"try",CHF:"chf",CNY:"cny"
});
export function marketIconUrl(symbol) {
 const category=instruments.find(item=>item.symbol===symbol)?.category;
 const file=Object.hasOwn(marketIconFiles,symbol) ? marketIconFiles[symbol] :
  category==="funds" ? "fund" : category==="stocks" ? "stock" : "currency";
 return "/icons/markets/"+file+".svg";
}
export function marketMark(symbol) {
 return `<img class="market-icon" src="${marketIconUrl(symbol)}" width="32" height="32" alt="" aria-hidden="true" decoding="async">`;
}
