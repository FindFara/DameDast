export function openAnchoredPopover(anchor,markup,onClick) {
 document.querySelectorAll(".workspace-popover").forEach(node=>{if(node.matches(":popover-open"))node.hidePopover();else node.remove();});
 const panel=document.createElement("div");panel.className="workspace-popover";panel.setAttribute("popover","auto");panel.innerHTML=markup;
 document.body.append(panel);anchor.setAttribute("aria-expanded","true");
 const position=()=>{
  const a=anchor.getBoundingClientRect(),b=panel.getBoundingClientRect();
  panel.style.left=Math.max(8,Math.min(innerWidth-b.width-8,a.left+a.width/2-b.width/2))+"px";
  panel.style.top=Math.max(8,a.top-b.height-10)+"px";
 };
 const close=()=>{if(panel.matches(":popover-open"))panel.hidePopover();};
 panel.onclick=event=>onClick?.(event,panel,close);
 const cleanup=()=>{
  window.removeEventListener("resize",close);window.removeEventListener("scroll",close,true);
  panel.remove();anchor.setAttribute("aria-expanded","false");
  if(!document.querySelector("dialog[open]") && anchor.isConnected)anchor.focus({preventScroll:true});
 };
 panel.addEventListener("toggle",event=>{if(event.newState==="closed")cleanup();},{once:false});
 panel.showPopover();position();
 window.addEventListener("resize",close);window.addEventListener("scroll",close,true);
 return panel;
}
