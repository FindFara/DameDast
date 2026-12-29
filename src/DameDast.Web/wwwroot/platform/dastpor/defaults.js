import { instantiate } from "../shared/layout.js";
export const currentFinanceDefaults=Object.freeze(['dastpor.year-income','dastpor.year-expenses','dastpor.year-balance','dastpor.category-expenses']);
const legacy=Object.freeze(['net-worth','accounts','investments','monthly-income','monthly-expenses','cash-flow','installments','budget','recent-transactions'].map(key=>'dastpor.'+key));
// Only replace an untouched original preset; customized layouts remain intact.
export function refreshFinanceDefaults(layout,app){
 if(app.definition.key!=='dastpor' || layout.revision!==0 || layout.widgets.length!==legacy.length)return layout;
 if(app.defaults.length!==currentFinanceDefaults.length || !currentFinanceDefaults.every(key=>app.defaults.some(item=>item.widgetKey===key)))return layout;
 const positions=[[0,0],[8,0],[0,2],[4,2],[8,2],[0,4],[4,4],[8,4],[0,6]];
 if(layout.widgets.some(item=>{const index=legacy.indexOf(item.widgetKey);return index<0 || item.width!==(index===0?8:4) || item.height!==2 || item.positionX!==positions[index][0] || item.positionY!==positions[index][1];}))return layout;
 if(new Set(layout.widgets.map(item=>item.widgetKey)).size!==legacy.length || layout.widgets.some(item=>!legacy.includes(item.widgetKey)||item.configuration && Object.keys(item.configuration).length))return layout;
 return {...layout,widgets:instantiate(app.defaults)};
}
