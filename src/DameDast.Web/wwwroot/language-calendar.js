import {monthOf,monthControl,dateInMonth,daysInMonth,jalaliParts} from './calendar.js';
import {today,dateText} from './finance.js';
import {t,getLanguage,localizedNumber} from './i18n.js';
const tr=(en,fa)=>getLanguage()==='fa'?fa:en;
export function languageCalendar(c,date) {
 const month=monthOf(date),[year,number]=month.split('-').map(Number),first=dateInMonth(month,1),padding=(new Date(first+'T12:00:00Z').getUTCDay()+1)%7;
 const current=c.today||today(),kind=c.page==='languageVocabulary'?'languageVocabulary':'languageEssay';
 const done=new Set(c.records.filter(r=>!r.deleted&&r.kind===kind&&(kind==='languageEssay'?!!r.data.body?.trim():r.data.words?.length>0)).map(r=>r.data.date));
 const buttons=Array.from({length:daysInMonth(year,number)},(_,i)=>{
  const day=dateInMonth(month,i+1),complete=done.has(day),state=complete?'complete':day<current?'missed':'pending';
  const status=complete?tr('Done','انجام شده'):day<current?tr('Not done','انجام نشده'):tr('Not done yet','هنوز انجام نشده');
  return `<button type="button" data-lang-action="select-day" data-date="${day}" class="language-month-day is-${state}" aria-label="${dateText(day,true)} · ${status}" aria-pressed="${day===date}" ${day===current?'aria-current="date"':''}>${localizedNumber(i+1)}</button>`;
 }).join('');
 return `<section class="panel language-month-calendar" data-language-calendar><header><button type="button" class="icon-button" data-lang-action="language-month" data-step="-1" aria-label="${t('Previous month')}" ${month==='1378-01'?'disabled':''}>‹</button>${monthControl(month,'language-month')}<button type="button" class="icon-button" data-lang-action="language-month" data-step="1" aria-label="${t('Next month')}" ${month==='1479-12'?'disabled':''}>›</button></header><div class="language-month-grid" role="group" aria-label="${tr('Monthly practice','تمرین ماهانه')}">${['Sat','Sun','Mon','Tue','Wed','Thu','Fri'].map(day=>`<span class="habit-weekday">${t(day)}</span>`).join('')}${'<span aria-hidden="true"></span>'.repeat(padding)}${buttons}</div><footer><time datetime="${date}">${dateText(date,true)}</time><button type="button" class="primary language-day-add" data-lang-action="${kind==='languageEssay'?'new-essay':'edit-vocabulary'}" aria-label="${tr('Add or open this day','افزودن یا بازکردن این روز')}">+ <span>${tr('Add','افزودن')}</span></button></footer></section>`;
}
