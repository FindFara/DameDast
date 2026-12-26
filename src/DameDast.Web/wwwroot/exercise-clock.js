import { preciseStopwatchText } from "./platform/damedast/components/shared/chronometer.js";
import { stopwatchElapsed, countdownRemaining, clockText } from "./exercise.js";
import { getLanguage, localizedNumber } from "./i18n.js";
const displayClock = ms => clockText(ms).replace(/\d/g, digit => localizedNumber(Number(digit)));
const initial = () => ({
  watch: { running: false, since: 0, elapsed: 0, laps: [] },
  timer: { running: false, duration: 600000, remaining: 600000, deadline: 0, finished: false },
});
export class ExerciseClock {
  constructor(error) {
    this.error = error;
    document.addEventListener("click", e => {
      const button=e.target.closest("[data-clock-action]"),root=button?.closest("[data-exercise-clock]");
      if(!root || root.closest("[inert],.widget-preview"))return;
      try { this.action(button.dataset.clockAction,root); } catch(error) { this.error(error); }
    });
    document.addEventListener("input", e => {
      if(e.target.matches("[data-clock-minutes],[data-clock-seconds]") && this.state && !this.state.timer.running) {
        const root=e.target.closest("[data-exercise-clock]");
        if(root && !root.closest("[inert],.widget-preview"))this.setDuration(root);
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
          value.watch.laps.every(n=>Number.isFinite(n) && n>=0))this.state=value;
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
  action(action,root=this.roots?.find(root=>root.querySelector("[data-countdown]"))) {
    if(!this.state)return;
    const now=Date.now(),{watch,timer}=this.state;
    if(action==="watch-start" && !watch.running)Object.assign(watch,{running:true,since:now});
    if(action==="watch-pause" && watch.running)Object.assign(watch,{elapsed:stopwatchElapsed(watch,now),running:false});
    if(action==="watch-reset")this.state.watch=initial().watch;
    if(action==="watch-lap" && watch.running && watch.laps.length<30)watch.laps.push(stopwatchElapsed(watch,now));
    if(action==="timer-start" && !timer.running) {
      const minutes=Number(root?.querySelector("[data-clock-minutes]")?.value),
        seconds=Number(root?.querySelector("[data-clock-seconds]")?.value);
      if(!Number.isInteger(minutes) || !Number.isInteger(seconds) || minutes<0 || minutes>1439 ||
        seconds<0 || seconds>59 || minutes*60+seconds<1)throw Error("Enter a timer from 1 second to 24 hours.");
      if(timer.finished)timer.remaining=timer.duration;
      Object.assign(timer,{running:true,deadline:now+timer.remaining,finished:false});
    }
    if(action==="timer-pause" && timer.running)Object.assign(timer,{remaining:countdownRemaining(timer,now),running:false});
    if(action==="timer-reset")Object.assign(timer,{remaining:timer.duration,running:false,finished:false});
    this.persist();this.update();
  }
  update() {
    if(!this.state)return;
    const {watch,timer}=this.state,remaining=countdownRemaining(timer);
    if(timer.running && remaining===0) {
      Object.assign(timer,{running:false,remaining:0,finished:true});this.persist();
    }
    const laps=watch.laps.map((ms,i)=>`<li><span>${localizedNumber(i+1)}</span><bdi dir="ltr">${displayClock(ms)}</bdi></li>`).join("");
    for(const root of this.roots || []) {
      if(!root.isConnected)continue;
      const text=(selector,value)=>{const el=root.querySelector(selector);if(el)el.textContent=value;};
      const disabled=(selector,value)=>{const el=root.querySelector(selector);if(el)el.disabled=value;};
      const watchOutput=root.querySelector("[data-stopwatch]"),precise=watchOutput?.dataset?.clockPrecision==="centiseconds",elapsed=stopwatchElapsed(watch);
      text("[data-stopwatch]",precise ? preciseStopwatchText(elapsed).replace(/\d/g,digit=>localizedNumber(Number(digit))) : displayClock(elapsed));
      if(precise)watchOutput.dataset.clockLong=String(elapsed>=3600000);
      if(root.matches?.("[data-clock-compact-controls]"))for(const [prefix,running] of [["watch",watch.running],["timer",timer.running]]){
        const start=root.querySelector(`[data-clock-action="${prefix}-start"]`),pause=root.querySelector(`[data-clock-action="${prefix}-pause"]`);
        if(start)start.hidden=running;if(pause)pause.hidden=!running;
      }
      text("[data-countdown]",displayClock(remaining));
      text("[data-clock-status]",timer.finished ? getLanguage()==="fa" ? "زمان تمام شد" : "Time is up" : "");
      disabled('[data-clock-action="watch-start"]',watch.running);
      disabled('[data-clock-action="watch-pause"]',!watch.running);
      disabled('[data-clock-action="watch-lap"]',!watch.running || watch.laps.length>=30);
      disabled('[data-clock-action="timer-start"]',timer.running);
      disabled('[data-clock-action="timer-pause"]',!timer.running);
      for(const input of root.querySelectorAll("[data-clock-minutes],[data-clock-seconds]"))input.disabled=timer.running;
      const list=root.querySelector("[data-clock-laps]");
      const displayedLaps=precise ? watch.laps.map((ms,i)=>`<li><span>${localizedNumber(i+1)}</span><bdi dir="ltr">${preciseStopwatchText(ms).replace(/\d/g,digit=>localizedNumber(Number(digit)))}</bdi></li>`).join("") : laps;
      if(list && list.innerHTML!==displayedLaps)list.innerHTML=displayedLaps;
    }
  }
}
