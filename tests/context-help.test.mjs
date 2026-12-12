import test from 'node:test';
import assert from 'node:assert/strict';
import {parseHTML} from 'linkedom';
import {contextHelp,installContextHelp,helpPosition} from '../src/DameDast.Web/wwwroot/context-help.js';
import {setLanguage} from '../src/DameDast.Web/wwwroot/i18n.js';
import {info} from '../src/DameDast.Web/wwwroot/settings-ui.js';
import {renderPage} from '../src/DameDast.Web/wwwroot/ui.js';

test('help toggles a small nonmodal box, dismisses outside or with Escape, and escapes plain content',async()=>{
 setLanguage('en');
 const {document,window}=parseHTML(`<form>${contextHelp('<img src=x onerror=alert(1)>',{label:'Account help'})}<p role="status">Validation message</p></form>`);
 window.HTMLElement.prototype.getBoundingClientRect=function(){return this.classList.contains('context-help-popover')?{width:220,height:80}:{left:100,right:128,top:50,bottom:78,width:28,height:28};};
 const button=document.querySelector('[data-context-help]'),source=document.querySelector('template');
 assert.equal(button.type,'button');assert.equal(button.textContent,'!');assert.equal(button.getAttribute('aria-label'),'Account help');
 assert.match(source.innerHTML,/&lt;img/);assert.equal(document.querySelector('img'),null);
 const dispose=installContextHelp(document),click=e=>e.dispatchEvent(new window.Event('click',{bubbles:true,cancelable:true}));
 click(button.querySelector('span'));
 assert.equal(document.querySelectorAll('.context-help-popover').length,1);
 assert.equal(button.getAttribute('aria-expanded'),'true');assert.equal(document.querySelector('dialog'),null);
 assert.match(document.querySelector('.context-help-popover').textContent,/<img/);assert.equal(document.querySelector('img'),null);
 click(button);assert.equal(document.querySelector('.context-help-popover'),null);assert.equal(button.getAttribute('aria-expanded'),'false');
 click(button);click(document.querySelector('[role="status"]'));assert.equal(document.querySelector('.context-help-popover'),null);
 assert.equal(document.querySelector('[role="status"]').textContent,'Validation message');
 document.querySelector('form').insertAdjacentHTML('beforeend',contextHelp('Second explanation'));
 const second=document.querySelectorAll('[data-context-help]')[1];click(second);
 assert.equal(document.querySelector('.context-help-popover').textContent,'Second explanation');
 const escape=new window.Event('keydown',{bubbles:true,cancelable:true});escape.key='Escape';second.dispatchEvent(escape);
 assert.equal(document.querySelector('.context-help-popover'),null);assert.equal(escape.defaultPrevented,true);
 click(second);second.closest('.context-help').remove();await new Promise(resolve=>setTimeout(resolve,0));
 assert.equal(document.querySelector('.context-help-popover'),null);
 dispose();click(button);assert.equal(document.querySelector('.context-help-popover'),null);
 assert.equal(contextHelp(''),'');
});

test('help placement stays inside a narrow viewport and flips above low triggers',()=>{
 const size={width:280,height:90};
 assert.deepEqual(helpPosition({left:292,right:320,top:650,bottom:678},size,320,700),{left:28,top:552});
 assert.deepEqual(helpPosition({left:0,right:28,top:10,bottom:38},size,320,700),{left:12,top:46});
 assert.deepEqual(helpPosition({left:300,right:328,top:10,bottom:38},size,320,700,false),{left:28,top:46});
});

test('settings and other collection pages use the same accessible help control',()=>{
 setLanguage('fa');const settings=parseHTML(info('Language','Changes the app language and reading direction.')).document;
 assert.ok(settings.querySelector('[data-context-help]'));
 assert.equal(settings.querySelector('details'),null);
 assert.match(settings.querySelector('template').innerHTML,/زبان/);
 const assets=parseHTML(renderPage({page:'assets',space:'guest',records:[],amountsVisible:true})).document;
 const holdings=assets.querySelector('.asset-holdings-panel');
 assert.ok(holdings.querySelector('[data-context-help]'));
 assert.match(holdings.querySelector('template').innerHTML,/حساب/);
});
