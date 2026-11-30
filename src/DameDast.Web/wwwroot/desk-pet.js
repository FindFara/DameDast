import { drawVoxelPet } from "./desk-pet-renderer.js";
import { t } from "./i18n.js";
export const petMoods = ["happy", "sad", "angry"];
export const nextPetMood = current => petMoods[(petMoods.indexOf(current) + 1) % petMoods.length];
const clamp=(value,min,max)=>Math.min(max,Math.max(min,value));
export function petRoamingBounds(width,height,petWidth=88,petHeight=96) {
  const maxX=Math.max(0,width-petWidth-12),maxY=Math.max(0,height-petHeight-90);
  return {minX:Math.min(12,maxX),maxX,minY:Math.min(76,maxY),maxY};
}
export function stepRoamingPet(previous,home,bounds,seconds,random=Math.random) {
  const dt=Math.min(.15,Math.max(0,seconds)),state={...previous};
  state.x=clamp(state.x??home.x,bounds.minX,bounds.maxX);
  state.y=clamp(state.y??home.y,bounds.minY,bounds.maxY);
  if(state.mode==='hidden')return state;
  if(state.mode==='idle'){
    state.pause=(state.pause??.6)-dt;
    if(state.pause>0)return state;
    state.mode=random()<.3?'running':'walking';
    state.target={x:bounds.minX+random()*(bounds.maxX-bounds.minX),y:bounds.minY+random()*(bounds.maxY-bounds.minY)};
  }
  const target=state.mode==='returning'?home:state.target||home;
  const x=clamp(target.x,bounds.minX,bounds.maxX),y=clamp(target.y,bounds.minY,bounds.maxY),dx=x-state.x,dy=y-state.y,distance=Math.hypot(dx,dy);
  const speed=state.mode==='returning'?190:state.mode==='running'?120:42,step=speed*dt;
  if(Math.abs(dx)>.2)state.facing=dx<0?-1:1;
  state.phase=(state.phase||0)+dt*(state.mode==='walking'?6:11);
  if(distance<=step||distance<1){
    state.x=x;state.y=y;state.target=null;
    if(state.mode==='returning')state.mode='hidden';
    else {state.mode='idle';state.pause=.8+random()*1.5;}
  }else {state.x+=dx/distance*step;state.y+=dy/distance*step;}
  return state;
}

export class DeskPetController {
  constructor() {
    this.states=new Map();this.items=[];this.motion=matchMedia("(prefers-reduced-motion: reduce)");
    this.motion.addEventListener("change",()=>this.schedule());
    document.addEventListener("visibilitychange",()=>this.schedule());
    document.addEventListener("click",()=>queueMicrotask(()=>this.schedule()));
    document.addEventListener("keydown",()=>queueMicrotask(()=>this.schedule()));
    window.addEventListener("resize",()=>this.schedule());
  }
  detach() {
    cancelAnimationFrame(this.frame);this.frame=null;this.lastTime=null;this.observer?.disconnect();this.events?.abort();this.layer?.remove();this.layer=null;this.items=[];
  }
  attach(root,scope) {
    this.detach();this.root=root;
    if(this.scope!==scope){this.states.clear();this.scope=scope;}
    if(!root)return;
    this.events=new AbortController();
    this.layer=document.createElement('div');this.layer.className='desk-roaming-layer';document.body.append(this.layer);
    const ids=new Set();
    this.items=[...root.querySelectorAll("[data-pet-scene]")].map(element=>{
      const id=element.dataset.petScene;ids.add(id);
      if(!this.states.has(id))this.states.set(id,{mode:'idle',phase:0,pause:.8,facing:1});
      const item={id,element,home:element.querySelector('[data-pet-home]'),button:element.querySelector('.desk-pet-character'),canvas:element.querySelector('canvas'),style:element.dataset.petStyle,visible:false};
      item.button.hidden=true;this.layer.append(item.button);
      item.button.addEventListener('click',()=>this.goHome(item),{signal:this.events.signal});
      item.home.addEventListener('click',()=>{
        if(root.classList.contains('workbench-editing'))return;
        const state=this.states.get(id);
        if(state.mode==='hidden'){
          const home=this.homePosition(item);Object.assign(state,{...home,mode:'idle',pause:.6});
          this.draw();this.schedule();
        }else this.goHome(item);
      },{signal:this.events.signal});
      return item;
    });
    for(const id of this.states.keys())if(!ids.has(id))this.states.delete(id);
    this.observer=new IntersectionObserver(entries=>{
      for(const entry of entries){const item=this.items.find(item=>item.element===entry.target);if(item)item.visible=entry.isIntersecting;}
      this.schedule();
    });
    this.items.forEach(item=>this.observer.observe(item.element));this.draw();
  }
  available() {
    return this.root?.isConnected&&!this.root.classList.contains('workbench-editing')&&!document.hidden&&!document.body.classList.contains('nav-open')&&!document.querySelector('dialog[open]');
  }
  active() { return this.available()&&!this.motion.matches&&this.items.some(item=>item.visible&&this.states.get(item.id)?.mode!=='hidden'); }
  homePosition(item) {
    const box=item.home.getBoundingClientRect(),width=innerWidth<600?66:88,height=width*96/88;
    const bounds=petRoamingBounds(innerWidth,innerHeight,width,height);
    return {x:clamp(box.left+box.width/2-width/2,bounds.minX,bounds.maxX),y:clamp(box.bottom-height-8,bounds.minY,bounds.maxY)};
  }
  goHome(item) {
    if(!this.available())return;
    const state=this.states.get(item.id);if(!state)return;
    state.mode=this.motion.matches?'hidden':'returning';state.target=null;
    if(this.motion.matches)item.home.focus({preventScroll:true});
    this.draw();this.schedule();
  }
  schedule() {
    cancelAnimationFrame(this.frame);this.frame=null;this.lastTime=null;
    this.draw();if(this.active())this.frame=requestAnimationFrame(time=>this.tick(time));
  }
  tick(time) {
    this.frame=null;if(!this.active()){this.draw();return;}
    if(this.lastTime==null)this.lastTime=time;
    const elapsed=(time-this.lastTime)/1000;
    if(elapsed>=.04){
      for(const item of this.items)if(item.visible){
        const before=this.states.get(item.id),width=innerWidth<600?66:88;
        const next=stepRoamingPet(before,this.homePosition(item),petRoamingBounds(innerWidth,innerHeight,width,width*96/88),elapsed);
        this.states.set(item.id,next);
        if(before.mode!=='hidden'&&next.mode==='hidden'&&document.activeElement===item.button)item.home.focus({preventScroll:true});
      }
      this.lastTime=time;this.draw();
    }
    if(this.active())this.frame=requestAnimationFrame(next=>this.tick(next));
  }
  draw() {
    for(const item of this.items){
      const state=this.states.get(item.id),home=this.homePosition(item),width=innerWidth<600?66:88;
      const bounds=petRoamingBounds(innerWidth,innerHeight,width,width*96/88);
      state.x=clamp(state.x??home.x,bounds.minX,bounds.maxX);state.y=clamp(state.y??home.y,bounds.minY,bounds.maxY);
      const hidden=state.mode==='hidden';item.element.dataset.petState=state.mode;
      item.home.setAttribute('aria-expanded',String(!hidden));item.home.setAttribute('aria-label',t(hidden?'Call Fandoghi outside':'Call Fandoghi home'));
      item.button.hidden=!this.available()||!item.visible||hidden;
      item.button.style.transform=`translate3d(${state.x}px,${state.y}px,0)`;
      item.button.dataset.petState=state.mode;
      drawVoxelPet(item.canvas,{style:item.style,mood:'happy',phase:state.phase||0,walking:['walking','running','returning'].includes(state.mode),yaw:state.facing<0?-.6:.6,blink:(state.phase||0)%40>39});
    }
  }
}
