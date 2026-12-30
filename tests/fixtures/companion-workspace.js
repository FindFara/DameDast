// Synthetic records for the UI smoke test; never loaded by the application.
import { WorkspaceGrid } from '/platform/shared/workspace.js';
import { companionDefaults } from '/platform/shared/companion-presets.js';
import { financeWidgets } from '/platform/dastpor/widgets.js';
import { productivityWidgets } from '/platform/sarosamoon/widgets.js';
import { languageWidgets } from '/platform/sarzaboon/widgets.js';
import { workspaceDock } from '/platform/shared/application-switcher.js';
import { workspaceIcon } from '/platform/shared/workspace-icons.js';
import { setLanguage } from '/i18n.js';
import { dateInMonth } from '/calendar.js';
setLanguage('fa');
const today='2026-12-31',now=new Date(today+'T12:00:00Z');
const key=new URLSearchParams(location.search).get('product')||'dastpor';
const empty=new URLSearchParams(location.search).has('empty');
const row=(id,kind,data)=>({id,kind,data,deleted:false});
const transaction=(id,type,amount,note,date=today,accountId='bank')=>row(id,'transaction',{type,amount:String(amount),category:type==='income'?'Salary':'Shopping',note,date,accountId});
const finance=[row('bank','account',{name:'حساب روزمره',openingBalance:'16500000'}),row('save','account',{name:'پس‌انداز',openingBalance:'35000000'}),row('cash','account',{name:'کیف پول',openingBalance:'850000'})];
for(let month=1;month<=9;month++){
 finance.push(transaction('salary-'+month,'income',33000000+month*1500000,'حقوق',dateInMonth('1405-'+String(month).padStart(2,'0'),10)));
 finance.push(transaction('cost-'+month,'expense',19000000+month*500000,'هزینه‌های ماه',dateInMonth('1405-'+String(month).padStart(2,'0'),18)));
}
finance.push(transaction('salary','income',55000000,'حقوق ماهانه','2026-12-25'),transaction('rent','expense',6500000,'اجارهٔ خانه','2026-12-26'),transaction('groceries','expense',1240000,'خرید روزانه','2026-12-28'),transaction('books','expense',435000,'خرید کتاب','2026-12-29'),transaction('project','income',12500000,'پروژهٔ مستقل','2026-12-30'),transaction('taxi','expense',115000,'رفت‌وآمد',today));
const tasks=['مرور برنامهٔ هفته','ارسال نسخهٔ جدید پروژه','نیم ساعت مطالعه','پیاده‌روی عصر','مرتب‌کردن یادداشت‌ها'].map((title,i)=>row('task-'+i,'calendarEvent',{kind:'task',title,startDate:today,repeat:'none',done:i<2}));
const productivity=[...tasks,row('note-one','note',{title:'ایده‌های نسخهٔ بعدی',body:'کمتر، اما بهتر.',status:'active'}),row('note-two','note',{title:'کتاب‌هایی که می‌خواهم بخوانم',body:'فهرست مطالعه',status:'active'}),row('note-three','note',{title:'یادداشت جلسهٔ امروز',body:'قدم بعدی را روشن کنیم.',status:'active'}),row('goal-one','personalGoal',{title:'ساخت نسخهٔ تازهٔ دم‌دست',progress:68}),row('goal-two','personalGoal',{title:'خواندن شش کتاب',progress:42}),row('habit-one','habit',{name:'مطالعه',startDate:'2026-12-01'}),row('habit-two','habit',{name:'پیاده‌روی',startDate:'2026-12-01'}),row('habit-three','habit',{name:'نوشتن',startDate:'2026-12-01'})];
for(const [i,date] of ['2026-12-25','2026-12-26','2026-12-28','2026-12-30',today].entries())productivity.push(row('habit-log-'+i,'habitLog',{habitId:'habit-one',date,done:true}));
const words=[{term:'steady',meaning:'پیوسته، ثابت',example:'Small steps, steady progress.'},{term:'focus',meaning:'تمرکز کردن',example:'Focus on one thing at a time.'},{term:'curious',meaning:'کنجکاو',example:'Stay curious and keep learning.'},{term:'within reach',meaning:'دم دست، در دسترس',example:'Keep your ideas within reach.'},{term:'thoughtful',meaning:'باملاحظه، متفکر'},{term:'habit',meaning:'عادت'}];
const language=[row('words-today','languageVocabulary',{date:today,title:'واژه‌های امروز',words}),row('word-goal','languageGoal',{dailyWords:10}),row('lesson-one','languageLesson',{title:'Present Perfect',topic:'از گذشته تا همین حالا',date:'2026-12-30'}),row('lesson-two','languageLesson',{title:'Simple Present',topic:'عادت‌ها و کارهای همیشگی',date:'2026-12-27'}),row('lesson-three','languageLesson',{title:'Conditionals',topic:'جمله‌های شرطی',date:'2026-12-24'}),row('essay-one','languageEssay',{title:'A small change',date:'2026-12-28',body:'Small changes make a difference.'})];
for(const [i,date] of ['2026-12-25','2026-12-26','2026-12-29'].entries())language.push(row('past-words-'+i,'languageVocabulary',{date,words:[{term:'word-'+i,meaning:'واژهٔ قبلی'}]}));
const records=empty?[]:({dastpor:finance,sarosamoon:productivity,sarzaboon:language}[key]);
const definitions=(await(await fetch('/__companion-catalog?product='+key)).json());
const grid=new WorkspaceGrid({save:async()=>{},reset:async()=>{},render(){render();},error:console.error,scope:()=> 'preview'});
const renderers={dastpor:financeWidgets,sarosamoon:productivityWidgets,sarzaboon:languageWidgets};
const layout={revision:0,widgets:companionDefaults(key).map((item,i)=>({...item,id:'preview-'+i}))};
const context={records,today,now,amountsVisible:true,connectedSnapshots:[],marketData:{}};
const apps=[{key:'damedast',route:'/',displayName:'DameDast',persianName:'دم‌دست',icon:'home'},...['dastpor','sarosamoon','sarzaboon'].map(key=>({key,route:'/'+key,displayName:key,persianName:key,icon:'tasks'}))].map(definition=>({definition,enabled:true}));
document.body.dataset.product=key;document.body.dataset.platformPage='workspace';
document.getElementById('platform-shell').innerHTML='<aside class="workspace-dock-shell">'+workspaceDock(apps,key,workspaceIcon,{authenticated:false},['dastpor','sarosamoon','sarzaboon'])+'</aside>';
function render(){
 const view=document.getElementById('view');grid.measure(view,layout);
 view.innerHTML=grid.markup(layout,definitions,(widget,item)=>renderers[key](widget.slice(key.length+1),{...context,widgetId:item.id,widgetSize:{width:item.width,height:item.height},widgetConfiguration:item.configuration,panel:item.widgetKey==='sarosamoon.notes'?{noteDraft:''}: {},draft:{}}));
 grid.attach(view,layout,definitions);
}
render();window.addEventListener('resize',render);
document.documentElement.dataset.ready='true';
