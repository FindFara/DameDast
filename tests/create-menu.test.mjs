import test from 'node:test';
import assert from 'node:assert/strict';
import {parseHTML} from 'linkedom';
import {createLauncher, CreateMenuController} from '../src/DameDast.Web/wwwroot/create-menu.js';

test('launchers contain no shared transaction or note actions; contextual shortcuts belong only to their tabs',()=>{
  for(const page of ['overview','notes','tasks','transactions','assets','workbench','settings','learning']){
    const {document}=parseHTML(createLauncher(page));
    const kinds=[...document.querySelectorAll('[data-quick-create]')].map(button=>button.dataset.quickCreate);
    assert.deepEqual(kinds,['notes','overview'].includes(page)?['note']:page==='assets'?['connected-read']:[]);
    assert.equal(document.querySelector('.create-popup,.floating-actions-heading,.create-quick-grid'),null);
  }
});

test('contextual note and extension actions invoke their own callbacks and close the strip',context=>{
  const {document,window}=parseHTML('<html><body></body></html>');
  const previous={document:globalThis.document,window:globalThis.window};Object.assign(globalThis,{document,window});
  context.after(()=>Object.assign(globalThis,previous));
  const calls=[],controller=new CreateMenuController({create:kind=>calls.push(kind)});
  for(const [page,kind] of [['notes','note'],['assets','connected-read']]){
    document.body.innerHTML=createLauncher(page);document.querySelector('.create-launcher').hidden=false;
    const trigger=document.querySelector('[data-create-toggle]');
    controller.click({target:trigger});assert.equal(trigger.getAttribute('aria-expanded'),'true');
    controller.click({target:document.querySelector(`[data-quick-create="${kind}"]`)});
    assert.equal(trigger.getAttribute('aria-expanded'),'false');assert.equal(document.querySelector('.create-fan').hidden,true);
  }
  assert.deepEqual(calls,['note','connected-read']);
});
