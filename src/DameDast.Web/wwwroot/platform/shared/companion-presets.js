// The three companion boards share a quiet summary / main / supporting structure.
// Values are [widget key, x, y, width, height] on the base 15 × 10 grid.
export const companionPresets = Object.freeze({
  dastpor: [
    ['net-worth',10,0,5,2], ['monthly-income',5,0,5,2], ['monthly-expenses',0,0,5,2],
    ['year-balance',0,2,9,4], ['recent-transactions',9,2,6,7], ['accounts',0,6,9,3],
  ],
  sarosamoon: [
    ['today',10,0,5,2], ['daily-progress',5,0,5,2], ['habits',0,0,5,2],
    ['tasks',0,2,9,4], ['notes',9,2,6,7], ['goals',0,6,9,3],
  ],
  sarzaboon: [
    ['learning-progress',10,0,5,2], ['flashcards',5,0,5,2], ['study-calendar',0,0,5,2],
    ['daily-words',0,2,9,4], ['grammar',9,2,6,7], ['translator',0,6,9,3],
  ],
});

export function companionDefaults(key) {
  return companionPresets[key]?.map(([name,positionX,positionY,width,height]) => ({
    widgetKey:`${key}.${name}`,positionX,positionY,width,height,configuration:null,
  })) || [];
}

export function samePlacements(items, expected) {
  return items.length === expected.length && new Set(items.map(item=>item.widgetKey)).size === expected.length && expected.every(next => {
    const old=items.find(item=>item.widgetKey===next.widgetKey);
    return old && ['positionX','positionY','width','height'].every(key=>old[key]===next[key]);
  });
}

export const isCompanionPreset = layout => !!layout?.widgets?.length && Object.keys(companionPresets)
  .some(key=>samePlacements(layout.widgets,companionDefaults(key)));

// Cached catalogs use current defaults immediately, even before the next API read.
export function companionCatalog(app) {
  const defaults=companionDefaults(app.definition?.key);
  if(!defaults.length || defaults.some(item=>!app.widgets.some(type=>type.key===item.widgetKey)))return app;
  return {...app,defaults,widgets:app.widgets.map(type=>{
    const size=defaults.find(item=>item.widgetKey===type.key);
    return size ? {...type,defaultSize:{width:size.width,height:size.height}} : type;
  })};
}

// Keep the 15-column board stable while moving/resizing within its base bounds.
export function usesCompanionGrid(layout) {
 const items=layout?.widgets;
 if(!Array.isArray(items)||!items.length)return false;
 const key=items[0].widgetKey?.split('.')[0];
 return !!companionPresets[key] && items.every(item=>item.widgetKey.startsWith(key+'.') && (item.positionX<0 || item.positionX+item.width<=15));
}
