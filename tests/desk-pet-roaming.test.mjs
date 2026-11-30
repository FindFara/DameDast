import test from 'node:test';
import assert from 'node:assert/strict';
import {parseHTML} from 'linkedom';
import {DeskPetController,petRoamingBounds,stepRoamingPet} from '../src/DameDast.Web/wwwroot/desk-pet.js';
import {petSceneMarkup} from '../src/DameDast.Web/wwwroot/desk-pet-ui.js';
import {defaultWorkbench,standardWorkbench,deviceWorkbench,canPlace} from '../src/DameDast.Web/wwwroot/workbench.js';

test('Fandoghi can walk and run outside its home while remaining in the usable viewport',()=>{
 const bounds=petRoamingBounds(390,740,66,72),home={x:30,y:130};
 for(const sample of [.1,.8]){
  const original={mode:'idle',pause:0,x:30,y:130,phase:0},first=stepRoamingPet(original,home,bounds,.1,()=>sample);
  assert.equal(first.mode,sample<.3?'running':'walking');assert.notEqual(first.x,original.x);
  assert.deepEqual(original,{mode:'idle',pause:0,x:30,y:130,phase:0});
  let state=first;
  for(let i=0;i<500;i++){
   state=stepRoamingPet(state,home,bounds,.1,()=>sample);
   assert.ok(state.x>=bounds.minX&&state.x<=bounds.maxX);assert.ok(state.y>=bounds.minY&&state.y<=bounds.maxY);
  }
 }
 const tiny=petRoamingBounds(40,50);
 const state=stepRoamingPet({mode:'returning',x:1000,y:-100},home,tiny,.1);
 assert.ok(Number.isFinite(state.x)&&Number.isFinite(state.y));assert.equal(state.mode,'hidden');
});

test('returning reaches the home and remains hidden until explicitly called out',()=>{
 const home={x:30,y:150},bounds=petRoamingBounds(1363,900);
 let state={mode:'returning',x:1000,y:700,phase:0};
 for(let i=0;i<200&&state.mode!=='hidden';i++)state=stepRoamingPet(state,home,bounds,.1);
 assert.equal(state.mode,'hidden');assert.equal(state.x,home.x);assert.equal(state.y,home.y);
 assert.equal(stepRoamingPet(state,home,bounds,.1).mode,'hidden');
});

test('two-by-two pet homes shrink independently without moving neighboring cards or device placements',()=>{
 const layout=defaultWorkbench(),pet=layout.widgets.find(w=>w.type==='pet');
 assert.equal(pet.width,2);assert.equal(pet.height,2);
 // A legacy large pet can be reduced in place while unrelated positions stay exact.
 const neighbor=layout.widgets.find(w=>w.type==='notes');
 const legacy={...layout,rows:30,widgets:[{...pet,x:0,y:20,width:8,height:4},{...neighbor,x:10,y:20}],deviceLayouts:{phone:[{id:pet.id,x:0,y:100,width:8,height:4},{id:neighbor.id,x:0,y:110,width:8,height:4}]}};
 const converted=standardWorkbench(legacy);
 assert.deepEqual(converted.widgets[1],legacy.widgets[1]);assert.deepEqual(converted.deviceLayouts.phone[1],legacy.deviceLayouts.phone[1]);
 for(const device of ['desktop','phone','tablet']){
  const shown=deviceWorkbench(converted,device).widgets.find(w=>w.id===pet.id);
  assert.equal(shown.width,2);assert.equal(shown.height,2);
 }
 assert.deepEqual(standardWorkbench(converted),converted);
});

test('roaming portals are cleaned up and hidden state never crosses account scopes',t=>{
 const {document,window}=parseHTML('<html><body></body></html>');
 const names=['document','window','matchMedia','innerWidth','innerHeight','IntersectionObserver','requestAnimationFrame','cancelAnimationFrame'];
 const previous=Object.fromEntries(names.map(name=>[name,globalThis[name]]));
 Object.assign(globalThis,{document,window,innerWidth:390,innerHeight:740,matchMedia:()=>({matches:false,addEventListener(){}}),IntersectionObserver:class{observe(){}disconnect(){}},requestAnimationFrame:()=>1,cancelAnimationFrame(){}});
 t.after(()=>{for(const name of names)previous[name]===undefined?delete globalThis[name]:globalThis[name]=previous[name];});
 const controller=new DeskPetController();controller.homePosition=()=>({x:30,y:150});
 const root=()=>{const el=document.createElement('section');el.innerHTML=petSceneMarkup({id:'same-pet',options:{petStyle:'dog'}});el.querySelector('canvas').getContext=()=>null;document.body.append(el);return el;};
 controller.attach(root(),'google:alice');controller.states.get('same-pet').mode='hidden';
 controller.attach(root(),'google:alice');assert.equal(controller.states.get('same-pet').mode,'hidden');
 controller.attach(root(),'google:bob');assert.equal(controller.states.get('same-pet').mode,'idle');
 assert.equal(document.querySelectorAll('.desk-roaming-layer').length,1);
 assert.equal(document.querySelectorAll('.desk-roaming-layer .desk-pet-character').length,1);
 controller.attach(null,'google:bob');assert.equal(document.querySelector('.desk-roaming-layer'),null);
});
