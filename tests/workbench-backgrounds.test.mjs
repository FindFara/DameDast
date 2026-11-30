import test from 'node:test';
import assert from 'node:assert/strict';
import {parseHTML} from 'linkedom';
import {defaultWorkbench,changeWorkbenchAppearance,changeDeviceWorkbenchWidget,deviceWorkbench,standardWorkbench,validateWorkbench,deskBackgrounds} from '../src/DameDast.Web/wwwroot/workbench.js';
import {workbenchPage,widgetSettings,addWidgetFields} from '../src/DameDast.Web/wwwroot/workbench-ui.js';
import {icon} from '../src/DameDast.Web/wwwroot/ui.js';

test('each background survives layout upgrades, device moves and content edits without changing neighbors',()=>{
  const layout=defaultWorkbench(), widget=layout.widgets.find(w=>w.type==='notes');
  widget.background='#abcdef';widget.referenceId=crypto.randomUUID();widget.devices={phone:true,tablet:true,desktop:true};
  const positioned=changeDeviceWorkbenchWidget(layout,'phone',widget.id,{x:0,y:100});
  const original=structuredClone(positioned);
  for(const artwork of deskBackgrounds){
    const selected=changeWorkbenchAppearance(positioned,widget.id,artwork.id);
    assert.deepEqual(selected.deviceLayouts,original.deviceLayouts);
    assert.deepEqual(selected.widgets.filter(w=>w.id!==widget.id),original.widgets.filter(w=>w.id!==widget.id));
    const restored=standardWorkbench(JSON.parse(JSON.stringify(selected)));
    for(const device of ['phone','tablet','desktop']){
      const actual=deviceWorkbench(restored,device).widgets.find(w=>w.id===widget.id);
      assert.equal(actual.backgroundArtwork,artwork.id);assert.equal(actual.referenceId,widget.referenceId);
      assert.equal(actual.background,'#abcdef');assert.deepEqual(actual.devices,widget.devices);
    }
    const html=workbenchPage({records:[{kind:'workbench',data:restored}],now:'2026-11-30T12:00:00Z',space:'guest',connectedSnapshots:[]},icon);
    const {document}=parseHTML(html),card=document.querySelector(`[data-desk-id="${widget.id}"]`);
    assert.match(card.getAttribute('style'),new RegExp(artwork.image.replaceAll('.','\\.')));
    assert.ok(card.classList.contains('desk-artwork'));
    assert.equal(changeWorkbenchAppearance(selected,widget.id,null).widgets.find(w=>w.id===widget.id).backgroundArtwork,null);
  }
  assert.deepEqual(positioned,original);
});

test('picker exposes five local artwork choices plus reset; unknown paths never enter saved data',()=>{
  const layout=defaultWorkbench();
  for(const fields of [widgetSettings(layout.widgets[0],{records:[]}),addWidgetFields(icon)]){
    const {document}=parseHTML(fields),choices=[...document.querySelectorAll('[name="backgroundArtwork"]')];
    assert.deepEqual(choices.map(e=>e.value),['','gold','portfo','funds','smart','gray']);
    assert.equal(choices.filter(e=>e.hasAttribute('checked')).length,1);
  }
  for(const value of ['https://bad.test/x.webp','url(x)','../card-gray.webp','GRAY',{},42]){
    assert.throws(()=>changeWorkbenchAppearance(layout,layout.widgets[0].id,value));
    assert.throws(()=>validateWorkbench({...layout,widgets:[{...layout.widgets[0],backgroundArtwork:value}]}));
  }
  assert.throws(()=>changeWorkbenchAppearance(layout,crypto.randomUUID(),'gold'));
});
