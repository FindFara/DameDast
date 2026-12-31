import { layoutRect, layoutScale } from "./ui-scale.js";

export function openAnchoredPopover(anchor,markup,onClick,options={}) {
 document.querySelectorAll(".workspace-popover").forEach(node=>{if(node.matches(":popover-open"))node.hidePopover();else node.remove();});
 const panel=document.createElement("div");panel.className="workspace-popover"+(options.className ? " "+options.className : "");if(options.id)panel.id=options.id;panel.setAttribute("popover","auto");panel.innerHTML=markup;
 document.body.append(panel);anchor.setAttribute("aria-expanded","true");
 const autoPlacement=options.placement==="auto";
 const position=()=>{
  const a=layoutRect(anchor),scale=layoutScale(panel),width=innerWidth/scale;
  const above=Math.max(0,a.top-18),below=Math.max(0,innerHeight/scale-a.bottom-18);
  panel.style.maxHeight=(autoPlacement ? Math.max(above,below) : Math.max(80,above))+"px";
  const b=layoutRect(panel);
  panel.style.left=Math.max(8,Math.min(width-b.width-8,a.left+a.width/2-b.width/2))+"px";
  panel.style.top=(autoPlacement && (b.height<=below || below>=above) ? a.bottom+10 : Math.max(8,a.top-b.height-10))+"px";
 };
 const observer=autoPlacement ? new ResizeObserver(position) : null;
 const close=()=>{if(panel.matches(":popover-open"))panel.hidePopover();};
 const closeOnOutsideScroll=event=>{if(!panel.contains(event.target))close();};
 panel.onclick=event=>onClick?.(event,panel,close);
 const cleanup=()=>{
  window.removeEventListener("resize",close);window.removeEventListener("scroll",closeOnOutsideScroll,true);
  observer?.disconnect();
  panel.remove();anchor.setAttribute("aria-expanded","false");
  if(!document.querySelector("dialog[open]") && anchor.isConnected)anchor.focus({preventScroll:true});
 };
 panel.addEventListener("toggle",event=>{if(event.newState==="closed")cleanup();},{once:false});
 panel.showPopover();position();
 observer?.observe(panel);
 window.addEventListener("resize",close);window.addEventListener("scroll",closeOnOutsideScroll,true);
 return panel;
}
