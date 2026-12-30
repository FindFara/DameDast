import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { JSDOM } from 'jsdom';
import { parseHTML } from 'linkedom';
import { WorkspaceGrid } from '../src/DameDast.Web/wwwroot/platform/shared/workspace.js';
import { workspaceIcon } from '../src/DameDast.Web/wwwroot/platform/shared/workspace-icons.js';
import { financeShortcuts } from '../src/DameDast.Web/wwwroot/platform/dastpor/icons.js';

test('every companion widget uses the same icon in the board, selection list and selection heading', () => {
  const dom=new JSDOM('<html><body><dialog id="platform-dialog"></dialog></body></html>',{url:'http://localhost/'});
  const previous=Object.fromEntries(['document','window','FormData'].map(key=>[key,globalThis[key]]));
  Object.assign(globalThis,{document:dom.window.document,window:dom.window,FormData:dom.window.FormData});
  const dialog=document.querySelector('dialog');
  dialog.showModal=()=>{dialog.open=true;};
  dialog.close=()=>{dialog.open=false;dialog.dispatchEvent(new window.Event('close'));};
  try {
    for(const [product,module] of [['dastpor','DastPor'],['sarosamoon','SarOSamoon'],['sarzaboon','SarZaboon']]) {
      const source=readFileSync(new URL(`../src/Modules/DameDast.Modules.${module}/Widgets/${module}Widgets.cs`,import.meta.url),'utf8');
      const definitions=[...source.matchAll(/Define\("([^"]+)",\s*"([^"]+)",\s*"([^"]+)",\s*"([^"]+)"/g)].map(([,key,displayName,description,icon])=>({key:`${product}.${key}`,displayName,description,icon,defaultSize:{width:3,height:2},minimumSize:{width:1,height:1},maximumSize:{width:6,height:6}}));
      assert.ok(definitions.length>0);
      const grid=new WorkspaceGrid({icon:()=>{throw Error('Legacy icon renderer used');},save:async()=>{},render:()=>{},error:error=>{throw error;}});
      grid.addDialog({widgets:[]},definitions);
      for(const definition of definitions) {
        const expected=workspaceIcon(definition.icon);
        assert.notEqual(expected,workspaceIcon('unknown'),`Missing glyph for ${definition.key}`);
        const choice=dialog.querySelector(`[data-widget-key="${definition.key}"]`);
        assert.equal(choice.firstElementChild.outerHTML,expected,definition.key+' selection');
        choice.click();
        assert.equal(dialog.querySelector('.widget-choice-heading').firstElementChild.outerHTML,expected,definition.key+' heading');
        const item={id:definition.key,widgetKey:definition.key,width:3,height:2,positionX:0,positionY:0};
        const board=parseHTML(grid.markup({widgets:[item]},definitions,()=>'' )).document;
        const header=board.querySelector('.product-widget > header');
        if(header) assert.equal(header.firstElementChild.outerHTML,expected,definition.key+' board');
      }
      assert.equal(dialog.querySelector('.widget-library img, .widget-library svg'),null);
      dialog.close();
    }
  } finally {
    Object.assign(globalThis,previous);
    dom.window.close();
  }
});

test('finance shortcuts retain all eight destinations and the common icon family', () => {
  const pages=['transactions','accounts','installments','savings','budgets','assets','market','reports'];
  const {document}=parseHTML(financeShortcuts(pages));
  const links=[...document.querySelectorAll('.dastpor-shortcuts > a')];
  assert.deepEqual(links.map(link=>link.getAttribute('href')),pages.map(page=>'#'+page));
  for(const link of links) assert.equal(link.firstElementChild.outerHTML,workspaceIcon(link.getAttribute('href').slice(1)));
  assert.equal(document.querySelector('img,svg'),null);
  assert.equal(document.querySelector('.dastpor-shortcut-next').firstElementChild.outerHTML,workspaceIcon('chevronLeft'));
});
