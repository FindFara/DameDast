export const widgetCategories=Object.freeze([
 {key:'all',english:'All',persian:'همه'},
 {key:'time',english:'Time and date',persian:'زمان و تاریخ'},
 {key:'tech',english:'Tools and tech',persian:'ابزار و تک'},
 {key:'information',english:'Information and media',persian:'اطلاعات و رسانه'},
 {key:'programming',english:'Programming',persian:'برنامه‌نویسی'},
].map(Object.freeze));
const timeWidgets=new Set(['damedast.clock','damedast.analog-clock','damedast.digital-clock','damedast.tall-clock','damedast.flip-clock','damedast.dot-clock','damedast.calendar','damedast.gregorian-calendar','damedast.day-calendar','damedast.gregorian-day-calendar','damedast.stopwatch','damedast.timer','sarosamoon.reminders','sarzaboon.study-calendar']);
const techWidgets=new Set(['damedast.network','damedast.tools']);
const programmingWidgets=new Set(['damedast.json-formatter','damedast.timestamp','damedast.uuid','damedast.jwt-decoder']);
export function widgetLibraryGroup(key) {
 if(programmingWidgets.has(key))return 'programming';
 if(timeWidgets.has(key))return 'time';
 if(techWidgets.has(key))return 'tech';
 if(key==='damedast.translator' || key.startsWith('sarosamoon.') || key.startsWith('sarzaboon.'))return 'lifestyle';
 return 'information';
}
export function countWidgetCategories(definitions) {
 const counts={lifestyle:0,...Object.fromEntries(widgetCategories.map(category=>[category.key,0]))};
 for(const key of new Set(definitions.map(type=>type.key))){counts.all++;counts[widgetLibraryGroup(key)]++;}
 return counts;
}
export const matchesWidgetLibrary=(key,label,group,query)=>(group==='all' || widgetLibraryGroup(key)===group) && label.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase());
export function nextWidgetCategory(counts,current,key,rtl=false) {
 if(!['ArrowLeft','ArrowRight','Home','End'].includes(key))return null;
 const enabled=widgetCategories.filter(category=>category.key==='all' || counts[category.key]>0).map(category=>category.key);
 const index=Math.max(0,enabled.indexOf(current)),step=(key==='ArrowRight'?1:-1)*(rtl?-1:1);
 return enabled[key==='Home'?0:key==='End'?enabled.length-1:(index+step+enabled.length)%enabled.length];
}
