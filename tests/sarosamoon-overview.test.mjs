import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { parseHTML } from 'linkedom';
import { workspaceIcon } from '../src/DameDast.Web/wwwroot/platform/shared/workspace-icons.js';
import { overviewData, SarosamoonDashboard } from '../src/DameDast.Web/wwwroot/platform/sarosamoon/dashboard.js';
import { moduleConfig } from '../src/DameDast.Web/wwwroot/platform/shared/module-config.js';
const now = new Date('2026-12-25T09:00:00Z');
const note = (id, checklist, extra = {}) => ({ id, kind: 'note', data: { title: id, checklist, ...extra } });
test('today, overdue and completed totals exclude deleted data and keep empty progress finite', () => {
  const data = overviewData([
    note('today', [{ id:'a',text:'One',dueDate:'2026-12-25',done:true },{ id:'b',text:'Two',dueDate:'2026-12-25',done:false }]),
    note('overdue', [{id:'c',text:'Late',dueDate:'2026-12-24',done:false}]),
    { ...note('deleted', [{dueDate:'2026-12-25'}]), deleted: true },
    note('trash', [{dueDate:'2026-12-25'}], {status:'trashed'})
  ],now);
  assert.equal(data.current.length,2); assert.equal(data.done,1); assert.equal(data.percent,50); assert.equal(data.overdue,1);
  assert.equal(overviewData([],now).percent,0);
});
test('upcoming reminders follow their repeat schedule and omit completed reminders', () => {
  const reminder = (id,date,completed=false) => ({id,kind:'reminder',data:{title:id,startDate:date,repeat:'once',interval:1,times:['18:00'],completed}});
  const data=overviewData([reminder('later','2026-12-27'),reminder('first','2026-12-26'),reminder('past','2026-12-24'),reminder('done','2026-12-26',true)],now);
  assert.deepEqual(data.reminders.map(row=>row.id),['first','later']);
});
test('overview escapes titles, uses six shared section icons, retains extra sections and workspace', () => {
  const root={innerHTML:'',querySelector:()=>null};
  new SarosamoonDashboard().render(root,{records:[note('today',[{id:'x',text:'<script>unsafe</script>',dueDate:'2026-12-25'}])],now},['notes','tasks','calendar','routines','goals','reminders','projects','habits']);
  const { document }=parseHTML(root.innerHTML);
  const shortcuts=[...document.querySelectorAll('.dastpor-shortcuts > a')];
  assert.equal(shortcuts.length,6);
  assert.equal(document.querySelector('.dastpor-shortcuts img, .dastpor-shortcuts svg'),null);
  for(const link of shortcuts) assert.equal(link.firstElementChild.outerHTML,workspaceIcon(link.getAttribute('href').slice(1)));
  assert.ok(root.innerHTML.includes('&lt;script&gt;unsafe&lt;/script&gt;'));
  for(const name of ['projects','habits','workspace']) assert.ok(root.innerHTML.includes(`href="#${name}"`));
  assert.equal(moduleConfig('sarosamoon').home,'moduleHome');
  assert.equal(moduleConfig('sarosamoon').homeHref,'#home');
  const app=fs.readFileSync(new URL('../src/DameDast.Web/wwwroot/app.js',import.meta.url),'utf8');
  assert.ok(app.includes('hasOverview && ["", "home", "overview"].includes(rawPage)'));
  assert.ok(app.includes('platform.sarosamoon.render'));
});
