import { instantiate } from './layout.js';
import { companionDefaults, samePlacements } from './companion-presets.js';

function packed(key, specs, columns=15) {
  const placed=[];
  for(const [name,width,height] of specs) {
    let result;
    for(let y=0;y+height<=10 && !result;y++)for(let x=0;x+width<=columns;x++) {
      const item={widgetKey:`${key}.${name}`,positionX:x,positionY:y,width,height};
      if(placed.every(old=>x>=old.positionX+old.width || old.positionX>=x+width || y>=old.positionY+old.height || old.positionY>=y+height)){result=item;break;}
    }
    if(!result)return [];
    placed.push(result);
  }
  return placed;
}
const financeKeys=['net-worth','accounts','investments','monthly-income','monthly-expenses','cash-flow','installments','budget','recent-transactions'];
const oldFinancePositions=[[0,0],[8,0],[0,2],[4,2],[8,2],[0,4],[4,4],[8,4],[0,6]];
const oldFinance=financeKeys.map((name,i)=>({widgetKey:`dastpor.${name}`,width:i?4:8,height:2,positionX:oldFinancePositions[i][0],positionY:oldFinancePositions[i][1]}));
const oldCharts=['year-income','year-expenses','year-balance','category-expenses'].map((name,i)=>({widgetKey:`dastpor.${name}`,width:6,height:4,positionX:i%2*6,positionY:Math.floor(i/2)*4}));
const oldTasks=[['tasks',3,6],['today',6,2],['notes',3,4],...['routines','habits','goals','reminders','daily-progress'].map(name=>[name,4,2])];
const oldLanguage=[['daily-words',8,2],...['flashcards','review','grammar','learning-progress','study-calendar'].map(name=>[name,4,2])];
const previous={dastpor:[oldFinance,oldCharts],sarosamoon:[packed('sarosamoon',oldTasks),packed('sarosamoon',oldTasks,12)],sarzaboon:[packed('sarzaboon',oldLanguage),packed('sarzaboon',oldLanguage,12)]};

// Only known, untouched revision-zero presets migrate. User arrangements remain intact.
export function refreshCompanionDefaults(layout,app) {
  const key=app.definition.key,expected=companionDefaults(key);
  if(!expected.length || layout.revision!==0 || !samePlacements(app.defaults,expected))return layout;
  if(layout.widgets.some(item=>item.configuration && Object.keys(item.configuration).length))return layout;
  if(!(previous[key] || []).some(old=>old.length && samePlacements(layout.widgets,old)))return layout;
  const existing=new Map(layout.widgets.map(item=>[item.widgetKey,item.id]));
  return {...layout,widgets:instantiate(app.defaults).map(item=>({...item,id:existing.get(item.widgetKey)||item.id}))};
}
