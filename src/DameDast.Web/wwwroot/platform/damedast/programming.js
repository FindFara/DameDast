import { bilingual } from "../shared/text.js";
import { formatDeveloperJson, timestampDetails, dateTimestampDetails, generateDeveloperUuids, decodeDeveloperJwt } from "./programming-data.js";
const defaultActions={'json-formatter':'format',timestamp:'convert',uuid:'uuid','jwt-decoder':'decode'};
const timestampOutput=value=>`UTC: ${value.iso}\nLocal: ${value.local}\nUnix seconds: ${value.seconds}\nUnix milliseconds: ${value.milliseconds}`;
export class ProgrammingTools {
 constructor(){this.states=new Map();}
 attach(root,scope) {
  if(this.scope!==scope){this.scope=scope;this.states.clear();}
  for(const node of root.querySelectorAll('[data-programming-widget]')) {
   if(node.closest('[inert],.widget-preview'))continue;
   const id=node.dataset.devId;if(!id)continue;
   if(!this.states.has(id))this.states.set(id,{source:'',unit:'seconds',date:'',count:'1',output:'',message:'',error:false});
   const state=this.states.get(id);
   for(const [selector,key] of [['[data-dev-source]','source'],['[data-dev-unit]','unit'],['[data-dev-date]','date'],['[data-dev-count]','count']]){const field=node.querySelector(selector);if(field)field.value=state[key];}
   this.paint(node,state);
   node.oninput=node.onchange=()=>{this.read(node,state);state.output='';state.message='';state.error=false;this.paint(node,state);};
   node.onclick=event=>{const button=event.target.closest('[data-dev-action]');if(!button || !node.contains(button))return;event.preventDefault();this.run(button.dataset.devAction,node,state);};
   node.onkeydown=event=>{if((event.ctrlKey || event.metaKey) && event.key==='Enter' && !event.isComposing){event.preventDefault();this.run(defaultActions[node.dataset.programmingWidget],node,state);}};
  }
 }
 read(root,state){for(const [selector,key] of [['[data-dev-source]','source'],['[data-dev-unit]','unit'],['[data-dev-date]','date'],['[data-dev-count]','count']]){const field=root.querySelector(selector);if(field)state[key]=field.value;}}
 paint(root,state){
  if(!root.isConnected)return;
  root.querySelector('[data-dev-output]').value=state.output;
  const status=root.querySelector('[data-dev-status]');status.textContent=state.message;status.dataset.error=String(state.error);
  root.querySelector('[data-dev-action="copy"]').disabled=!state.output;
 }
 async run(action,root,state) {
  this.read(root,state);state.message='';state.error=false;
  if(action==='copy') {
   try{if(state.output){await navigator.clipboard.writeText(state.output);state.message=bilingual('Output copied','خروجی کپی شد');}}
   catch{state.message=bilingual('Select the output to copy it','برای کپی، خروجی را انتخاب کن');state.error=true;}
   this.paint(root,state);return;
  }
  try {
   if(action==='format' || action==='minify')state.output=formatDeveloperJson(state.source,action==='minify');
   if(action==='convert')state.output=timestampOutput(timestampDetails(state.source,state.unit));
   if(action==='from-date' || action==='now') {
    const details=action==='now'?timestampDetails(String(Date.now()),'milliseconds'):dateTimestampDetails(state.date);
    state.source=String(state.unit==='seconds'?details.seconds:details.milliseconds);root.querySelector('[data-dev-source]').value=state.source;state.output=timestampOutput(details);
   }
   if(action==='uuid')state.output=generateDeveloperUuids(Number(state.count));
   if(action==='decode'){const value=decodeDeveloperJwt(state.source);state.output=`Header\n${value.header}\n\nPayload\n${value.payload}`;}
  } catch(error){state.output='';state.error=true;state.message=bilingual('Invalid input: ','ورودی نامعتبر: ')+String(error.message).slice(0,200);}
  this.paint(root,state);
 }
}
