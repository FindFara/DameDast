import test from 'node:test';
import assert from 'node:assert/strict';
import {IDBFactory} from 'fake-indexeddb';
import {accountSpace,setAccountScope} from '../src/DameDast.Web/wwwroot/account-scope.js';
import {defaultWorkbench,changeDeviceWorkbenchWidget,changeWorkbenchAppearance,WORKBENCH_ID} from '../src/DameDast.Web/wwwroot/workbench.js';
import {WorkbenchController} from '../src/DameDast.Web/wwwroot/workbench-controller.js';
import {preferences,savePreferences} from '../src/DameDast.Web/wwwroot/preferences.js';
import {loadSpace,saveSpace} from '../src/DameDast.Web/wwwroot/store.js';

const alice={authenticated:true,userId:'alice'},bob={authenticated:true,userId:'bob'};
test('two accounts keep separate placements, artwork and offline mutations even with the same workbench ID',async t=>{
  const old={indexedDB:globalThis.indexedDB,localStorage:globalThis.localStorage};
  const values=new Map();Object.assign(globalThis,{indexedDB:new IDBFactory(),localStorage:{getItem:k=>values.get(k)||null,setItem:(k,v)=>values.set(k,v)}});
  t.after(()=>{Object.assign(globalThis,old);setAccountScope(null);});
  const states=[];
  for(const [session,row,artwork] of [[alice,100,'portfo'],[bob,120,'gray']]){
    setAccountScope(session);
    const desk=defaultWorkbench(),id=desk.widgets[0].id;
    const placed=changeDeviceWorkbenchWidget(desk,'phone',id,{x:0,y:row,width:7,height:3});
    const data=changeWorkbenchAppearance(placed,id,artwork);
    const state={snapshot:{revision:1,records:[{id:WORKBENCH_ID,kind:'workbench',version:1,data}]},pending:[{operationId:crypto.randomUUID(),id:WORKBENCH_ID,kind:'workbench',expectedVersion:1,data}]};
    states.push(state);await saveSpace(accountSpace(session),state);
    savePreferences({workbenchEditing:session===alice});
  }
  for(const [session,expected] of [[alice,states[0]],[bob,states[1]],[alice,states[0]]]){
    setAccountScope(session);assert.deepEqual(await loadSpace(accountSpace(session)),expected);
    assert.equal(preferences().workbenchEditing,session===alice);
  }
  setAccountScope(null);assert.deepEqual((await loadSpace('guest')).snapshot.records,[]);
  assert.equal(preferences().workbenchEditing,false);
});

test('a workbench edit started in another account cannot reach the save callback',async()=>{
  const controller=Object.create(WorkbenchController.prototype),layout=defaultWorkbench();
  const calls=[];let active='google:bob';
  controller.callbacks={context:()=>({space:active}),save:async(data,base)=>calls.push({data,space:base.space}),refresh(){}};
  await assert.rejects(()=>controller.save(layout,{space:'google:alice'}),/Reopen the form/);
  assert.equal(calls.length,0);
  active='google:alice';await controller.save(layout,{space:active});assert.equal(calls.length,1);
  assert.equal(calls[0].space,'google:alice');assert.equal(controller.saving,false);
});
