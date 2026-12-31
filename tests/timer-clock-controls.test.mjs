import test from 'node:test';
import assert from 'node:assert/strict';
import * as vm from 'node:vm';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {resolve,dirname} from 'node:path';
import {normalizeTimerPresets,restoreTimerPresets,timerPresetVersion,timerPresetLabel,timerPresetMarkup} from '../src/DameDast.Web/wwwroot/platform/damedast/components/shared/timer-presets.js';

test('timer presets discard invalid persisted values and cap the saved list at four',()=>{
 assert.deepEqual(normalizeTimerPresets(null),[600000,60000,300000,900000]);
 assert.deepEqual(normalizeTimerPresets([]),[]);
 assert.deepEqual(normalizeTimerPresets([NaN,Infinity,-1,0,500,1500,'60000',86400000,1000,1000,2000,3000,4000,5000,6000]),[1000,2000,3000,4000]);
 assert.deepEqual(restoreTimerPresets([600000,60000,300000]),[600000,60000,300000,900000]);
 assert.deepEqual(restoreTimerPresets([600000,60000,300000],timerPresetVersion),[600000,60000,300000]);
 assert.deepEqual(restoreTimerPresets([15000,60000,300000]),[15000,60000,300000]);
 assert.equal(timerPresetLabel(3601000),'1:00:01');
 assert.equal(timerPresetLabel(61000),'01:01');
 assert.equal(timerPresetLabel(600000),'10:00');
 const markup=timerPresetMarkup([60000,300000]);
 assert.equal((markup.match(/class="timer-preset-start"/g)||[]).length,2);
 assert.ok(markup.includes('dir="ltr">01:00</button>'));
 assert.doesNotMatch(markup,/[۰-۹]/);
});

test('preset edits preserve four slots, countdown state, and English digits in Persian UI', {skip:!vm.SourceTextModule},async()=>{
 const web=fileURLToPath(new URL('../src/DameDast.Web/wwwroot/',import.meta.url));
 let now=1000;const saved=new Map(),events={},errors=[];
 function fixture(mode){
  const actions={};for(const prefix of ['watch','timer'])for(const action of ['start','pause','lap','reset','custom','save','back'])actions[`${prefix}-${action}`]={hidden:false,disabled:false};
  const digits={textContent:'',dataset:mode==='stopwatch'?{clockPrecision:'centiseconds'}:{}},minutes={value:'10',focus(){}},seconds={value:'0'},laps={innerHTML:''},status={textContent:''},presets={dataset:{},innerHTML:''};
  const panels=['presets','custom','active'].map(view=>({dataset:{timerPanel:view},hidden:false}));
  const node={isConnected:true,dataset:{timerView:'presets'},closest:()=>null,matches:()=>true,hasAttribute:name=>mode==='timer' && name==='data-timer-picker',
   querySelector(selector){
    if(selector==='[data-stopwatch]')return mode==='stopwatch'?digits:null;
    if(selector==='[data-countdown]')return mode==='timer'?digits:null;
    if(selector==='[data-clock-minutes]')return mode==='timer'?minutes:null;
    if(selector==='[data-clock-seconds]')return mode==='timer'?seconds:null;
    if(selector==='[data-clock-laps]')return mode==='stopwatch'?laps:null;
    if(selector==='[data-clock-status]')return mode==='timer'?status:null;
    if(selector==='[data-timer-presets]')return presets;
    const action=selector.match(/data-clock-action="([^"]+)"/);return action?actions[action[1]]:null;
   },querySelectorAll:selector=>selector==='[data-timer-panel]'?panels:mode==='timer'?[minutes,seconds]:[]};
  return{node,digits,minutes,seconds,laps,status,actions,panels};
 }
 const watch=fixture('stopwatch'),timer=fixture('timer');
 const context=vm.createContext({Date:class extends Date{static now(){return now;}},document:{addEventListener:(name,fn)=>events[name]=fn,querySelectorAll:()=>[watch.node,timer.node]},localStorage:{getItem:k=>saved.get(k)||null,setItem:(k,v)=>saved.set(k,v)},setInterval:()=>1});
 const stubs={'i18n.js':{t:x=>x,getLanguage:()=> 'fa',localizedNumber:x=>String(x).replace(/\d/g,d=>'۰۱۲۳۴۵۶۷۸۹'[d])},'calendar.js':{validIso:()=>true},'finance.js':{today:()=> '2026-12-26'}};
 const cache=new Map();function get(path){if(cache.has(path))return cache.get(path);const stub=stubs[path],module=stub?new vm.SyntheticModule(Object.keys(stub),function(){for(const[k,v]of Object.entries(stub))this.setExport(k,v)},{context,identifier:path}):new vm.SourceTextModule(readFileSync(resolve(web,path),'utf8'),{context,identifier:path});cache.set(path,module);return module;}
 const entry=get('exercise-clock.js');await entry.link((specifier,parent)=>get(resolve('/',dirname(parent.identifier),specifier).slice(1)));await entry.evaluate();
 const Clock=entry.namespace.ExerciseClock,clock=new Clock(e=>errors.push(e));clock.attach('guest');
 const visible=()=>timer.panels.find(panel=>!panel.hidden)?.dataset.timerPanel;
 assert.equal(visible(),'presets');
 assert.equal(clock.state.timer.presets.length,4);
 clock.saveTimerPreset(20,0,null);assert.equal(clock.state.timer.presets.length,4);
 clock.saveTimerPreset(0,5,60000);assert.deepEqual(Array.from(clock.state.timer.presets),[600000,5000,300000,900000]);
 assert.throws(()=>clock.saveTimerPreset(-1,0,600000));
 assert.throws(()=>clock.saveTimerPreset(0,5,600000));
 assert.equal(clock.state.timer.presets.length,4,'duplicate times do not consume a slot');
 // Exercise the real delegated click route and its data-clock-value argument.
 const button={dataset:{clockAction:'timer-preset',clockValue:'5000'},closest:()=>timer.node};events.click({target:{closest:()=>button}});
 assert.equal(visible(),'active');assert.equal(clock.state.timer.running,true);assert.equal(timer.digits.textContent,'00:00:05');
 now+=1234;clock.action('timer-pause',timer.node);assert.equal(clock.state.timer.remaining,3766);assert.equal(timer.actions['timer-start'].hidden,false);
 clock.action('watch-start',watch.node);now+=1234;clock.action('watch-lap',watch.node);clock.action('watch-pause',watch.node);
 assert.equal(watch.digits.textContent,'00:01.23');assert.match(watch.laps.innerHTML,/<span>1<\/span>/);assert.doesNotMatch(watch.laps.innerHTML,/[۰-۹]/);
 clock.action('timer-start',timer.node);assert.equal(clock.state.timer.remaining,3766,'resume uses paused remaining time');
 const reloaded=new Clock(e=>errors.push(e));reloaded.attach('guest');assert.equal(reloaded.state.timer.running,true);assert.equal(reloaded.state.timer.presets.length,4);assert.equal(visible(),'active');
 now+=4000;reloaded.update();assert.equal(timer.digits.textContent,'00:00:00');assert.equal(timer.status.textContent,'زمان تمام شد');
 reloaded.action('timer-reset',timer.node);assert.equal(visible(),'presets');assert.equal(reloaded.state.timer.presets.length,4);
 reloaded.attach('another-user');assert.equal(reloaded.state.timer.presets.length,4);assert.equal(reloaded.state.watch.elapsed,0);
 assert.deepEqual(errors,[]);
});
