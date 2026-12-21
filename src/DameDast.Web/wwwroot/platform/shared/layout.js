export const columns = 15;
export const maxRows = 10;

export function overlaps(a, b) {
  return a.positionX >= 0 && a.positionY >= 0 && b.positionX >= 0 && b.positionY >= 0 && a.positionX < b.positionX + b.width && a.positionX + a.width > b.positionX &&
    a.positionY < b.positionY + b.height && a.positionY + a.height > b.positionY;
}

export function accepts(items, candidate, definition) {
  const { positionX, positionY, width, height } = candidate;
  return !!definition && [positionX, positionY, width, height].every(Number.isInteger) &&
    width >= definition.minimumSize.width && width <= definition.maximumSize.width &&
    height >= definition.minimumSize.height && height <= definition.maximumSize.height &&
    positionX >= 0 && positionX + width <= columns && positionY >= 0 && positionY + height <= maxRows &&
    !items.some(item => item.id !== candidate.id && overlaps(item, candidate));
}

export function firstPosition(items, definition, id = crypto.randomUUID()) {
  const candidate = { id, widgetKey: definition.key, ...definition.defaultSize, configuration: null };
  for (let positionY = 0; positionY + candidate.height <= maxRows; positionY++)
    for (let positionX = 0; positionX + candidate.width <= columns; positionX++) {
      const placement = { ...candidate, positionX, positionY };
      if (accepts(items, placement, definition)) return placement;
    }
  return null;
}

export const instantiate = defaults => defaults.map(item => ({ ...item, id: crypto.randomUUID(), configuration: null }));

export function fitLayout(items, definitions) {
  const result=[];
  for(const old of items) {
    const definition=definitions.find(type=>type.key===old.widgetKey);
    if(!definition) { result.push(old); continue; }
    const candidate={...old,width:Math.min(columns,definition.maximumSize.width,Math.max(definition.minimumSize.width,old.width)),
      height:Math.min(maxRows,definition.maximumSize.height,Math.max(definition.minimumSize.height,old.height))};
    if(old.positionX===-1 && old.positionY===-1) { result.push(candidate); continue; }
    if(accepts(result,candidate,definition)) { result.push(candidate); continue; }
    const placed=firstPosition(result,{...definition,defaultSize:{width:candidate.width,height:candidate.height}},old.id);
    result.push({...candidate,positionX:placed?.positionX ?? -1,positionY:placed?.positionY ?? -1});
  }
  return result;
}

export function individualBookmarks(items, records) {
  const groups=items.filter(item=>["damedast.quick-links","damedast.bookmarks"].includes(item.widgetKey));
  if(!groups.length) return items;
  const result=items.filter(item=>!groups.includes(item));
  const all=groups.some(item=>item.widgetKey==="damedast.bookmarks");
  for(const record of records) {
    if(result.length>=150) break;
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
