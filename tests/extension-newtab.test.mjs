import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {workbenchUrl} from '../src/DameDast.Web/wwwroot/extension/shared/newtab.js';
test('new Chrome tabs open the configured app workbench using its current origin',()=>{
 assert.equal(workbenchUrl('https://damedast.example'),'https://damedast.example/#workbench');assert.equal(workbenchUrl('https://another.example/'),'https://another.example/#workbench');assert.equal(workbenchUrl('http://localhost:5050'),'http://localhost:5050/#workbench');assert.equal(workbenchUrl('http://127.0.0.1:5050/'),'http://127.0.0.1:5050/#workbench');assert.equal(workbenchUrl(undefined),null);
 for(const address of ['javascript:alert(1)','https://user:password@example.com','http://example.com','https://example.com/path','https://example.com/?token=secret','https://example.com/#connected'])assert.throws(()=>workbenchUrl(address));
});
test('the extension registers a packaged new-tab page without adding browser permissions',async()=>{
 const root=new URL('../src/DameDast.Web/wwwroot/extension/',import.meta.url),manifest=JSON.parse(await readFile(new URL('manifest.json',root),'utf8'));
 assert.deepEqual(manifest.chrome_url_overrides,{newtab:'newtab.html'});assert.deepEqual(manifest.permissions,['activeTab','scripting','storage']);assert.equal(manifest.version,'1.3.0');
 for(const file of ['newtab.html','newtab.js','shared/newtab.js'])assert.ok((await readFile(new URL(file,root),'utf8')).length>0);
});
