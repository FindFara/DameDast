import test from 'node:test';
import assert from 'node:assert/strict';
import * as vm from 'node:vm';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {resolve,dirname} from 'node:path';
import {normalizeTimerPresets,timerPresetLabel,timerPresetMarkup} from '../src/DameDast.Web/wwwroot/platform/damedast/components/shared/timer-presets.js';

test('timer presets discard invalid persisted values and cap the saved list at five',()=>{
 assert.deepEqual(normalizeTimerPresets(null),[600000,60000,300000]);
 assert.deepEqual(normalizeTimerPresets([]),[]);
 assert.deepEqual(normalizeTimerPresets([NaN,Infinity,-1,0,500,1500,'60000',86400000,1000,1000,2000,3000,4000,5000,6000]),[1000,2000,3000,4000,5000]);
 assert.equal(timerPresetLabel(3601000),'1h 1s');
 assert.equal(timerPresetLabel(61000),'1m 1s');
 assert.equal(timerPresetLabel(600000),'10m');
 const markup=timerPresetMarkup([60000,300000],'حذف زمان');
 assert.equal((markup.match(/class="timer-preset-start"/g)||[]).length,2);
 assert.ok(markup.includes('dir="ltr">1m</button>'));
 assert.doesNotMatch(markup,/[۰-۹]/);
});

test('preset actions persist five times, start and pause countdowns, and keep Persian UI digits English', {skip:!vm.SourceTextModule},async()=>{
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
 const stubs={'i18n.js':{getLanguage:()=> 'fa',localizedNumber:x=>String(x).replace(/\d/g,d=>'۰۱۲۳۴۵۶۷۸۹'[d])},'calendar.js':{validIso:()=>true},'finance.js':{today:()=> '2026-12-26'}};
 const cache=new Map();function get(path){if(cache.has(path))return cache.get(path);const stub=stubs[path],module=stub?new vm.SyntheticModule(Object.keys(stub),function(){for(const[k,v]of Object.entries(stub))this.setExport(k,v)},{context,identifier:path}):new vm.SourceTextModule(readFileSync(resolve(web,path),'utf8'),{context,identifier:path});cache.set(path,module);return module;}
 const entry=get('exercise-clock.js');await entry.link((specifier,parent)=>get(resolve('/',dirname(parent.identifier),specifier).slice(1)));await entry.evaluate();
 const Clock=entry.namespace.ExerciseClock,clock=new Clock(e=>errors.push(e));clock.attach('guest');
 const visible=()=>timer.panels.find(panel=>!panel.hidden)?.dataset.timerPanel;
 assert.equal(visible(),'presets');
 function add(minutes,seconds='0') {clock.action('timer-custom',timer.node);timer.minutes.value=minutes;timer.seconds.value=seconds;clock.action('timer-save',timer.node);}
 add('2');add('15');assert.equal(clock.state.timer.presets.length,5);assert.equal(timer.actions['timer-custom'].disabled,true);
 add('20');assert.equal(clock.state.timer.presets.length,5);
 clock.action('timer-remove',timer.node,'60000');assert.equal(clock.state.timer.presets.length,4);assert.equal(timer.actions['timer-custom'].disabled,false);
 add('0','5');assert.equal(clock.state.timer.presets.length,5);
 clock.action('timer-remove',timer.node,'120000');clock.action('timer-custom',timer.node);timer.minutes.value='-1';timer.seconds.value='0';assert.throws(()=>clock.action('timer-save',timer.node));assert.equal(clock.state.timer.presets.length,4);
 timer.minutes.value='0';timer.seconds.value='5';clock.action('timer-save',timer.node);assert.equal(clock.state.timer.presets.length,4,'duplicate times do not consume a slot');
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
 reloaded.attach('another-user');assert.equal(reloaded.state.timer.presets.length,3);assert.equal(reloaded.state.watch.elapsed,0);
 assert.deepEqual(errors,[]);
});
