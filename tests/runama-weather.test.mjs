import test from "node:test";
import assert from "node:assert/strict";
import { WeatherCache, fetchWeather, normalizeWeatherCity, weatherPage, weatherRequestUrl, parseWeather, weatherReading, weatherRefreshMs } from "../src/DameDast.Web/wwwroot/platform/damedast/weather.js";

const payload={location:{name_fa:"تهران",name_en:"Tehran",page:"/iran/tehran"},current:{temperature:0,weather_code:3,description_fa:"ابری",description_en:"Cloudy"},daily:[{temp_min:-2,temp_max:5}]};
test("city query uses only known HTTPS endpoint, metric units and required sections",async()=>{
 const city="  شیراز  ";
 assert.equal(normalizeWeatherCity(city),"شیراز");
 assert.equal(normalizeWeatherCity("https://example.com"),null);
 assert.equal(normalizeWeatherCity("<script>"),null);
 const url=new URL(weatherRequestUrl(city));
 assert.equal(url.origin,"https://weather.runama.com");
 assert.equal(url.pathname,"/api/weather.php");
 assert.equal(url.searchParams.get("q"),"شیراز");
 assert.equal(url.searchParams.get("include"),"current,daily");
 assert.equal(url.searchParams.get("units"),"metric");
 const data=await fetchWeather(city,async (href,options)=>{
  assert.equal(href,url.href);assert.equal(options.credentials,"omit");assert.equal(options.referrerPolicy,"no-referrer");
  assert.equal(options.redirect,"error");return Response.json(payload);
 });
 assert.equal(data.temperature,0);assert.equal(data.min,-2);assert.equal(data.max,5);
 assert.equal(data.page,"https://weather.runama.com/iran/tehran");
 assert.equal(weatherPage("https://bad.example/"),"https://weather.runama.com/");
 assert.equal(weatherPage("javascript:alert(1)"),"https://weather.runama.com/");
 assert.throws(()=>parseWeather({current:{temperature:null}}));
 assert.throws(()=>parseWeather({error:{code:"city_not_found"}}));
});
test("provider markup is escaped and unavailable data never becomes a fake temperature",()=>{
 const data=parseWeather({...payload,current:{...payload.current,description_fa:"<img src=x>",description_en:"<img src=x>"}});
 assert.match(weatherReading({status:"fresh",data}),/&lt;img/);
 assert.doesNotMatch(weatherReading({status:"fresh",data}),/<img/);
 const unavailable=weatherReading({status:"unavailable",data:null});
 assert.doesNotMatch(unavailable,/data-weather-temperature/);
 assert.match(unavailable,/data-weather-error/);
});
test("ten-minute cache deduplicates requests, keeps previous readings stale on failure, and respects backoff",async()=>{
 let time=0,calls=0,fail=false;
 const cache=new WeatherCache(async()=>{
  calls++;
  if(fail)return new Response("",{status:429,headers:{"Retry-After":"120"}});
  return Response.json(payload);
 },()=>time);
 const results=await Promise.all([cache.get("تهران"),cache.get("تهران")]);
 assert.equal(calls,1);
 assert.equal(results[0].status,"fresh");
 time=weatherRefreshMs-1;await cache.get("تهران");assert.equal(calls,1);
 time++;fail=true;
 const stale=await cache.get("تهران");
 assert.equal(stale.status,"stale");assert.equal(stale.data.temperature,0);
 time+=119999;await cache.get("تهران");assert.equal(calls,2);
 time++;fail=false;assert.equal((await cache.get("تهران")).status,"fresh");assert.equal(calls,3);
 const errorCache=new WeatherCache(async()=>new Response("",{status:404}));
 assert.deepEqual(await errorCache.get("ناشناخته"),{status:"city_not_found",data:null,fetchedAt:null});
});
