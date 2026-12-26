import { preciseStopwatchText } from "./platform/damedast/components/shared/chronometer.js";
import { stopwatchElapsed, countdownRemaining, clockText } from "./exercise.js";
import { getLanguage } from "./i18n.js";
import { defaultTimerPresets, maximumTimerPresets, normalizeTimerPresets, timerPresetMarkup } from "./platform/damedast/components/shared/timer-presets.js";
const displayClock = ms => clockText(ms);
const initial = () => ({
  watch: { running: false, since: 0, elapsed: 0, laps: [] },
  timer: { running: false, duration: 600000, remaining: 600000, deadline: 0, finished: false, active: false, presets: [...defaultTimerPresets] },
});
export class ExerciseClock {
  constructor(error) {
    this.error = error;
    document.addEventListener("click", e => {
      const button=e.target.closest("[data-clock-action]"),root=button?.closest("[data-exercise-clock]");
      if(!root || root.closest("[inert],.widget-preview"))return;
      try { this.action(button.dataset.clockAction,root,button.dataset.clockValue); } catch(error) { this.error(error); }
    });
    document.addEventListener("input", e => {
      if(e.target.matches("[data-clock-minutes],[data-clock-seconds]") && this.state && !this.state.timer.running) {
        const root=e.target.closest("[data-exercise-clock]");
        if(root && !root.hasAttribute("data-timer-picker") && !root.closest("[inert],.widget-preview"))this.setDuration(root);
      }
    });
    document.addEventListener("visibilitychange", () => this.update());
    this.interval=setInterval(()=>{if(this.state?.watch.running || this.state?.timer.running)this.update();},50);
  }
  attach(space) {
    const key=`damedast-exercise-clock:${encodeURIComponent(space)}`;
    if(key!==this.key) {
      this.key=key;this.state=initial();
      try {
        const value=JSON.parse(localStorage.getItem(key));
        if(value && typeof value.watch?.running==="boolean" && typeof value.timer?.running==="boolean" &&
          typeof value.timer.finished==="boolean" &&
          [value.watch.since,value.watch.elapsed,value.timer.deadline,value.timer.remaining,value.timer.duration]
            .every(n=>Number.isFinite(n) && n>=0 && n<1e15) &&
          value.timer.duration<=86400000 && value.timer.remaining<=86400000 &&
          Array.isArray(value.watch.laps) && value.watch.laps.length<=30 &&
          value.watch.laps.every(n=>Number.isFinite(n) && n>=0)) {
          value.timer.presets=normalizeTimerPresets(value.timer.presets);
          value.timer.active=value.timer.active===true || value.timer.running || value.timer.finished || value.timer.remaining!==value.timer.duration;
          this.state=value;
        }
      } catch {}
    }
    this.roots=[...document.querySelectorAll("[data-exercise-clock]")].filter(root=>!root.closest("[inert],.widget-preview"));
    for(const root of this.roots) {
      const minutes=root.querySelector("[data-clock-minutes]"),seconds=root.querySelector("[data-clock-seconds]");
      if(minutes)minutes.value=Math.floor(this.state.timer.duration/60000);
      if(seconds)seconds.value=Math.floor(this.state.timer.duration/1000)%60;
    }
    this.update();
  }
  persist() {
    try { localStorage.setItem(this.key,JSON.stringify(this.state)); } catch(error) { this.error(error); }
  }
  setDuration(root=this.roots?.find(root=>root.querySelector("[data-countdown]"))) {
    if(!root)return false;
    const minutes=Number(root.querySelector("[data-clock-minutes]")?.value),
      seconds=Number(root.querySelector("[data-clock-seconds]")?.value);
    if(!Number.isInteger(minutes) || !Number.isInteger(seconds) || minutes<0 || minutes>1439 ||
      seconds<0 || seconds>59 || minutes*60+seconds<1)return false;
    Object.assign(this.state.timer,{duration:(minutes*60+seconds)*1000,remaining:(minutes*60+seconds)*1000,finished:false});
    this.persist();this.update();return true;
  }
  action(action,root=this.roots?.find(root=>root.querySelector("[data-countdown]")),value) {
    if(!this.state)return;
    const now=Date.now(),{watch,timer}=this.state;
    const picker=root?.hasAttribute?.("data-timer-picker");
    if(picker) {
      if(action==="timer-custom" && timer.presets.length<maximumTimerPresets && !timer.active) {
        root.dataset.timerView="custom";this.update();root.querySelector("[data-clock-minutes]")?.focus();return;
      }
      if(action==="timer-back") { root.dataset.timerView="presets";this.update();return; }
      if(action==="timer-save") {
        if(timer.presets.length>=maximumTimerPresets)return;
        const minutes=Number(root.querySelector("[data-clock-minutes]")?.value),seconds=Number(root.querySelector("[data-clock-seconds]")?.value);
        if(!Number.isInteger(minutes) || !Number.isInteger(seconds) || minutes<0 || minutes>1439 || seconds<0 || seconds>59 || minutes*60+seconds<1)
          throw Error(getLanguage()==="fa" ? "زمانی بین 1 ثانیه و 24 ساعت وارد کن." : "Enter a timer from 1 second to 24 hours.");
        timer.presets=normalizeTimerPresets([...timer.presets,(minutes*60+seconds)*1000]);root.dataset.timerView="presets";
      }
      if(action==="timer-remove")timer.presets=timer.presets.filter(ms=>ms!==Number(value));
      if(action==="timer-preset" && timer.presets.includes(Number(value))) {
        const duration=Number(value);
        Object.assign(timer,{duration,remaining:duration,running:true,deadline:now+duration,finished:false,active:true});
      }
    }
    if(action==="watch-start" && !watch.running)Object.assign(watch,{running:true,since:now});
    if(action==="watch-pause" && watch.running)Object.assign(watch,{elapsed:stopwatchElapsed(watch,now),running:false});
    if(action==="watch-reset")this.state.watch=initial().watch;
    if(action==="watch-lap" && watch.running && watch.laps.length<30)watch.laps.push(stopwatchElapsed(watch,now));
    if(action==="timer-start" && !timer.running) {
      const minutes=Number(root?.querySelector("[data-clock-minutes]")?.value),
        seconds=Number(root?.querySelector("[data-clock-seconds]")?.value);
      if(!picker && (!Number.isInteger(minutes) || !Number.isInteger(seconds) || minutes<0 || minutes>1439 ||
        seconds<0 || seconds>59 || minutes*60+seconds<1))throw Error("Enter a timer from 1 second to 24 hours.");
      if(timer.finished)timer.remaining=timer.duration;
      Object.assign(timer,{running:true,deadline:now+timer.remaining,finished:false,active:true});
    }
    if(action==="timer-pause" && timer.running)Object.assign(timer,{remaining:countdownRemaining(timer,now),running:false});
    if(action==="timer-reset") {
      Object.assign(timer,{remaining:timer.duration,running:false,finished:false,active:false});
      for(const node of this.roots || [])if(node.dataset)node.dataset.timerView="presets";
    }
    this.persist();this.update();
  }
  update() {
    if(!this.state)return;
    const {watch,timer}=this.state,remaining=countdownRemaining(timer);
    if(timer.running && remaining===0) {
      Object.assign(timer,{running:false,remaining:0,finished:true});this.persist();
    }
    const laps=watch.laps.map((ms,i)=>`<li><span>${i+1}</span><bdi dir="ltr">${displayClock(ms)}</bdi></li>`).join("");
    for(const root of this.roots || []) {
      if(!root.isConnected)continue;
      const text=(selector,value)=>{const el=root.querySelector(selector);if(el)el.textContent=value;};
      const disabled=(selector,value)=>{const el=root.querySelector(selector);if(el)el.disabled=value;};
      const watchOutput=root.querySelector("[data-stopwatch]"),precise=watchOutput?.dataset?.clockPrecision==="centiseconds",elapsed=stopwatchElapsed(watch);
      text("[data-stopwatch]",precise ? preciseStopwatchText(elapsed) : displayClock(elapsed));
      if(precise)watchOutput.dataset.clockLong=String(elapsed>=3600000);
      if(root.matches?.("[data-clock-compact-controls]"))for(const [prefix,running] of [["watch",watch.running],["timer",timer.running]]){
        const start=root.querySelector(`[data-clock-action="${prefix}-start"]`),pause=root.querySelector(`[data-clock-action="${prefix}-pause"]`);
        if(start)start.hidden=running;if(pause)pause.hidden=!running;
      }
      text("[data-countdown]",displayClock(remaining));
      if(root.hasAttribute?.("data-timer-picker")) {
        const view=timer.active || timer.running || timer.finished ? "active" : root.dataset.timerView==="custom" ? "custom" : "presets";
        for(const panel of root.querySelectorAll("[data-timer-panel]"))panel.hidden=panel.dataset.timerPanel!==view;
        const presets=root.querySelector("[data-timer-presets]"),signature=JSON.stringify(timer.presets)+getLanguage();
        if(presets && presets.dataset.signature!==signature) {
          presets.innerHTML=timerPresetMarkup(timer.presets,getLanguage()==="fa" ? "حذف زمان" : "Remove time");presets.dataset.signature=signature;
        }
        disabled('[data-clock-action="timer-custom"]',timer.presets.length>=maximumTimerPresets);
      }
      text("[data-clock-status]",timer.finished ? getLanguage()==="fa" ? "زمان تمام شد" : "Time is up" : "");
      disabled('[data-clock-action="watch-start"]',watch.running);
      disabled('[data-clock-action="watch-pause"]',!watch.running);
      disabled('[data-clock-action="watch-lap"]',!watch.running || watch.laps.length>=30);
      disabled('[data-clock-action="timer-start"]',timer.running);
      disabled('[data-clock-action="timer-pause"]',!timer.running);
      for(const input of root.querySelectorAll("[data-clock-minutes],[data-clock-seconds]"))input.disabled=timer.running;
      const list=root.querySelector("[data-clock-laps]");
      const displayedLaps=precise ? watch.laps.map((ms,i)=>`<li><span>${i+1}</span><bdi dir="ltr">${preciseStopwatchText(ms)}</bdi></li>`).join("") : laps;
      if(list && list.innerHTML!==displayedLaps)list.innerHTML=displayedLaps;
    }
  }
}
