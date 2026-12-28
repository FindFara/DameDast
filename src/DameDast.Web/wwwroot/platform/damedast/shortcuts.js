import { bilingual } from "../shared/text.js";
export const bookmarkPresets=Object.freeze([
 {id:"telegram",name:"Telegram",fa:"تلگرام",url:"https://web.telegram.org/",hosts:["web.telegram.org","telegram.org","t.me"]},
 {id:"instagram",name:"Instagram",fa:"اینستاگرام",url:"https://www.instagram.com/",hosts:["instagram.com","www.instagram.com"]},
 {id:"notion",name:"Notion",fa:"نوشن",url:"https://www.notion.so/",hosts:["notion.so","www.notion.so","notion.com","www.notion.com"]},
 {id:"chatgpt",name:"ChatGPT",fa:"چت‌جی‌پی‌تی",url:"https://chatgpt.com/",hosts:["chatgpt.com","chat.openai.com"]},
 {id:"claude",name:"Claude",fa:"کلود",url:"https://claude.ai/",hosts:["claude.ai"]},
 {id:"snapp",name:"Snapp",fa:"اسنپ",url:"https://app.snapp.taxi/",hosts:["app.snapp.taxi","snapp.ir","www.snapp.ir"]},
 {id:"digikala",name:"Digikala",fa:"دیجی‌کالا",url:"https://www.digikala.com/",hosts:["digikala.com","www.digikala.com"]},
 {id:"pinterest",name:"Pinterest",fa:"پینترست",url:"https://www.pinterest.com/",hosts:["pinterest.com","www.pinterest.com","pin.it"]}
].map(item=>Object.freeze({...item,icon:"/icons/shortcuts/"+item.id+(item.id==="snapp"?".png":".svg")})));
export function bookmarkIcon(url){
 try{const parsed=new URL(url);if(!["http:","https:"].includes(parsed.protocol) || parsed.username || parsed.password)return null;return bookmarkPresets.find(item=>item.hosts.includes(parsed.hostname))?.icon || null;}catch{return null;}
}
export function bookmarkMark(url){
 const icon=bookmarkIcon(url) || "/icons/icons8-bookmark.svg";
 return `<img${icon==="/icons/icons8-bookmark.svg" ? ' class="bookmark-default-artwork"' : ""} src="${icon}" alt="" aria-hidden="true" width="32" height="32" decoding="async">`;
}
export function bookmarkChoices(saved=[]){
 const choices=bookmarkPresets.map(item=>({title:bilingual(item.name,item.fa),url:item.url}));
 for(const row of saved){
  try{const parsed=new URL(row.data.url);if(["http:","https:"].includes(parsed.protocol) && !parsed.username && !parsed.password && !choices.some(item=>item.url===parsed.href))choices.push({title:row.data.title || parsed.hostname,url:parsed.href});}catch{}
 }
 return choices;
}
