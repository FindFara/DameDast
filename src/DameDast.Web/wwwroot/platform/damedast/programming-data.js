export const maximumToolInput = 200000;
const inputText=value=>{if(typeof value!=="string" || value.length>maximumToolInput)throw Error("Input is too large.");return value.trim();};
// Validate JSON but format its original lexemes so large integers and duplicate keys survive.
export function formatDeveloperJson(value,compact=false) {
 const source=inputText(value);JSON.parse(source);
 const tokens=source.match(/"(?:[^"\\]|\\.)*"|[{}\[\],:]|true|false|null|-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?/g);
 if(compact)return tokens.join('');
 let depth=0,output='';const newline=()=> '\n'+'  '.repeat(depth);
 for(let i=0;i<tokens.length;i++) {
  const token=tokens[i],previous=tokens[i-1],next=tokens[i+1];
  if(token==='{' || token==='[') {
   output+=token;
   if(next!==(token==='{'?'}':']')){if(++depth>200)throw Error('JSON nesting is too deep.');output+=newline();}
  } else if(token==='}' || token===']') {
   if(previous!==(token==='}'?'{':'[')){depth--;output+=newline();}output+=token;
  } else if(token===',')output+=','+newline();
  else if(token===':')output+=': ';
  else output+=token;
 }
 return output;
}
export function timestampDetails(value,unit='seconds') {
 const source=inputText(value);let milliseconds;
 if(unit==='seconds' && /^-?\d+(?:\.\d{1,3})?$/.test(source)) {
  const negative=source.startsWith('-'),[whole,fraction='']=source.replace(/^-/,'').split('.');
  milliseconds=(BigInt(whole)*1000n+BigInt(fraction.padEnd(3,'0')))*(negative?-1n:1n);
 } else if(unit==='milliseconds' && /^-?\d+$/.test(source))milliseconds=BigInt(source);
 else throw Error('Enter a Unix timestamp with the selected unit.');
 if(milliseconds < -8640000000000000n || milliseconds > 8640000000000000n)throw Error('Date is outside the supported range.');
 const date=new Date(Number(milliseconds));
 return {iso:date.toISOString(),local:date.toString(),seconds:Number(milliseconds)/1000,milliseconds:Number(milliseconds)};
}
export function dateTimestampDetails(value) {
 const source=inputText(value);
 if(!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2}(?:\.\d{1,3})?)?$/.test(source))throw Error('Choose a local date and time.');
 const [datePart,timePart]=source.split('T'),[year,month,day]=datePart.split('-').map(Number),[hour,minute,seconds='0']=timePart.split(':');
 const leap=year%4===0 && (year%100!==0 || year%400===0),days=[31,leap?29:28,31,30,31,30,31,31,30,31,30,31];
 if(month<1 || month>12 || day<1 || day>days[month-1] || Number(hour)>23 || Number(minute)>59 || Number(seconds)>=60)throw Error('Invalid date.');
 const date=new Date(source);if(!Number.isFinite(date.getTime()))throw Error('Invalid date.');
 return timestampDetails(String(date.getTime()),'milliseconds');
}
export function generateDeveloperUuids(count=1,provider=globalThis.crypto) {
 if(!Number.isInteger(count) || count<1 || count>20)throw Error('Choose between 1 and 20 UUIDs.');
 if(!provider?.randomUUID && !provider?.getRandomValues)throw Error('Secure UUID generation is unavailable.');
 return Array.from({length:count},()=>{
  if(provider.randomUUID)return provider.randomUUID();
  const bytes=provider.getRandomValues(new Uint8Array(16));bytes[6]=(bytes[6]&15)|64;bytes[8]=(bytes[8]&63)|128;
  const hex=[...bytes].map(value=>value.toString(16).padStart(2,'0')).join('');
  return `${hex.slice(0,8)}-${hex.slice(8,12)}-${hex.slice(12,16)}-${hex.slice(16,20)}-${hex.slice(20)}`;
 }).join('\n');
}
function jwtPart(value) {
 if(!/^[A-Za-z0-9_-]+$/.test(value) || value.length%4===1)throw Error('Invalid JWT encoding.');
 const binary=atob(value.replaceAll('-','+').replaceAll('_','/').padEnd(Math.ceil(value.length/4)*4,'='));
 const decoded=new TextDecoder('utf-8',{fatal:true}).decode(Uint8Array.from(binary,char=>char.charCodeAt(0)));
 const parsed=JSON.parse(decoded);if(!parsed || typeof parsed!=='object' || Array.isArray(parsed))throw Error('JWT parts must be JSON objects.');
 return formatDeveloperJson(decoded);
}
export function decodeDeveloperJwt(value) {
 const parts=inputText(value).split('.');
 if(parts.length!==3 || !/^[A-Za-z0-9_-]*$/.test(parts[2]))throw Error('Enter a three-part JWT; encrypted JWE tokens are not supported.');
 return {header:jwtPart(parts[0]),payload:jwtPart(parts[1])};
}
