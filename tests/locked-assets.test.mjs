import test from 'node:test';
import assert from 'node:assert/strict';
import {parseHTML} from 'linkedom';
import {materialize,balance,totals} from '../src/DameDast.Web/wwwroot/finance.js';
import {validateLockedRelease,checkLockedReleaseChange,lockedAssetOverdue} from '../src/DameDast.Web/wwwroot/locked-assets.js';
import {organizerReport,notificationKey,tehranParts} from '../src/DameDast.Web/wwwroot/organizer.js';
import {enabledNotificationReport} from '../src/DameDast.Web/wwwroot/notification-preferences.js';
import {receivableEntries} from '../src/DameDast.Web/wwwroot/finance-collections.js';
import {assetDashboardPage} from '../src/DameDast.Web/wwwroot/asset-dashboard-ui.js';
import {editorFields} from '../src/DameDast.Web/wwwroot/ui.js';
import {setLanguage} from '../src/DameDast.Web/wwwroot/i18n.js';
import {validateBackup} from '../src/DameDast.Web/wwwroot/backup.js';

const account={id:crypto.randomUUID(),kind:'account',version:1,data:{name:'Account',openingBalance:100,color:'teal'}};
const locked={id:crypto.randomUUID(),kind:'locked',version:1,data:{name:'Collateral',amount:250,releaseDate:'2026-10-01',note:''}};
const release={transactionId:crypto.randomUUID(),accountId:account.id,date:'2026-11-30'};
const change={operationId:crypto.randomUUID(),id:locked.id,kind:'locked',expectedVersion:1,delete:false,data:{...locked.data,released:true,release}};
const apply=(records,changes)=>materialize({snapshot:{revision:0,records},pending:changes});

test('offline release credits the account once as a transfer, preserves the source and survives reload and backup',()=>{
 const records=apply([account,locked],[change]);
 const transactions=records.filter(r=>r.kind==='transaction'&&!r.deleted);
 assert.equal(transactions.length,1);assert.equal(transactions[0].data.lockedAssetId,locked.id);
 assert.equal(balance(account,transactions),350);assert.deepEqual(totals(transactions),{income:0,expense:0});
 assert.equal(records.find(r=>r.id===locked.id).data.released,true);assert.equal(receivableEntries(records).length,0);
 assert.equal(balance(account,apply([account,locked],[change,change]).filter(r=>r.kind==='transaction')),350);
 const restored=JSON.parse(JSON.stringify(records));
 assert.deepEqual(apply(restored,[]),records);
 assert.equal(validateBackup({format:'damdast-v3',version:3,records:restored,whiteboards:[],pdfs:[]}).records.length,3);
 const reversed=apply(records,[{...change,operationId:crypto.randomUUID(),data:{...locked.data,released:false,release:null}}]);
 assert.equal(balance(account,reversed.filter(r=>r.kind==='transaction'&&!r.deleted)),100);
 assert.equal(receivableEntries(reversed).length,1);
});

test('release rejects missing accounts, transaction collisions and direct changes to its linked transfer',()=>{
 assert.doesNotThrow(()=>validateLockedRelease([account,locked],change.data,locked.id));
 assert.throws(()=>validateLockedRelease([locked],change.data,locked.id),/Choose an account/);
 assert.throws(()=>validateLockedRelease([account,locked],{...change.data,release:{...release,date:'invalid'}},locked.id));
 const records=apply([account,locked],[change]),transaction=records.find(r=>r.kind==='transaction');
 for(const remove of [true,false])assert.throws(()=>checkLockedReleaseChange(records,{kind:'transaction',id:transaction.id,delete:remove,data:transaction.data}),/locked asset/);
 assert.throws(()=>checkLockedReleaseChange(records,{kind:'locked',id:locked.id,delete:true}),/Reverse/);
 assert.throws(()=>checkLockedReleaseChange(records,{kind:'assetPosition',id:locked.id,delete:false,data:{}}),/Reverse/);
 assert.throws(()=>validateLockedRelease([account,locked,{id:release.transactionId,kind:'transaction',data:{}}],change.data,locked.id),/already in use/);
});

test('past locked assets remain in reminders until read or released and follow existing reminder preferences',()=>{
 const now='2026-11-29T21:00:00Z',future={...locked,id:crypto.randomUUID(),data:{...locked.data,releaseDate:'2026-12-05'}};
 const report=organizerReport([locked,future],now),notification=report.notifications.find(n=>n.kind==='locked');
 assert.ok(notification);assert.equal(notification.url,'/#assets');assert.equal(notification.occurrence,'2026-10-01T00:00');
 assert.equal(enabledNotificationReport(report,['reminders']).notifications.filter(n=>n.kind==='locked').length,1);
 assert.equal(enabledNotificationReport(report,[]).notifications.length,0);
 const read={id:crypto.randomUUID(),kind:'notificationRead',data:{sourceId:locked.id,occurrence:notification.occurrence,itemKey:null}};
 assert.equal(organizerReport([locked,read],now).notifications.find(n=>notificationKey(n)===notificationKey(notification)).read,true);
 assert.equal(organizerReport(apply([account,locked],[change]),now).notifications.some(n=>n.kind==='locked'),false);
 assert.equal(lockedAssetOverdue({releaseDate:'2026-11-29'},tehranParts(now).date),true);
 assert.equal(lockedAssetOverdue({releaseDate:'2026-11-30'},tehranParts(now).date),false);
});

test('editing exposes account release, overdue rows are marked and status remains in the side stack without the removed performance panel',()=>{
 setLanguage('en');
 const fields=parseHTML(editorFields('locked',locked.data,[[account.id,'Account']],null,true)).document;
 assert.ok(fields.querySelector('[data-locked-release-toggle]'));
 assert.ok(fields.querySelector('[data-locked-release-fields]').hasAttribute('disabled'));
 assert.equal(parseHTML(editorFields('locked',locked.data,[],null,false)).document.querySelector('[data-locked-release-toggle]'),null);
 const {document}=parseHTML(assetDashboardPage({records:[account,locked],assetHoldingsTab:'locked',space:'guest',now:'2026-11-30T10:00:00Z'},{pageHeading:()=>'',icon:()=>'<svg></svg>'}));
 assert.ok(document.querySelector('tr.locked-overdue .locked-overdue-label'));
 assert.ok(document.querySelector('.asset-side-stack > .asset-status-slot'));
 assert.equal(document.querySelector('.asset-progress-panel'),null);
 assert.match(document.querySelector('.asset-holdings-table thead').textContent,/Total value \(toman\)/);
 assert.equal(document.querySelector('.asset-holdings-panel .asset-table-unit'),null);
});
