import test from 'node:test';
import assert from 'node:assert/strict';
import {validateDevelopment,learningEntries} from '../src/DameDast.Web/wwwroot/development.js';
import {validateProductivity} from '../src/DameDast.Web/wwwroot/productivity.js';
import {navigationGroups} from '../src/DameDast.Web/wwwroot/navigation.js';
import {widgetCatalog,defaultWorkbench} from '../src/DameDast.Web/wwwroot/workbench.js';
import {selectBackupRecords,validateBackup} from '../src/DameDast.Web/wwwroot/backup.js';
const record=(kind,data)=>({id:crypto.randomUUID(),kind,data,version:1,deleted:false});
test('custom learning sections validate, filter activities and survive writing backups',()=>{
 const section=record('learningSection',{name:'Research'});
 const entry=record('developmentEntry',{area:'custom:'+section.id,title:'Read',date:'2026-12-03',minutes:20,notes:'',done:false,resourceId:null});
 const records=[section,entry];
 validateDevelopment(section.kind,section.data,'2026-12-03',[]);
 validateDevelopment(entry.kind,entry.data,'2026-12-03',records);
 assert.throws(()=>validateDevelopment(entry.kind,entry.data,'2026-12-03',[]));
 assert.equal(learningEntries(records).length,1);
 assert.equal(learningEntries(records,entry.data.area).length,1);
 assert.equal(learningEntries(records,'study').length,0);
 const selected=selectBackupRecords(records,'notes');assert.equal(selected.length,2);
 validateBackup({format:'damdast-v3',records:selected,whiteboards:[],pdfs:[]});
});
test('project totals are manual, whole and nonnegative; legacy projects default to zero',()=>{
 validateProductivity('project',{name:'Old',description:''},[]);
 validateProductivity('project',{name:'App',description:'D',income:1000,expense:300,userCount:42},[]);
 assert.throws(()=>validateProductivity('project',{name:'App',description:'D',income:-1},[]));
 assert.throws(()=>validateProductivity('project',{name:'App',description:'D',userCount:1.5},[]));
});
test('exercise and monthly-plan menus retire while stopwatch and timer remain desk components',()=>{
 const pages=navigationGroups.flatMap(g=>g.items);
 for(const page of ['monthlyPlan','workoutPrograms','workoutTimer','weightPlan','developmentExercise'])assert.ok(!pages.includes(page));
 assert.ok(widgetCatalog.some(w=>w.type==='stopwatch'));
 assert.equal(defaultWorkbench().widgets.filter(w=>w.type==='stopwatch').length,1);
});
