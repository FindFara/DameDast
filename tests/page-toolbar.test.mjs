import test from 'node:test';
import assert from 'node:assert/strict';
import {parseHTML} from 'linkedom';
import {createLauncher} from '../src/DameDast.Web/wwwroot/create-menu.js';
import {PageToolbarController} from '../src/DameDast.Web/wwwroot/page-toolbar.js';
function fixture(t){
 const {document,window}=parseHTML('<html><body><div class="shell-tools"><button></button><button></button><button></button></div><h1 id="mobile-page-title"></h1><div id="global-create"><div id="page-toolbar-actions" hidden></div></div><div id="view"></div></body></html>');
 const old={document:globalThis.document,MutationObserver:globalThis.MutationObserver,Event:globalThis.Event};Object.assign(globalThis,{document,MutationObserver:window.MutationObserver,Event:window.Event});
 const controller=new PageToolbarController();t.after(()=>{controller.restore();Object.assign(globalThis,old);});return {document,view:document.querySelector('#view'),holder:document.querySelector('#page-toolbar-actions'),controller};
}
test('page controls move into the bottom menu and restore without losing draft values or adding top buttons',t=>{
 const f=fixture(t);f.view.innerHTML='<div class="page-heading overview-heading"><h1>Dashboard</h1><div class="dashboard-controls"><input value="1405-10"><button data-action="dashboard-privacy">Privacy</button></div></div>';
 const controls=f.view.querySelector('.dashboard-controls'),input=controls.querySelector('input');input.value='1405-11';f.controller.update('overview','Dashboard');
 assert.equal(f.holder.querySelector('.dashboard-controls'),controls);assert.equal(f.document.querySelectorAll('.shell-tools button').length,3);assert.equal(f.document.querySelector('.page-toolbar-toggle'),null);
 f.controller.update('overview','Dashboard');assert.equal(f.holder.querySelector('input').value,'1405-11');f.controller.restore();assert.equal(f.view.querySelector('.dashboard-controls'),controls);
});
test('transaction creation and export forward to real handlers while filters stay in the page',t=>{
 const f=fixture(t);f.view.innerHTML='<div class="page-heading"><h1>Transactions</h1><button data-action="add">New transaction</button></div><button data-action="csv">CSV</button><button data-action="transaction-filters-toggle">Filters</button>';
 const calls=[];f.view.querySelectorAll('[data-action]').forEach(b=>b.onclick=()=>calls.push(b.dataset.action));f.controller.update('transactions','Transactions');
 assert.deepEqual([...f.holder.querySelectorAll('[data-page-command]')].map(b=>b.dataset.pageCommand),['add','csv']);f.holder.querySelectorAll('[data-page-command]').forEach(b=>b.click());assert.deepEqual(calls,['add','csv']);assert.equal(f.view.querySelector('[data-action=transaction-filters-toggle]').classList.contains('page-toolbar-source'),false);
 f.view.innerHTML='<div class="page-heading"><h1>Accounts</h1><button data-action="add">New account</button></div>';f.controller.update('accounts','Accounts');assert.equal(f.holder.querySelector('[data-page-command=csv]'),null);assert.equal(f.document.querySelector('#mobile-page-title').textContent,'Accounts');
});
test('disabled or disconnected source actions cannot run from a stale menu',t=>{
 const f=fixture(t);f.view.innerHTML='<div class="page-heading"><button data-action="add" disabled>New account</button></div>';const source=f.view.querySelector('button');let calls=0;source.onclick=()=>calls++;f.controller.update('accounts','Accounts');const proxy=f.holder.querySelector('[data-page-command]');assert.equal(proxy.disabled,true);proxy.click();assert.equal(calls,0);source.disabled=false;f.controller.syncCommandState();proxy.click();assert.equal(calls,1);source.remove();proxy.click();assert.equal(calls,1);
});
test('only present page commands enter the bottom menu and every creation handler keeps its event attributes',t=>{
 const f=fixture(t);for(const page of ['settings','reports']){f.view.innerHTML='<h1>Page</h1>';f.controller.update(page,'Page');assert.equal(f.holder.hidden,true);}
 for(const [page,attribute,action] of [['tasks','data-action','task-add'],['calendar','data-planner-action','new'],['assets','data-action','asset-add'],['market','data-action','market-refresh']]){f.view.innerHTML=`<div class="page-heading"><h1>Page</h1><button ${attribute}="${action}">Create</button></div>`;f.controller.update(page,'Page');assert.equal(f.holder.querySelector('[data-page-command]').dataset.pageCommand,action);}
});
test('learning keeps separate regular and weekly commands with distinct icons',t=>{
 const f=fixture(t);f.view.innerHTML='<div class="page-heading"><button data-action="development-add">New activity</button><button data-action="learning-week-add">Add week</button></div>';const calls=[];f.view.querySelectorAll('button').forEach(b=>b.onclick=()=>calls.push(b.dataset.action));f.controller.update('learning','Learning');const actions=[...f.holder.querySelectorAll('[data-page-command]')];assert.notEqual(actions[0].innerHTML,actions[1].innerHTML);actions.forEach(b=>b.click());assert.deepEqual(calls,['development-add','learning-week-add']);f.controller.update('learning','Learning');assert.equal(f.holder.querySelectorAll('[data-page-command]').length,2);
});

test('the floating launcher shows only the current tab commands and hides when there are none',t=>{
 const f=fixture(t),global=f.document.querySelector('#global-create');
 const show=(page,html)=>{f.controller.restore();global.innerHTML=createLauncher(page);f.view.innerHTML=html;f.controller.update(page,page);return global.querySelector('.create-launcher');};
 let launcher=show('transactions','<div class="page-heading"><button data-action="add">New transaction</button></div><button data-action="csv">Export</button>');
 assert.equal(launcher.hidden,false);assert.equal(launcher.querySelectorAll('.fan-action').length,2);assert.equal(launcher.querySelector('[data-quick-create="note"]'),null);
 launcher=show('notes','<section class="keep-app"><div class="heading-actions"><button data-k="view">View</button><button data-k="edit-labels">Labels</button></div></section>');
 assert.equal(launcher.querySelectorAll('.fan-action').length,3);assert.equal(launcher.querySelectorAll('[data-quick-create="note"]').length,1);assert.equal(launcher.querySelector('[data-quick-create="transaction"]'),null);
 launcher=show('overview','<div class="page-heading overview-heading"><button data-action="add" data-kind="transaction">New transaction</button><div class="dashboard-controls"><button data-action="dashboard-privacy">Privacy</button><button data-action="dashboard-customize">Layout</button></div></div>');
 assert.equal(launcher.querySelectorAll('.fan-action').length,4);assert.ok(launcher.querySelector('[data-quick-create="note"]'));assert.ok(launcher.querySelector('[data-page-command="add"]'));
 launcher=show('accounts','<div class="page-heading"><button data-action="add">New account</button></div>');
 assert.equal(launcher.querySelectorAll('.fan-action').length,1);assert.equal(launcher.querySelector('[data-quick-create]'),null);
 launcher=show('settings','<h1>Settings</h1>');assert.equal(launcher.hidden,true);
});
