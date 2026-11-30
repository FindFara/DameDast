import test from 'node:test';
import assert from 'node:assert/strict';
import {parseHTML} from 'linkedom';
import {WorkbenchController} from '../src/DameDast.Web/wwwroot/workbench-controller.js';
import {defaultWorkbench,deviceWorkbench,WORKBENCH_ID} from '../src/DameDast.Web/wwwroot/workbench.js';

test('touch movement saves phone coordinates and a cancelled gesture never saves',async context=>{
  const layout=defaultWorkbench(), widget=layout.widgets[0];
  const {document}=parseHTML(`<html><body><div id="desk-board" data-device="phone"><article class="desk-card" data-desk-id="${widget.id}"><button data-desk-drag="${widget.id}"></button></article></div></body></html>`);
  const previous={document:globalThis.document,window:globalThis.window,getComputedStyle:globalThis.getComputedStyle,cancelAnimationFrame:globalThis.cancelAnimationFrame};
  Object.assign(globalThis,{document,window:{scrollY:0},getComputedStyle:()=>({columnGap:'8',gridTemplateRows:'40px'}),cancelAnimationFrame:()=>{}});
  context.after(()=>Object.assign(globalThis,previous));
  const board=document.querySelector('#desk-board'),handle=board.querySelector('button');
  Object.defineProperty(board,'clientWidth',{value:312});
  handle.setPointerCapture=()=>{};handle.hasPointerCapture=()=>false;
  const controller=Object.create(WorkbenchController.prototype),saved=[];
  controller.board=board;controller.editing=true;controller.autoScroll=()=>{};
  controller.callbacks={context:()=>({space:'guest',records:[{id:WORKBENCH_ID,kind:'workbench',version:1,data:layout}]}),save:async data=>saved.push(data),refresh(){},error:error=>{throw error;}};
  const event=(target,fields={})=>({target,button:0,pointerType:'touch',pointerId:1,clientX:20,clientY:20,preventDefault(){},...fields});
  controller.startPointer(event(handle));
  // Drop beyond every existing phone card, a valid visible empty position.
  const row=deviceWorkbench(layout,'phone').rows+2;
  controller.movePointer(event(handle,{clientY:20+row*48}));
  await controller.finishPointer(event(handle));
  assert.equal(saved.length,1);
  const phone=deviceWorkbench(saved[0],'phone').widgets.find(w=>w.id===widget.id);
  assert.equal(phone.y,row);assert.equal(phone.x,0);assert.equal(phone.width,8);
  assert.deepEqual(saved[0].widgets,layout.widgets);
  controller.startPointer(event(handle));controller.movePointer(event(handle,{clientY:20+row*48}));controller.cancelPointer();
  await controller.finishPointer(event(handle));assert.equal(saved.length,1);
});
