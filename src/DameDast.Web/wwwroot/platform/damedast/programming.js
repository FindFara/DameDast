import { bilingual } from "../shared/text.js";
import { generateDeveloperUuids, generateRandomInteger, generatePassword, decodeDeveloperJwt } from "./programming-data.js";
const defaultActions={uuid:'uuid','random-number':'random-number',password:'password','jwt-decoder':'decode'};
const fields=[['source','value'],['minimum','value'],['maximum','value'],['length','value'],['numbers','checked'],['uppercase','checked'],['symbols','checked']];
const initial=()=>({source:'',minimum:'1',maximum:'100',length:'16',numbers:true,uppercase:true,symbols:false,output:'',message:'',error:false,copied:false});
export class ProgrammingTools {
 constructor(){this.states=new Map();}
 attach(root,scope) {
  if(this.scope!==scope){this.scope=scope;this.states.clear();}
  for(const node of root.querySelectorAll('[data-programming-widget]')) {
   if(node.closest('[inert],.widget-preview'))continue;
   const id=node.dataset.devId;if(!id)continue;
   if(!this.states.has(id))this.states.set(id,initial());
   const state=this.states.get(id);
   for(const [key,property] of fields){const field=node.querySelector(`[data-dev-${key}]`);if(field)field[property]=state[key];}
   this.paint(node,state);
   node.oninput=node.onchange=()=>{this.read(node,state);state.output='';state.message='';state.error=false;state.copied=false;this.paint(node,state);};
   node.onclick=event=>{const button=event.target.closest('[data-dev-action]');if(!button || !node.contains(button))return;event.preventDefault();event.stopPropagation();if(button.disabled || (button.dataset.devAction==='copy' && !state.output))return;this.run(button.dataset.devAction,node,state);};
   node.onkeydown=event=>{if((event.ctrlKey || event.metaKey) && event.key==='Enter' && !event.isComposing){event.preventDefault();this.run(defaultActions[node.dataset.programmingWidget],node,state);}};
  }
 }
 read(root,state){for(const [key,property] of fields){const field=root.querySelector(`[data-dev-${key}]`);if(field)state[key]=field[property];}}
 paint(root,state){
  if(!root.isConnected)return;
  const output=root.querySelector('[data-dev-output]');output.value=state.output;output.title=state.error?state.message:'';
  const status=root.querySelector('[data-dev-status]');status.textContent=state.message;status.dataset.error=String(state.error);
  const copy=root.querySelector('[data-dev-action="copy"]');copy.disabled=!state.output;copy.dataset.copied=String(state.copied);
  copy.title=state.copied?bilingual('Copied','کپی شد'):bilingual('Copy output','کپی خروجی');
  copy.setAttribute?.('aria-label',copy.title);
 }
 async run(action,root,state) {
  if(action==='copy' && !state.output)return;
  this.read(root,state);state.message='';state.error=false;state.copied=false;
  if(action==='copy') {
   const output=state.output,scope=this.scope,id=root.dataset.devId;
   const current=()=>this.scope===scope && this.states.get(id)===state && state.output===output;
   try{if(output){await navigator.clipboard.writeText(output);if(!current())return;state.copied=true;if(root.dataset.programmingWidget==='jwt-decoder')state.message=bilingual('Output copied','خروجی کپی شد');}}
   catch{if(!current())return;state.message=bilingual('Select the output to copy it','برای کپی، خروجی را انتخاب کن');state.error=true;}
   this.paint(root,state);return;
  }
  try {
   if(action==='uuid')state.output=generateDeveloperUuids(1);
   if(action==='random-number')state.output=String(generateRandomInteger(state.minimum,state.maximum));
   if(action==='password')state.output=generatePassword({length:state.length,numbers:state.numbers,uppercase:state.uppercase,symbols:state.symbols});
   if(action==='decode'){const value=decodeDeveloperJwt(state.source);state.output=`Header\n${value.header}\n\nPayload\n${value.payload}`;}
  } catch(error){state.output='';state.error=true;state.message=bilingual('Invalid input: ','ورودی نامعتبر: ')+String(error.message).slice(0,200);}
  this.paint(root,state);
 }
}
