export const maximumToolInput = 200000;
const inputText=value=>{if(typeof value!=="string" || value.length>maximumToolInput)throw Error("Input is too large.");return value.trim();};
// Validate JSON but format its original lexemes so large integers and duplicate keys survive.
function formatJwtJson(value) {
 const source=inputText(value);JSON.parse(source);
 const tokens=source.match(/"(?:[^"\\]|\\.)*"|[{}\[\],:]|true|false|null|-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?/g);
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
 return formatJwtJson(decoded);
}
export function decodeDeveloperJwt(value) {
 const parts=inputText(value).split('.');
 if(parts.length!==3 || !/^[A-Za-z0-9_-]*$/.test(parts[2]))throw Error('Enter a three-part JWT; encrypted JWE tokens are not supported.');
 return {header:jwtPart(parts[0]),payload:jwtPart(parts[1])};
}

const integerBound=value=>{
 if(typeof value==='string' && !value.trim())throw Error('Enter both range limits.');
 if(!['number','string'].includes(typeof value))throw Error('Use whole numbers.');
 const number=Number(value);
 if(!Number.isSafeInteger(number))throw Error('Use safe whole numbers.');
 return number;
};
// Rejection sampling avoids modulo bias, including across negative and large ranges.
export function generateRandomInteger(minimum,maximum,provider=globalThis.crypto) {
 const min=integerBound(minimum),max=integerBound(maximum);
 if(min>max)throw Error('The minimum must not exceed the maximum.');
 if(!provider?.getRandomValues)throw Error('Secure random generation is unavailable.');
 const span=BigInt(max)-BigInt(min)+1n,space=1n<<64n,limit=space-space%span;
 const words=new Uint32Array(2);let sample;
 do {provider.getRandomValues(words);sample=(BigInt(words[0])<<32n)|BigInt(words[1]);}while(sample>=limit);
 return Number(BigInt(min)+sample%span);
}
const lowercase='abcdefghijklmnopqrstuvwxyz',uppercase='ABCDEFGHIJKLMNOPQRSTUVWXYZ',digits='0123456789',symbols='!@#$%^&*()-_=+[]{};:,.?';
export function generatePassword({length=16,numbers=true,uppercase:useUppercase=true,symbols:useSymbols=false}={},provider=globalThis.crypto) {
 const size=integerBound(length);
 if(size<4 || size>128)throw Error('Choose a length from 4 to 128.');
 const groups=[lowercase,...(numbers?[digits]:[]),...(useUppercase?[uppercase]:[]),...(useSymbols?[symbols]:[])];
 const pick=text=>text[generateRandomInteger(0,text.length-1,provider)],characters=groups.map(pick),alphabet=groups.join('');
 while(characters.length<size)characters.push(pick(alphabet));
 for(let index=characters.length-1;index>0;index--){const other=generateRandomInteger(0,index,provider);[characters[index],characters[other]]=[characters[other],characters[index]];}
 return characters.join('');
}
