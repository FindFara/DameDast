export const networkPingUrl = "https://speed.cloudflare.com/__down?bytes=0";
export const networkIdentityUrl = "/api/platform/network/identity";
export const networkIpFallbackUrl = "https://api64.ipify.org?format=json";

export function validPublicIp(value) {
 if(typeof value!=="string" || value.length>45)return false;
 if(/^(?:\d{1,3}\.){3}\d{1,3}$/.test(value))return value.split('.').every(part=>Number(part)<=255);
 if(!/^[a-f\d:.]+$/i.test(value) || !value.includes(':'))return false;
 try { return new URL(`http://[${value}]/`).hostname.startsWith('['); } catch { return false; }
}
const text=value=>typeof value==="string" ? value.replace(/[\x00-\x1f\x7f\u202a-\u202e\u2066-\u2069]/g,"").trim().slice(0,120) : "";
export function normalizeNetworkIdentity(value) {
 const address=value?.query || value?.ip;
 if(!value || value.error || (value.status && value.status!=="success") || !validPublicIp(address))return null;
 const ip=address.includes(':') ? new URL(`http://[${address}]/`).hostname.slice(1,-1) : address.split('.').map(Number).join('.');
 const code=text(value.countryCode).toUpperCase();
 return {ip,country:/^[A-Z]{2}$/.test(code) ? code : "",countryName:text(value.country),organization:text(value.org) || text(value.isp),city:text(value.city)};
}
export function networkQuality(latency,online=true) {
 if(!online)return "offline";
 if(!Number.isFinite(latency) || latency<0)return "unknown";
 return latency<=80 ? "excellent" : latency<=150 ? "good" : latency<=300 ? "fair" : "slow";
}
async function request(fetcher,url,signal,timeout=5000,json=false) {
 const controller=new AbortController(),abort=()=>controller.abort();
 if(signal?.aborted)controller.abort();
 signal?.addEventListener('abort',abort,{once:true});
 const timer=setTimeout(abort,timeout);
 try {
  const response=await fetcher(url,{method:"GET",cache:"no-store",credentials:"omit",referrerPolicy:"no-referrer",signal:controller.signal});
  return json ? {response,data:await response.json()} : response;
 }
 finally {clearTimeout(timer);signal?.removeEventListener('abort',abort);}
}
export async function fetchNetworkIdentity(fetcher=fetch,signal) {
 try {
  const {response,data}=await request(fetcher,networkIdentityUrl,signal,8000,true);
  if(!response.ok)throw Error("Identity unavailable");
  if(signal?.aborted)return null;
  const identity=normalizeNetworkIdentity(data);
  if(identity)return identity;
 } catch { if(signal?.aborted)return null; }
 if(signal?.aborted)return null;
 try {
  const {response,data}=await request(fetcher,networkIpFallbackUrl,signal,5000,true);
  const fallback=response.ok ? normalizeNetworkIdentity(data) : null;
  if(!fallback || signal?.aborted)return null;
  // Local/private app connections need a browser-observed public address first.
  try {
   const lookup=await request(fetcher,`${networkIdentityUrl}?ip=${encodeURIComponent(fallback.ip)}`,signal,8000,true);
   const identity=lookup.response.ok ? normalizeNetworkIdentity(lookup.data) : null;
   if(!signal?.aborted && identity?.ip===fallback.ip)return identity;
  } catch {}
  return signal?.aborted ? null : fallback;
 } catch { return null; }
}
export async function measureNetworkLatency(fetcher=fetch,now=()=>performance.now(),signal) {
 const samples=[];
 for(let i=0;i<3 && !signal?.aborted;i++) {
  try {
   const start=now(),response=await request(fetcher,`${networkPingUrl}&sample=${Date.now()}-${i}`,signal,4000);
   // Measure only a successful zero-byte Cloudflare response; never opaque errors.
   if(response.ok && response.status===200)samples.push(Math.max(0,now()-start));
  } catch {}
 }
 if(!samples.length)return null;
 samples.sort((a,b)=>a-b);
 const middle=Math.floor(samples.length/2);
 return Math.round(samples.length%2 ? samples[middle] : (samples[middle-1]+samples[middle])/2);
}
