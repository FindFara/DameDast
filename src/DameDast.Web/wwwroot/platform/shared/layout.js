import { companionCatalog } from "./companion-presets.js";
export const minimumColumns=15;
export const maximumColumns=64;
export const maxRows=10;
export const maximumWidgets=maximumColumns*maxRows;
export let columns=minimumColumns;

// Keep cached catalogs and stored guest layouts consistent with retired server widgets.
const retiredWidgets=new Set(["damedast.banking","damedast.search","damedast.games","damedast.key-generator","damedast.calculator","damedast.json-formatter","damedast.timestamp"]);
export const isRetiredWidget=key=>retiredWidgets.has(key);
export function activeCatalog(catalog) {
  return catalog.map(companionCatalog).map(app=>({...app,widgets:app.widgets.filter(widget=>!isRetiredWidget(widget.key)),
    defaults:app.defaults.filter(item=>!isRetiredWidget(item.widgetKey))}));
}

export function columnsForViewport(width,height,gap=8,minimumCell=0) {
 if(![width,height,gap].every(Number.isFinite) || width<=0 || height<=0 || gap<0)return minimumColumns;
 const cell=Math.max(1,(height-gap*(maxRows-1))/maxRows);
 return Math.max(minimumColumns,Math.min(maximumColumns,minimumCell>0 ? Math.floor((width+gap)/(Math.max(cell,minimumCell)+gap)) : Math.ceil((width+gap)/(cell+gap))));
}
export function setColumns(value) {
 if(!Number.isFinite(value))return false;
 const next=Math.max(minimumColumns,Math.min(maximumColumns,Math.floor(value))),changed=next!==columns;
 columns=next;return changed;
}

export function overlaps(a, b) {
  return a.positionX >= 0 && a.positionY >= 0 && b.positionX >= 0 && b.positionY >= 0 && a.positionX < b.positionX + b.width && a.positionX + a.width > b.positionX &&
    a.positionY < b.positionY + b.height && a.positionY + a.height > b.positionY;
}

export function accepts(items, candidate, definition, columnCount=columns) {
  const { positionX, positionY, width, height } = candidate;
  return !!definition && [positionX, positionY, width, height].every(Number.isInteger) &&
    width >= definition.minimumSize.width && width <= definition.maximumSize.width &&
    height >= definition.minimumSize.height && height <= definition.maximumSize.height &&
    positionX >= 0 && positionX + width <= columnCount && positionY >= 0 && positionY + height <= maxRows &&
    !items.some(item => item.id !== candidate.id && overlaps(item, candidate));
}

export function firstPosition(items, definition, id = crypto.randomUUID(), columnCount=columns) {
  const candidate = { id, widgetKey: definition.key, ...definition.defaultSize, configuration: null };
  for (let positionY = 0; positionY + candidate.height <= maxRows; positionY++)
    for (let positionX = 0; positionX + candidate.width <= columnCount; positionX++) {
      const placement = { ...candidate, positionX, positionY };
      if (accepts(items, placement, definition,columnCount)) return placement;
    }
  return null;
}

export const instantiate = defaults => defaults.map(item => ({ ...item, id: crypto.randomUUID(), configuration: null }));

export function fitLayout(items, definitions, columnCount=columns) {
  const result=[];
  for(const old of items) {
    if(isRetiredWidget(old.widgetKey))continue;
    const definition=definitions.find(type=>type.key===old.widgetKey);
    if(!definition) { result.push(old); continue; }
    const candidate={...old,width:Math.min(columnCount,definition.maximumSize.width,Math.max(definition.minimumSize.width,old.width)),
      height:Math.min(maxRows,definition.maximumSize.height,Math.max(definition.minimumSize.height,old.height))};
    if(old.positionX===-1 && old.positionY===-1) { result.push(candidate); continue; }
    if(accepts(result,candidate,definition,columnCount)) { result.push(candidate); continue; }
    const placed=firstPosition(result,{...definition,defaultSize:{width:candidate.width,height:candidate.height}},old.id,columnCount);
    result.push({...candidate,positionX:placed?.positionX ?? -1,positionY:placed?.positionY ?? -1});
  }
  return result;
}

// Persist explicit moves without replacing other widgets' saved positions with their viewport projection.
export function mergeLayoutProjection(saved, projection, edited, definitions) {
  const savedById=new Map(saved.map(item=>[item.id,item]));
  const projectedById=new Map(projection.map(item=>[item.id,item]));
  const changed=[],unchanged=[];
  for(const item of edited) {
    const stored=savedById.get(item.id),shown=projectedById.get(item.id);
    if(stored && shown && ["positionX","positionY","width","height"].every(key=>shown[key]===item[key])) {
      unchanged.push({...stored,configuration:item.configuration});
    } else changed.push(item);
  }
  const fitted=fitLayout([...changed,...unchanged],definitions,maximumColumns);
  const fittedById=new Map(fitted.map(item=>[item.id,item]));
  return edited.flatMap(item=>fittedById.has(item.id) ? [fittedById.get(item.id)] : []);
}

export function individualBookmarks(items, records) {
  const groups=items.filter(item=>["damedast.quick-links","damedast.bookmarks"].includes(item.widgetKey));
  if(!groups.length) return items;
  const result=items.filter(item=>!groups.includes(item));
  const all=groups.some(item=>item.widgetKey==="damedast.bookmarks");
  for(const record of records) {
    if(result.length>=maximumWidgets) break;
    if(record.kind!=="bookmark" || record.deleted || (!all && !record.data.tags?.includes("quick"))) continue;
    if(result.some(item=>item.id===record.id || (item.widgetKey==="damedast.bookmark" && item.configuration?.url===record.data.url))) continue;
    try {
      const url=new URL(record.data.url);
      if(!["https:","http:"].includes(url.protocol) || url.username || url.password) continue;
      result.push({id:record.id,widgetKey:"damedast.bookmark",positionX:0,positionY:0,width:1,height:1,
        configuration:{title:String(record.data.title || url.hostname).slice(0,80),url:url.href}});
    } catch { /* Invalid legacy links remain in their original records. */ }
  }
  return result;
}

/** Presets are offered only while a new instance is being added. */
export function suggestedSizes(definition) {
  const {key,defaultSize:d,minimumSize:min,maximumSize:max}=definition;
  const presets=key==="damedast.bookmark" ? [[1,1]] :
    key==="damedast.google-search" ? [[4,1],[8,1]] :
    key==="damedast.network" ? [[4,2]] :
    ["damedast.uuid","damedast.random-number"].includes(key) ? [[4,1],[5,1]] :
    key==="damedast.password" ? [[4,2],[5,2]] :
    key==="damedast.prices" ? [[3,2],[3,4],[3,6]] :
    key==="damedast.tools" ? [[3,3],[3,6],[2,4],[2,6]] :
    ["damedast.stopwatch","damedast.timer"].includes(key) ? [[2,2]] :
    key.includes("calendar") ? [[3,3],[4,3],[4,4]] :
    /notes|tasks/.test(key) ? [[3,4],[3,6],[4,6],[6,6]] : [[d.width+1,d.height],[d.width,d.height+1]];
  return [[d.width,d.height],...presets].filter(([w,h],i,all)=>
    w>=min.width && h>=min.height && w<=Math.min(columns,max.width) && h<=Math.min(maxRows,max.height) &&
    all.findIndex(([a,b])=>a===w && b===h)===i).map(([width,height])=>({width,height}));
}

/** Reserve the dragged rectangle, then move neighbours into nearby free space. */
export function moveWithReflow(items,id,x,y,definitions) {
  const original=items.find(item=>item.id===id);
  if(!original) return null;
  const anchor={...original,positionX:x,positionY:y};
  const definition=definitions.find(type=>type.key===original.widgetKey);
  if(!accepts([],anchor,definition)) return null;
  const visible=items.filter(item=>item.id!==id && item.positionX>=0 && item.positionY>=0);
  const nearest=(item,placed)=>{
    const type=definitions.find(type=>type.key===item.widgetKey),positions=[];
    for(let row=0;row+item.height<=maxRows;row++)
      for(let col=0;col+item.width<=columns;col++) positions.push({...item,positionX:col,positionY:row});
    positions.sort((a,b)=>
      (Math.abs(a.positionX-item.positionX)+Math.abs(a.positionY-item.positionY))-
      (Math.abs(b.positionX-item.positionX)+Math.abs(b.positionY-item.positionY)) ||
      (Math.abs(a.positionX-original.positionX)+Math.abs(a.positionY-original.positionY))-
      (Math.abs(b.positionX-original.positionX)+Math.abs(b.positionY-original.positionY)) ||
      a.positionY-b.positionY || a.positionX-b.positionX);
    return positions.find(candidate=>accepts(placed,candidate,type));
  };
  const largest=(a,b)=>b.width*b.height-a.width*a.height;
  for(const preserve of [true,false]) {
    const placed=[anchor],pending=[];
    for(const item of visible) {
      if(preserve && !overlaps(item,anchor)) placed.push(item);
      else pending.push(item);
    }
    let fits=true;
    for(const item of pending.sort(largest)) {
      const next=nearest(item,placed);
      if(!next){fits=false;break;} placed.push(next);
    }
    if(fits) {
      const byId=new Map(placed.map(item=>[item.id,item]));
      return items.map(item=>byId.get(item.id) || item);
    }
  }
  return null;
}

/** Transfer legacy translators without changing IDs or overwriting destination instances. */
export function transferTranslators(source,target,definition) {
 const result=[...target],moved=new Set();
 if(!definition)return {source,target,moved:[]};
 for(const item of source.filter(item=>item.widgetKey==="damedast.translator")) {
  const existing=result.find(row=>row.id===item.id);
  if(existing){if(existing.widgetKey===definition.key)moved.add(item.id);continue;}
  if(result.length>=maximumWidgets)continue;
  const width=Math.max(definition.minimumSize.width,Math.min(item.width,definition.maximumSize.width)),
    height=Math.max(definition.minimumSize.height,Math.min(item.height,definition.maximumSize.height));
  const position=firstPosition(result,{...definition,defaultSize:{width,height}},item.id,maximumColumns);
  result.push({...item,widgetKey:definition.key,width,height,positionX:position?.positionX ?? -1,positionY:position?.positionY ?? -1});
  moved.add(item.id);
 }
 return {source:source.filter(item=>!moved.has(item.id)),target:result,moved:[...moved]};
}
