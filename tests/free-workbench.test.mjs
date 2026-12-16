import test from 'node:test';
import assert from 'node:assert/strict';
import { standardWorkbench, moveWorkbenchWidget, resizeWorkbenchWidget, addWorkbenchWidget, deviceWorkbench, changeDeviceWorkbenchWidget, arrangeDeviceWorkbenchWidget, removeWorkbenchWidget, validateWorkbench, overlaps, MAX_DESK_ROWS } from '../src/DameDast.Web/wwwroot/workbench.js';
import { validateBackup } from '../src/DameDast.Web/wwwroot/backup.js';
const card=(x,y)=>({id:crypto.randomUUID(),type:'clock',x,y,width:4,height:3,background:null});
const fixture=()=>({version:3,columns:24,rows:24,background:null,widgets:[card(0,0),card(12,0),card(4,18)]});

test('moving a card into an empty area preserves gaps, neighbors and coordinates through reload and backup',()=>{
  const original=fixture(),before=structuredClone(original),id=original.widgets[0].id;
  const moved=moveWorkbenchWidget(original,id,16,9);
  assert.deepEqual(moved.widgets[0],{...before.widgets[0],x:16,y:9});
  assert.deepEqual(moved.widgets.slice(1),before.widgets.slice(1));
  assert.deepEqual(original,before);
  const reloaded=standardWorkbench(JSON.parse(JSON.stringify(moved)));
  assert.deepEqual(reloaded,moved);
  const backup={format:'damdast-v2',records:[{id:crypto.randomUUID(),kind:'workbench',data:reloaded}],canvases:[]};
  assert.deepEqual(validateBackup(JSON.parse(JSON.stringify(backup))).records[0].data,moved);
  assert.deepEqual(deviceWorkbench(reloaded,'desktop').widgets,moved.widgets);
});
test('resize, addition and removal leave every other card in its chosen place',()=>{
  const layout=fixture(),id=layout.widgets[0].id;
  const resized=resizeWorkbenchWidget(layout,id,6,4);
  assert.deepEqual(resized.widgets.slice(1),layout.widgets.slice(1));
  const left=resizeWorkbenchWidget(resized,layout.widgets[1].id,6,3,10);
  assert.equal(left.widgets[1].x,10);assert.equal(left.widgets[1].x+left.widgets[1].width,16);
  const added=addWorkbenchWidget(left,card(0,0));
  assert.deepEqual(added.widgets.slice(0,-1),left.widgets);
  assert.deepEqual(standardWorkbench({...added,widgets:added.widgets.slice(1)}).widgets,added.widgets.slice(1));
});
test('free placement rejects occupied cells and out-of-bounds data without changing the saved layout',()=>{
  const layout=fixture(),before=structuredClone(layout),id=layout.widgets[0].id;
  for(const [x,y] of [[12,0],[-1,0],[24,0],[1.5,0],[0,MAX_DESK_ROWS-2]])assert.throws(()=>moveWorkbenchWidget(layout,id,x,y));
  assert.throws(()=>resizeWorkbenchWidget(layout,id,16,3));
  assert.throws(()=>resizeWorkbenchWidget(layout,id,6,3,-2));
  assert.deepEqual(layout,before);
  const expanded=moveWorkbenchWidget(layout,id,0,30);assert.equal(expanded.rows,33);
});
test('narrow screens retain deliberate vertical space and every widget without overlaps',()=>{
  const layout=fixture();
  for(const device of ['phone','tablet']){
    const view=deviceWorkbench(layout,device);
    assert.equal(view.widgets.length,layout.widgets.length);
    assert.equal(view.widgets[2].y,18);
    for(const a of view.widgets){assert.ok(a.x>=0&&a.x+a.width<=view.columns);for(const b of view.widgets)if(a!==b)assert.equal(overlaps(a,b),false);}
  }
});

test('phone moves and resizes persist exactly in the visible grid and preserve desktop cards',()=>{
  const layout = fixture(), before = structuredClone(layout), id = layout.widgets[0].id;
  const moved = changeDeviceWorkbenchWidget(layout, 'phone', id, {x:0, y:8});
  const resized = changeDeviceWorkbenchWidget(moved, 'phone', id, {width:3, height:4, x:1});
  assert.deepEqual(resized.widgets, before.widgets);
  assert.deepEqual(layout, before);
  const restored = standardWorkbench(JSON.parse(JSON.stringify(resized)));
  const phone = deviceWorkbench(restored, 'phone');
  assert.deepEqual(phone.widgets.find(w=>w.id===id), {...before.widgets[0], x:1, y:8, width:3, height:4});
  assert.deepEqual(deviceWorkbench(restored, 'desktop').widgets, before.widgets);
  assert.deepEqual(deviceWorkbench(restored, 'tablet').widgets, deviceWorkbench(before, 'tablet').widgets);
  const backup={format:'damdast-v2',records:[{id:crypto.randomUUID(),kind:'workbench',data:restored}],canvases:[]};
  assert.deepEqual(validateBackup(JSON.parse(JSON.stringify(backup))).records[0].data.deviceLayouts, restored.deviceLayouts);
});

test('phone resizing starts from the clamped footprint; visible collisions and invalid overrides are rejected',()=>{
  const layout = {version:3,columns:24,rows:12,background:null,widgets:[{...card(0,0),width:16},{...card(16,0),width:8}]};
  const id = layout.widgets[0].id;
  const phone = deviceWorkbench(layout, 'phone');
  assert.equal(phone.widgets[0].width,8);
  const next = changeDeviceWorkbenchWidget(layout,'phone',id,{width:7,height:2});
  assert.equal(deviceWorkbench(next,'phone').widgets[0].width,7);
  assert.equal(next.widgets[0].width,16);
  const neighbor = phone.widgets[1];
  assert.throws(()=>changeDeviceWorkbenchWidget(layout,'phone',id,{x:neighbor.x,y:neighbor.y}));
  for(const position of [{x:-1},{x:1},{y:2592},{width:9},{height:13},{x:0.5}])
    assert.throws(()=>changeDeviceWorkbenchWidget(layout,'phone',id,position));
  assert.throws(()=>validateWorkbench({...layout,deviceLayouts:{phone:[{id:crypto.randomUUID(),x:0,y:0,width:1,height:1}]}}));
  const removed = removeWorkbenchWidget(next,id);
  assert.equal(removed.deviceLayouts.phone.some(p=>p.id===id),false);
  const added = addWorkbenchWidget(next,card(0,0));
  assert.equal(deviceWorkbench(added,'phone').widgets.length,3);
  for(const a of deviceWorkbench(added,'phone').widgets)for(const b of deviceWorkbench(added,'phone').widgets)if(a.id!==b.id)assert.equal(overlaps(a,b),false);
});


test("grid editing displaces intersecting cards and preserves unrelated cards and other device layouts", () => {
  const layout = fixture();
  const [moved, displaced, stationary] = layout.widgets;
  const next = arrangeDeviceWorkbenchWidget(layout, "desktop", moved.id, { x: displaced.x, y: displaced.y });
  const result = next.widgets;
  assert.equal(result[0].x, displaced.x);
  assert.equal(result[0].y, displaced.y);
  assert.equal(overlaps(result[0], result[1]), false);
  assert.equal(result[1].id, displaced.id);
  assert.deepEqual(result[2], stationary);
  assert.deepEqual(layout.widgets[1], displaced);

  const phone = deviceWorkbench(layout, "phone");
  const target = phone.widgets[1];
  const arranged = arrangeDeviceWorkbenchWidget(layout, "phone", moved.id, { x: target.x, y: target.y });
  assert.deepEqual(arranged.widgets, layout.widgets);
  const local = deviceWorkbench(arranged, "phone").widgets;
  assert.equal(local[0].x, target.x);
  assert.equal(local[0].y, target.y);
  assert.equal(overlaps(local[0], local[1]), false);
});
