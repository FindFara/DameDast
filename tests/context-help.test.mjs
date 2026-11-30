import test from 'node:test';
import assert from 'node:assert/strict';
import {parseHTML} from 'linkedom';
import {contextHelp,installContextHelp} from '../src/DameDast.Web/wwwroot/context-help.js';
import {setLanguage} from '../src/DameDast.Web/wwwroot/i18n.js';
import {info} from '../src/DameDast.Web/wwwroot/settings-ui.js';
import {renderPage} from '../src/DameDast.Web/wwwroot/ui.js';

test('explanations are inert until their circular control is activated and escape plain content',()=>{
 setLanguage('en');
 const {document,window}=parseHTML(`<form>${contextHelp('<img src=x onerror=alert(1)>',{label:'Account help'})}<p role="status">Validation message</p></form>`);
 const button=document.querySelector('[data-context-help]'),source=document.querySelector('template');
 assert.equal(button.type,'button');assert.equal(button.textContent,'!');assert.equal(button.getAttribute('aria-label'),'Account help');
 assert.match(source.innerHTML,/&lt;img/);assert.equal(document.querySelector('img'),null);
 const calls=[],dispose=installContextHelp(document,(...args)=>calls.push(args));
 button.querySelector('span').dispatchEvent(new window.Event('click',{bubbles:true,cancelable:true}));
 assert.equal(calls.length,1);assert.equal(calls[0][0],'Account help');assert.match(calls[0][1],/&lt;img/);
 assert.equal(document.querySelector('[role="status"]').textContent,'Validation message');
 document.querySelector('form').insertAdjacentHTML('beforeend',contextHelp('Second explanation'));
 document.querySelectorAll('[data-context-help]')[1].dispatchEvent(new window.Event('click',{bubbles:true,cancelable:true}));
 assert.equal(calls[1][1],'Second explanation');
 dispose();button.dispatchEvent(new window.Event('click',{bubbles:true}));assert.equal(calls.length,2);
 assert.equal(contextHelp(''),'');
});

test('settings and other collection pages use the same accessible help control',()=>{
 setLanguage('fa');const settings=parseHTML(info('Language','Changes the app language and reading direction.')).document;
 assert.ok(settings.querySelector('[data-context-help]'));
 assert.equal(settings.querySelector('details'),null);
 assert.match(settings.querySelector('template').innerHTML,/زبان/);
 const accounts=parseHTML(renderPage({page:'accounts',space:'guest',records:[],amountsVisible:true})).document;
 assert.ok([...accounts.querySelectorAll('template')].some(e=>e.innerHTML.includes('انتقال')));
});
