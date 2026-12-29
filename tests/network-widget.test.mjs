import test from 'node:test';
import assert from 'node:assert/strict';
import * as vm from 'node:vm';
import {readFileSync} from 'node:fs';
import {validPublicIp,normalizeNetworkIdentity,networkQuality,fetchNetworkIdentity,measureNetworkLatency} from '../src/DameDast.Web/wwwroot/platform/damedast/network-data.js';
const identity={status:'success',query:'203.0.113.8',countryCode:'IR',country:'Iran',org:'Example ISP',city:'Tehran'};
const json=(value,ok=true)=>({ok,status:ok?200:429,json:async()=>value});

test('identity accepts IPv4/IPv6 and rejects malformed provider data',()=>{
 for(const ip of ['203.0.113.8','2001:db8::8','::ffff:192.0.2.1'])assert.equal(validPublicIp(ip),true,ip);
 for(const ip of ['256.1.1.1','1.2.3','<img>','::not-ip','https://example.com','1.2.3.4:80',null])assert.equal(validPublicIp(ip),false,String(ip));
 assert.deepEqual(normalizeNetworkIdentity(identity),{ip:identity.query,country:'IR',countryName:'Iran',organization:'Example ISP',city:'Tehran'});
 assert.equal(normalizeNetworkIdentity({error:true,query:identity.query}),null);
 assert.equal(normalizeNetworkIdentity({status:'fail',query:identity.query}),null);
 assert.equal(normalizeNetworkIdentity({status:'success',query:identity.query,countryCode:'IR',country:'Iran',isp:'Fallback ISP'}).organization,'Fallback ISP');
 assert.equal(normalizeNetworkIdentity({ip:'not-an-ip'}),null);
 assert.equal(normalizeNetworkIdentity({query:identity.query,countryCode:'<script>'}).country,'');
 assert.equal(normalizeNetworkIdentity({ip:identity.query,org:'a'.repeat(400)}).organization.length,120);
 assert.equal(networkQuality(null),'unknown');assert.equal(networkQuality(0),'excellent');assert.equal(networkQuality(100),'good');assert.equal(networkQuality(200),'fair');assert.equal(networkQuality(400),'slow');assert.equal(networkQuality(1,false),'offline');
});

test('identity fetch omits credentials/referrer and falls back to IP-only data',async()=>{
 const calls=[];
 const result=await fetchNetworkIdentity(async(url,options)=>{calls.push({url,options});return json(identity);});
 assert.equal(result.organization,'Example ISP');assert.equal(calls.length,1);
 assert.equal(calls[0].url,'/api/platform/network/identity');assert.equal(calls[0].options.cache,'no-store');assert.equal(calls[0].options.credentials,'omit');assert.equal(calls[0].options.referrerPolicy,'no-referrer');
 const fallbackCalls=[];
 const fallback=await fetchNetworkIdentity(async url=>{fallbackCalls.push(url);return fallbackCalls.length===1 ? json({error:true},false) : fallbackCalls.length===2 ? json({ip:'2001:db8::9'}) : json({...identity,query:'2001:db8::9'});});
 assert.equal(fallback.ip,'2001:db8::9');assert.equal(fallback.organization,'Example ISP');assert.equal(fallbackCalls[1],'https://api64.ipify.org?format=json');
 assert.equal(fallbackCalls[2],'/api/platform/network/identity?ip=2001%3Adb8%3A%3A9');
 const ipOnly=await fetchNetworkIdentity(async url=>url.startsWith('https://api64.ipify.org') ? json({ip:'203.0.113.7'}) : json({error:true},false));
 assert.equal(ipOnly.ip,'203.0.113.7');assert.equal(ipOnly.organization,'');
 const mismatch=await fetchNetworkIdentity(async url=>url.startsWith('https://api64.ipify.org') ? json({ip:'203.0.113.7'}) : url.includes('?ip=') ? json({...identity,query:'203.0.113.99'}) : json({error:true},false));
 assert.equal(mismatch.ip,'203.0.113.7');assert.equal(mismatch.organization,'');
 assert.equal(await fetchNetworkIdentity(async()=>{throw Error('blocked');}),null);
});

test('aborting lookup cancels a pending JSON body and prevents fallback requests',async()=>{
 const abort=new AbortController();let calls=0,bodyStarted;
 const started=new Promise(resolve=>bodyStarted=resolve);
 const promise=fetchNetworkIdentity(async(url,options)=>{calls++;return {ok:true,json:()=>new Promise((resolve,reject)=>{bodyStarted();options.signal.addEventListener('abort',()=>reject(Error('aborted')),{once:true});})};},abort.signal);
 await started;abort.abort();assert.equal(await promise,null);assert.equal(calls,1);
});

test('Cloudflare HTTP latency uses the median of three uncached zero-byte samples',async()=>{
 const times=[0,20,20,420,420,450],calls=[];
 const latency=await measureNetworkLatency(async(url,options)=>{calls.push({url,options});return {ok:true,status:200};},()=>times.shift());
 assert.equal(latency,30);assert.equal(calls.length,3);assert.equal(new Set(calls.map(call=>call.url)).size,3);
 for(const call of calls){assert.equal(new URL(call.url).origin,'https://speed.cloudflare.com');assert.equal(new URL(call.url).searchParams.get('bytes'),'0');assert.equal(call.options.cache,'no-store');assert.equal(call.options.credentials,'omit');}
 assert.equal(await measureNetworkLatency(async()=>({ok:false,status:500})),null);
 const abort=new AbortController();abort.abort();assert.equal(await measureNetworkLatency(async()=>{throw Error('must not fetch');},undefined,abort.signal),null);
});

test('controller shares requests, caches identity, copies IP, cancels stale results and stops when removed', {skip:!vm.SourceTextModule},async()=>{
 let now=1000000,identityCalls=0,latencyCalls=0,identityFetch=async()=>{identityCalls++;return normalizeNetworkIdentity(identity);};
 const events={},intervals=new Map(),clipboard=[];
 const element=()=>({textContent:'',dataset:{},disabled:false,title:''});
 function fixture(preview=false){const nodes=new Map();const node={isConnected:true,closest:()=>preview?{}:null,setAttribute(){},querySelector(selector){if(!nodes.has(selector))nodes.set(selector,element());return nodes.get(selector);}};return{node,nodes};}
 const first=fixture(),second=fixture(),navigator={onLine:true,clipboard:{writeText:async text=>clipboard.push(text)},connection:{effectiveType:'4g',addEventListener:(name,fn)=>events['connection:'+name]=fn}},document={hidden:false,addEventListener:(name,fn)=>events[name]=fn};
 const context=vm.createContext({navigator,document,window:{addEventListener:(name,fn)=>events[name]=fn},Date:class extends Date{static now(){return now;}},AbortController,performance:{now:()=>now},fetch(){throw Error('unexpected direct fetch');},setInterval:fn=>{const key=intervals.size+1;intervals.set(key,fn);return key;},clearInterval:key=>intervals.delete(key)});
 const entry=new vm.SourceTextModule(readFileSync(new URL('../src/DameDast.Web/wwwroot/platform/damedast/network.js',import.meta.url),'utf8'),{context});
 const stubs={ '../shared/text.js':{bilingual:(en,fa)=>fa},'../../i18n.js':{localizedNumber:String},'./network-data.js':{fetchNetworkIdentity:(...args)=>identityFetch(...args),measureNetworkLatency:async()=>{latencyCalls++;return 95;},networkQuality}};
 await entry.link(spec=>{const values=stubs[spec];return new vm.SyntheticModule(Object.keys(values),function(){for(const[k,v]of Object.entries(values))this.setExport(k,v);},{context});});await entry.evaluate();
 const controller=new entry.namespace.DeskNetwork();
 controller.attach({querySelectorAll:()=>[fixture(true).node]});assert.equal(identityCalls,0);assert.equal(intervals.size,0);
 controller.attach({querySelectorAll:()=>[first.node,second.node]});const pending=controller.pending;assert.equal(controller.refresh(true),pending);await pending;
 assert.equal(identityCalls,1);assert.equal(latencyCalls,1);assert.equal(intervals.size,1);
 assert.equal(first.node.querySelector('[data-network-ip]').textContent,identity.query);assert.equal(second.node.querySelector('[data-network-ip]').textContent,identity.query);
 await controller.copy(first.node);assert.deepEqual(clipboard,[identity.query]);assert.equal(first.node.querySelector('[data-network-status]').textContent,'آی‌پی کپی شد');
 navigator.clipboard.writeText=async()=>{throw Error('clipboard denied');};await controller.copy(first.node);assert.equal(first.node.querySelector('[data-network-status]').textContent,'برای کپی، آدرس IP را انتخاب کن');
 navigator.connection=undefined;controller.paint();assert.equal(first.node.querySelector('[data-network-connection]').textContent,'');
 await controller.refresh();assert.equal(identityCalls,1);assert.equal(latencyCalls,1);
 now+=31000;await controller.refresh();assert.equal(identityCalls,1);assert.equal(latencyCalls,2);
 navigator.onLine=false;events.offline();assert.equal(first.node.querySelector('[data-network-ip]').textContent,'—');assert.equal(first.node.querySelector('[data-network-copy]').disabled,true);
 navigator.onLine=true;events.online();await controller.pending;assert.equal(identityCalls,2);
 let release;identityFetch=()=>new Promise(resolve=>release=resolve);
 const inflight=controller.refresh(true);navigator.onLine=false;events.offline();release(normalizeNetworkIdentity(identity));await inflight;
 assert.equal(controller.state.online,false);assert.equal(controller.state.identity,null,'late results must not restore stale online data');
 navigator.onLine=true;first.node.isConnected=false;second.node.isConnected=false;for(const tick of [...intervals.values()])tick();assert.equal(intervals.size,0);
});

test('network template escapes titles and identifies the Cloudflare destination', {skip:!vm.SourceTextModule},async()=>{
 const entry=new vm.SourceTextModule(readFileSync(new URL('../src/DameDast.Web/wwwroot/platform/damedast/components/network.js',import.meta.url),'utf8'));
 await entry.link(spec=>spec.includes('finance')?new vm.SyntheticModule(['escapeHtml'],function(){this.setExport('escapeHtml',value=>String(value).replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;'));}):spec.includes('workspace-icons')?new vm.SyntheticModule(['workspaceIcon'],function(){this.setExport('workspaceIcon',name=>`<i class="fi fi-rr-${name}"></i>`);}):new vm.SyntheticModule(['bilingual'],function(){this.setExport('bilingual',(en,fa)=>fa);}));await entry.evaluate();
 const markup=entry.namespace.default({widgetConfiguration:{title:'<script>alert(1)</script>'}});
 assert.doesNotMatch(markup,/network-label|network-bars|network-footer|آدرس IP عمومی/);assert.match(markup,/data-network-online/);
 assert.doesNotMatch(markup,/<script>/);assert.match(markup,/Cloudflare/);assert.match(markup,/data-network-copy disabled/);assert.match(markup,/data-network-ip dir="ltr">—/);
});
