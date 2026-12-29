import { bilingual } from "../shared/text.js";
import { localizedNumber } from "../../i18n.js";
import { fetchNetworkIdentity, measureNetworkLatency, networkQuality } from "./network-data.js";
const initial=()=>({identity:null,latency:null,busy:false,online:navigator.onLine!==false,checkedAt:0});
const labels={excellent:["Excellent","عالی"],good:["Good","خوب"],fair:["Fair","متوسط"],slow:["Slow","کند"],unknown:["Unavailable","نامشخص"],offline:["Offline","آفلاین"]};
export class DeskNetwork {
 constructor() {
  this.state=initial();this.roots=[];this.identityAt=0;this.version=0;
  window.addEventListener('offline',()=>{this.cancel();this.state={...initial(),online:false};this.paint();});
  window.addEventListener('online',()=>this.changed());
  navigator.connection?.addEventListener('change',()=>this.changed());
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)this.refresh();});
 }
 liveRoots() {return this.roots.filter(root=>root.isConnected);}
 changed() {this.identityAt=0;this.cancel();this.refresh(true);}
 cancel() {this.version++;this.abort?.abort();this.pending=null;this.state.busy=false;}
 attach(root) {
  this.roots=[...root.querySelectorAll('[data-network-widget]')].filter(node=>!node.closest('[inert],.widget-preview'));
  if(!this.roots.length){this.cancel();clearInterval(this.interval);this.interval=null;return;}
  for(const node of this.roots) {
   node.querySelector('[data-network-refresh]').onclick=()=>this.refresh(true);
   node.querySelector('[data-network-copy]').onclick=()=>this.copy(node);
  }
  this.paint();this.refresh();
  if(!this.interval)this.interval=setInterval(()=>{
   if(!this.liveRoots().length){clearInterval(this.interval);this.interval=null;this.cancel();return;}
   if(!document.hidden)this.refresh();
  },30000);
 }
 refresh(force=false) {
  if(!this.liveRoots().length || document.hidden)return Promise.resolve();
  if(this.pending)return this.pending;
  if(navigator.onLine===false){this.state={...initial(),online:false};this.paint();return Promise.resolve();}
  if(!force && this.state.checkedAt && Date.now()-this.state.checkedAt<30000){this.paint();return Promise.resolve();}
  const version=++this.version;this.abort=new AbortController();const signal=this.abort.signal;
  this.state={...this.state,online:true,busy:true};this.paint();
  const useCachedIdentity=!force && this.state.identity && Date.now()-this.identityAt<300000;
  this.pending=Promise.all([useCachedIdentity ? this.state.identity : fetchNetworkIdentity(fetch,signal),measureNetworkLatency(fetch,()=>performance.now(),signal)]).then(([identity,latency])=>{
   if(version!==this.version)return;
   if(identity && !useCachedIdentity)this.identityAt=Date.now();
   this.state={identity,latency,busy:false,online:navigator.onLine!==false,checkedAt:Date.now()};
  }).finally(()=>{if(version===this.version){this.pending=null;this.state.busy=false;this.paint();}});
  return this.pending;
 }
 paint() {
  const {identity,latency,busy,online,checkedAt}=this.state,quality=networkQuality(latency,online);
  for(const root of this.liveRoots()) {
   const text=(selector,value)=>{const node=root.querySelector(selector);if(node)node.textContent=value;};
   root.setAttribute('aria-busy',String(busy));
   text('[data-network-online]',online ? bilingual('Connected','متصل') : bilingual('Disconnected','قطع'));
   const onlineBadge=root.querySelector('[data-network-online]');if(onlineBadge)onlineBadge.dataset.online=String(online);
   text('[data-network-ip]',identity?.ip || '—');
   text('[data-network-country]',identity?.country || '—');
   const country=root.querySelector('[data-network-country]');country.title=identity?.countryName || '';
   text('[data-network-provider]',identity?.organization || bilingual('Provider unavailable','ارائه‌دهنده نامشخص'));
   text('[data-network-flag]',identity?.country ? String.fromCodePoint(...[...identity.country].map(char=>127397+char.charCodeAt(0))) : '◎');
   text('[data-network-latency]',latency===null ? '—' : localizedNumber(latency));
   root.querySelector('[data-network-quality]').dataset.networkQuality=quality;
   text('[data-network-quality-text]',bilingual(...labels[quality]));
   const connection=navigator.connection?.effectiveType;
   text('[data-network-connection]',connection ? bilingual('Browser estimate: ','برآورد مرورگر: ')+connection.toUpperCase() : '');
   text('[data-network-status]',!online ? bilingual('No connection','اتصال قطع است') : busy ? bilingual('Checking…','در حال بررسی…') : checkedAt && !identity ? bilingual('IP details unavailable','اطلاعات IP در دسترس نیست') : checkedAt && latency===null ? bilingual('Cloudflare unreachable','ارتباط با Cloudflare ناموفق بود') : '');
   root.querySelector('[data-network-refresh]').disabled=busy;
   root.querySelector('[data-network-copy]').disabled=!identity?.ip || !online;
  }
 }
 async copy(root) {
  const ip=this.state.identity?.ip;if(!ip)return;
  let message;
  try {await navigator.clipboard.writeText(ip);message=bilingual('IP copied','آی‌پی کپی شد');}
  catch {message=bilingual('Select the IP address to copy it','برای کپی، آدرس IP را انتخاب کن');}
  if(root.isConnected)root.querySelector('[data-network-status]').textContent=message;
 }
}
