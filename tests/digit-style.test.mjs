import test from 'node:test';
import assert from 'node:assert/strict';
import { setLanguage, getLanguage, setDigitStyle, getDigitStyle, localizedNumber, locale } from '../src/DameDast.Web/wwwroot/i18n.js';
import { groupedNumeric, plainNumeric } from '../src/DameDast.Web/wwwroot/number-inputs.js';
import { money } from '../src/DameDast.Web/wwwroot/finance.js';
import { solarText, fromJalali } from '../src/DameDast.Web/wwwroot/calendar.js';
import { preferences, validatePreferences } from '../src/DameDast.Web/wwwroot/preferences.js';
import { validateBackup } from '../src/DameDast.Web/wwwroot/backup.js';

test('digit choice is independent of language and calendar while money, quantities and dates follow it',()=>{
  try{
    setLanguage('fa');setDigitStyle('en');
    assert.equal(getLanguage(),'fa');assert.equal(localizedNumber(1234),'1,234');assert.equal(money(987654),'987,654');
    assert.equal(solarText('2026-03-21'),'1 فروردین 1405');
    assert.equal(new Intl.DateTimeFormat(locale()).resolvedOptions().calendar,'persian');
    assert.equal(fromJalali(1405,1,1),'2026-03-21');
    assert.equal(groupedNumeric('۱۲۰۰۰٫۰۰۰۰۰۰۰۰۰۰۰۰۰۰۰۰۰۱','fa'),'12,000.000000000000000001');
    setLanguage('en');setDigitStyle('fa');
    assert.equal(getLanguage(),'en');assert.equal(localizedNumber(1234),'۱٬۲۳۴');assert.equal(money(987654),'۹۸۷٬۶۵۴');
    assert.equal(solarText('2026-03-21'),'۱ Farvardin ۱۴۰۵');
    assert.equal(plainNumeric(groupedNumeric('0.000000000000000001','en')),'0.000000000000000001');
    assert.equal(fromJalali(1405,1,1),'2026-03-21');
  }finally{setDigitStyle('auto');setLanguage('en');}
});
test('automatic style preserves legacy language behavior and digit choice survives preferences and backup validation',()=>{
  try{
    setDigitStyle('auto');setLanguage('fa');assert.equal(localizedNumber(123),'۱۲۳');
    setLanguage('en');assert.equal(localizedNumber(123),'123');
    const backup={format:'damdast-v2',records:[],canvases:[],preferences:{...preferences(),digits:'en',language:'fa'}};
    assert.equal(validateBackup(JSON.parse(JSON.stringify(backup))).preferences.digits,'en');
    assert.doesNotThrow(()=>validatePreferences(preferences()));
    assert.throws(()=>validatePreferences({...preferences(),digits:'invalid'}));
    setDigitStyle('fa');setDigitStyle('invalid');assert.equal(getDigitStyle(),'fa');
  }finally{setDigitStyle('auto');setLanguage('en');}
});
