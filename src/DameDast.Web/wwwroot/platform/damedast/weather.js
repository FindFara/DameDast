import { escapeHtml as esc } from "../../finance.js";
import { getLanguage, localizedNumber } from "../../i18n.js";
import { bilingual } from "../shared/text.js";

export const weatherOrigin="https://weather.runama.com";
export const defaultWeatherCity="تهران";
export const weatherRefreshMs=10*60*1000;

export function normalizeWeatherCity(value) {
 if(typeof value!=="string")return null;
 const city=value.normalize("NFC").trim().replace(/\s+/gu," ");
 return city.length>0 && city.length<=80 && /^[\p{L}\p{M}\p{N}\s.,'’\-\u200c]+$/u.test(city) && /\p{L}/u.test(city) ? city : null;
}
export function weatherRequestUrl(city) {
 const valid=normalizeWeatherCity(city);
 if(!valid)throw new Error("invalid_city");
 const url=new URL("/api/weather.php",weatherOrigin);
 url.search=new URLSearchParams({q:valid,include:"current,daily",days:"1",units:"metric"});
 return url.href;
}
const finite=value=>{const number=typeof value==="number" ? value : typeof value==="string" && value.trim() ? Number(value) : NaN;return Number.isFinite(number)?number:null;};
const description=value=>typeof value==="string" ? value.trim().slice(0,100) : "";
export function weatherPage(value) {
 try {
  const page=new URL(value,weatherOrigin);
  if(page.origin===weatherOrigin && !page.username && !page.password)return page.href;
 }catch{}
 return weatherOrigin+"/";
}
export function parseWeather(payload) {
 const current=payload?.current, temperature=finite(current?.temperature);
 if(payload?.error || temperature===null)throw new Error("weather_unavailable");
 const day=Array.isArray(payload.daily)?payload.daily[0]:null;
 const location=payload.location || {};
 return {
  temperature, code:finite(current.weather_code), night:current.is_day===false || current.is_day===0,
  descriptionFa:description(current.description_fa),descriptionEn:description(current.description_en),
  cityFa:description(location.name_fa || location.city_fa),cityEn:description(location.name_en || location.city_en),
  min:finite(day?.temp_min),max:finite(day?.temp_max),page:weatherPage(location.page || "/")
 };
}
function retryDelay(value) {
 const seconds=Number(value);
 return value && Number.isFinite(seconds) ? Math.max(60_000,Math.min(600_000,seconds*1000)) : 60_000;
}
export async function fetchWeather(city,request=fetch) {
 const response=await request(weatherRequestUrl(city),{
  method:"GET",mode:"cors",credentials:"omit",referrerPolicy:"no-referrer",redirect:"error",signal:AbortSignal.timeout(10000)
 });
 if(!response.ok){
  const error=new Error(response.status===404?"city_not_found":"weather_unavailable");
  error.retryMs=retryDelay(response.headers.get("Retry-After"));
  throw error;
 }
 return parseWeather(await response.json());
}

// One in-flight request per city, ten-minute freshness and a bounded retry delay.
export class WeatherCache {
 constructor(request=fetch,now=()=>Date.now()) {this.request=request;this.now=now;this.entries=new Map();}
 get(city) {
  const key=normalizeWeatherCity(city);
  if(!key)return Promise.resolve({status:"city_not_found",data:null});
  const old=this.entries.get(key);
  if(old?.pending)return old.pending;
  if(old && old.next>this.now())return Promise.resolve(old.result);
  const entry={result:old?.result || null,next:0,pending:null};
  this.entries.delete(key);this.entries.set(key,entry);
  if(this.entries.size>32){
   const evict=[...this.entries].find(([name,value])=>name!==key && !value.pending);
   if(evict)this.entries.delete(evict[0]);
  }
  entry.pending=fetchWeather(key,this.request).then(data=>{
   entry.result={status:"fresh",data,fetchedAt:this.now()};
   entry.next=this.now()+weatherRefreshMs;
   return entry.result;
  }).catch(error=>{
   entry.result={status:old?.result?.data?"stale":error.message==="city_not_found"?"city_not_found":"unavailable",
    data:old?.result?.data || null,fetchedAt:old?.result?.fetchedAt || null};
   entry.next=this.now()+(error.retryMs || 60_000);
   return entry.result;
  }).finally(()=>{entry.pending=null;});
  return entry.pending;
 }
}

function weatherSymbol(data) {
 const code=data.code;
 if(code===0)return data.night?"☾":"☀";
 if(code>=1 && code<=2)return data.night?"☁":"⛅";
 if(code===3 || code===45 || code===48)return "☁";
 if(code>=71 && code<=77 || code===85 || code===86)return "❄";
 if(code>=95)return "ϟ";
 if(code>=51 && code<=82)return "☂";
 return "☁";
}
export function weatherCityLabel(city) {
 return city===defaultWeatherCity ? bilingual("Tehran","تهران") : city;
}
export function weatherMarkup(city=defaultWeatherCity,preview=false) {
 city=normalizeWeatherCity(city) || defaultWeatherCity;
 return `<div class="desk-weather" data-weather-city="${esc(city)}">
  <button type="button" class="weather-city-button" data-desk-action="choose-weather-city" aria-label="${esc(bilingual("Choose weather city","انتخاب شهر آب‌وهوا"))}" title="${esc(bilingual("Choose weather city","انتخاب شهر آب‌وهوا"))}"><bdi dir="auto">${esc(weatherCityLabel(city))}</bdi><span aria-hidden="true">⌄</span></button>
  <div class="weather-reading" data-weather-reading role="status"><small>${bilingual(preview?"Current weather":"Loading weather…",preview?"وضعیت فعلی هوا":"دریافت آب‌وهوا…")}</small></div>
  <a class="weather-source" data-weather-source href="${weatherOrigin}/" target="_blank" rel="noopener noreferrer" title="${bilingual("Weather by Runama Weather","هواشناسی از رونماهوا")}">${bilingual("Weather by Runama","هواشناسی از رونماهوا")}</a>
 </div>`;
}
export function weatherReading(result) {
 const data=result.data;
 if(!data)return `<small data-weather-error>${bilingual(result.status==="city_not_found"?"City not found":"Weather unavailable",result.status==="city_not_found"?"شهر پیدا نشد":"آب‌وهوا در دسترس نیست")}</small>`;
 const fa=getLanguage()==="fa",label=(fa?data.descriptionFa:data.descriptionEn) || (fa?data.descriptionEn:data.descriptionFa);
 const temp=localizedNumber(Math.round(data.temperature));
 const range=data.min!==null&&data.max!==null ? `<small class="weather-range" title="${bilingual("Daily low / high","کمینه و بیشینه روز")}"><bdi>${localizedNumber(Math.round(data.min))}° · ${localizedNumber(Math.round(data.max))}°</bdi></small>` : "";
 return `<div class="weather-temperature"><span class="weather-symbol" aria-hidden="true">${weatherSymbol(data)}</span><strong data-weather-temperature><bdi>${temp}°</bdi></strong></div>
 ${label?`<small class="weather-description" title="${esc(label)}">${esc(label)}</small>`:""}${range}
 ${result.status==="stale"?`<small class="weather-stale">${bilingual("Last available","آخرین داده")}</small>`:""}`;
}
export class DeskWeather {
 constructor(){this.cache=new WeatherCache();}
 refresh(root) {
  for(const node of root.querySelectorAll(".product-widget [data-weather-city]")){
   if(node.closest("[inert]"))continue;
   const city=node.dataset.weatherCity;
   if(node.dataset.weatherPending==="true")continue;
   node.dataset.weatherPending="true";
   void this.cache.get(city).then(result=>{
    if(!node.isConnected || node.dataset.weatherCity!==city)return;
    const content=node.querySelector("[data-weather-reading]");
    const markup=weatherReading(result);
    if(node.__weatherMarkup!==markup){content.innerHTML=markup;node.__weatherMarkup=markup;}
    node.querySelector("[data-weather-source]").href=result.data?.page || weatherOrigin+"/";
    const resolved=getLanguage()==="fa" ? result.data?.cityFa : result.data?.cityEn;
    node.querySelector(".weather-city-button bdi").textContent=resolved || weatherCityLabel(city);
   }).finally(()=>{delete node.dataset.weatherPending;});
  }
 }
}
