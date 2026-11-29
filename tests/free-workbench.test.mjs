import test from 'node:test';
import assert from 'node:assert/strict';
import { standardWorkbench, moveWorkbenchWidget, resizeWorkbenchWidget, addWorkbenchWidget, deviceWorkbench, overlaps, MAX_DESK_ROWS } from '../src/DameDast.Web/wwwroot/workbench.js';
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
