import test from 'node:test';
import assert from 'node:assert/strict';
import {JSDOM} from 'jsdom';
import {renderMarkdown} from '../src/DameDast.Web/wwwroot/language-markdown.js';
import {renderLanguagePage} from '../src/DameDast.Web/wwwroot/language-ui.js';
import {LanguageController} from '../src/DameDast.Web/wwwroot/language-controller.js';
import {locateAnnotation,validateAnnotations} from '../src/DameDast.Web/wwwroot/lesson-annotations.js';

function browser(t) {
  const dom=new JSDOM('<!doctype html><body></body>',{url:'https://damedast.example'});
  const previous={document:globalThis.document,window:globalThis.window,localStorage:globalThis.localStorage};
  Object.assign(globalThis,{document:dom.window.document,window:dom.window,localStorage:dom.window.localStorage});
  dom.window.HTMLDialogElement.prototype.showModal=function(){this.open=true;};
  dom.window.HTMLDialogElement.prototype.close=function(){this.open=false;this.dispatchEvent(new dom.window.Event('close'));};
  t.after(()=>{Object.assign(globalThis,previous);dom.window.close();});
  return dom;
}
const lesson={id:'lesson-one',kind:'languageLesson',version:4,data:{title:'English grammar',fileName:'grammar.md',markdown:'# Grammar\n\n**Important**'}};

test('lesson cards show title and filename and use the existing confirmed deletion action for the correct record',t=>{
  browser(t);
  document.body.innerHTML=renderLanguagePage({page:'languageLessons',records:[lesson,{...lesson,id:'deleted',deleted:true}]},{date:'2026-12-04'});
  assert.equal(document.querySelectorAll('[data-lesson-card]').length,1);
  assert.equal(document.querySelector('h2').textContent,lesson.data.title);
  assert.equal(document.querySelector('.language-lesson-name small').textContent,lesson.data.fileName);
  const remove=document.querySelector('[data-action=delete]');
  assert.equal(remove.dataset.id,lesson.id);assert.ok(remove.querySelector('svg'));assert.ok(remove.getAttribute('aria-label'));
});

test('lesson reading fills the viewport, persists direction per file and returns to a normal editor',async t=>{
  browser(t);
  const context={page:'languageLessons',space:'guest',records:[lesson]};
  const controller=new LanguageController({context:()=>context,refresh(){},error(error){throw error;}});
  controller.openLesson(lesson,true,null);
  assert.ok(controller.dialog.classList.contains('language-reader-fullscreen'));
  assert.equal(controller.dialog.querySelector('.language-markdown h1').textContent,'Grammar');
  await controller.action(controller.dialog.querySelector('[data-lang-action=lesson-direction]'));
  assert.equal(controller.dialog.querySelector('.language-markdown').dir,'rtl');
  controller.dialog.close();controller.openLesson(lesson,true,null);
  assert.equal(controller.dialog.querySelector('.language-markdown').dir,'rtl');
  controller.dialog.close();controller.openLesson({...lesson,id:'other'},true,null);
  assert.equal(controller.dialog.querySelector('.language-markdown').dir,'auto');
  controller.dialog.close();controller.openLesson(lesson,false,null);
  assert.equal(controller.dialog.classList.contains('language-reader-fullscreen'),false);
  assert.equal(controller.dialog.querySelector('[name=markdown]').value,lesson.data.markdown);
});

test('standard Markdown renders nesting, tables, wrapped exports and safe HTML without executable content',t=>{
  browser(t);
  document.body.innerHTML=renderMarkdown('```markdown\n---\ntitle: Grammar\n---\n# Heading\n\n- Parent\n  - **Nested**\n\n- [x] Done\n\n| Word | Meaning |\n| --- | --- |\n| hello | سلام |\n\n<p dir="rtl">سلام <strong>دنیا</strong></p>\n\n<script>alert(1)</script><img src="x" onerror="alert(1)"><a href="javascript:alert(1)">bad</a>\n```');
  assert.equal(document.querySelector('h1').textContent,'Heading');
  assert.ok(document.querySelector('ul ul li strong'));
  assert.ok(document.body.textContent.includes('☑ Done'));
  assert.ok(document.querySelector('.language-table-wrap table'));
  assert.equal(document.querySelector('p[dir=rtl] strong').textContent,'دنیا');
  assert.equal(document.querySelector('script,[onerror],a[href^="javascript:"]'),null);
  assert.ok(!document.body.textContent.includes('title: Grammar'));
});

test('selected text across bold formatting saves a yellow highlight and meaning, reopens and removes without rewriting Markdown',async t=>{
  browser(t);
  const record={...structuredClone(lesson),data:{...lesson.data,markdown:'# Title\n\nHello **world** and more'}};
  const context={page:'languageLessons',space:'guest',records:[record]};let saves=0;
  const controller=new LanguageController({context:()=>context,refresh(){},error(error){throw error;},async save(kind,data,id,remove,version,scope){
    assert.equal(kind,'languageLesson');assert.equal(scope,'guest');assert.equal(id,record.id);assert.equal(version,record.version);assert.equal(remove,false);
    record.data=structuredClone(data);record.version++;saves++;
  }});
  controller.openLesson(record,true,null);
  let reader=controller.lessonReader;
  const p=reader.article.querySelector('p'),range=document.createRange();range.setStart(p.firstChild,0);range.setEnd(p.querySelector('strong').firstChild,5);
  window.getSelection().addRange(range);reader.capture();await reader.action('highlight');
  assert.equal(record.data.annotations[0].text,'Hello world');assert.equal(reader.article.querySelectorAll('mark[data-lesson-mark]').length,2);
  reader.selectMark(record.data.annotations[0].id);reader.root.querySelector('[data-lesson-meaning]').value='سلام دنیا <script>bad</script>';await reader.action('save');
  assert.equal(record.data.markdown,'# Title\n\nHello **world** and more');
  controller.dialog.close();controller.openLesson(record,true,null);reader=controller.lessonReader;
  assert.equal(reader.article.querySelectorAll('mark[data-lesson-mark]').length,2);assert.equal(reader.article.querySelector('script'),null);
  reader.selectMark(record.data.annotations[0].id);assert.equal(reader.root.querySelector('textarea').value,'سلام دنیا <script>bad</script>');
  await reader.action('remove');assert.equal(record.data.annotations.length,0);assert.equal(reader.article.querySelector('mark[data-lesson-mark]'),null);assert.equal(reader.article.querySelector('strong').textContent,'world');assert.equal(saves,3);
});

test('annotation anchors relocate with context and refuse ambiguous words; invalid metadata is rejected',()=>{
  const a={id:crypto.randomUUID(),start:4,text:'word',prefix:'the ',suffix:' here',meaning:'واژه'};
  assert.equal(locateAnnotation('prefix the word here',a),11);
  assert.equal(locateAnnotation('word and word',a),-1);
  validateAnnotations([a]);assert.throws(()=>validateAnnotations([a,a]));assert.throws(()=>validateAnnotations([{...a,start:-1}]));assert.throws(()=>validateAnnotations([{...a,meaning:'x'.repeat(501)}]));
});

test('a reader cannot save annotations into another account or an edited lesson',async t=>{
  browser(t);const record=structuredClone(lesson),context={space:'one',records:[record]};let saves=0;
  const controller=new LanguageController({context:()=>context,refresh(){},error(error){throw error;},async save(){saves++;}});
  controller.openLesson(record,true,null);const reader=controller.lessonReader;
  reader.selection={id:crypto.randomUUID(),start:0,text:'Grammar',prefix:'',suffix:'',meaning:''};
  context.space='two';await assert.rejects(reader.action('highlight'));assert.equal(saves,0);assert.equal(reader.article.querySelector('mark[data-lesson-mark]'),null);
  context.space='one';record.data.markdown='# Changed';await assert.rejects(reader.action('highlight'));assert.equal(saves,0);
});

test('a lesson can be written inside the app without importing a file',async t=>{
  browser(t);const context={page:'languageLessons',space:'guest',records:[]};let saved;
  const controller=new LanguageController({context:()=>context,refresh(){},error(error){throw error;},async save(kind,data,id,remove,version){assert.equal(version,0);saved={id,kind,data,version:1};context.records.push(saved);}});
  document.body.innerHTML=controller.render(context);
  await controller.action(document.querySelector('[data-lang-action=new-lesson]'));
  controller.dialog.querySelector('[name=title]').value='My own lesson';
  controller.dialog.querySelector('[name=markdown]').value='A note with **important words**.';
  await controller.save();assert.equal(saved.kind,'languageLesson');assert.equal(saved.data.title,'My own lesson');assert.equal(saved.data.fileName,'');
  controller.openLesson(saved,true,null);assert.equal(controller.dialog.querySelector('.language-markdown strong').textContent,'important words');
});

test('daily essays separate writing and mistakes in full-screen tabs while preserving drafts',async t=>{
  browser(t);
  const vocabulary={id:crypto.randomUUID(),kind:'languageVocabulary',version:1,data:{date:'2026-12-04',title:'Practice',topic:'My day',words:[{term:'happy',meaning:'خوشحال',example:''}],read:false}};
  const essay={id:crypto.randomUUID(),kind:'languageEssay',version:1,data:{date:'2026-12-04',title:'My essay',body:'I is happy.',vocabularyId:vocabulary.id,assignedWords:vocabulary.data.words,corrections:[{id:crypto.randomUUID(),start:2,end:4,original:'is',replacement:'am',explanation:'Use am with I.'}],reviewed:false,reviewNotes:'Verb agreement'}};
  const context={page:'languageEssays',space:'guest',records:[vocabulary,essay]};
  const controller=new LanguageController({context:()=>context,refresh(){},error(error){throw error;}});
  await controller.action({dataset:{langAction:'open-essay-errors',id:essay.id}});
  assert.ok(controller.dialog.classList.contains('language-essay-fullscreen'));
  assert.equal(controller.dialog.querySelectorAll('[role=tab]').length,2);
  assert.equal(controller.dialog.querySelector('[data-lang-action=review-mode]').getAttribute('aria-selected'),'true');
  assert.equal(controller.dialog.querySelector('[data-essay-write]').hidden,true);
  assert.equal(controller.dialog.querySelector('[data-reviewed-body] del').textContent,'is');
  assert.equal(controller.dialog.querySelector('[data-reviewed-body] strong').textContent,'am');
  assert.ok(!controller.dialog.querySelector('[data-reviewed-body]').textContent.includes('I is happy.'));
  assert.equal(controller.dialog.querySelector('[name=reviewNotes]').readOnly,true);
  assert.equal(controller.dialog.querySelector('[data-review-editor]').hidden,true);
  assert.equal(controller.dialog.querySelector('[data-review-reading]').textContent,'Verb agreement');
  assert.equal(controller.dialog.querySelector('button[type=submit]').hidden,true);
  await controller.action(controller.dialog.querySelector('[data-lang-action=edit-review]'));
  assert.equal(controller.dialog.querySelector('[name=reviewNotes]').readOnly,false);
  assert.equal(controller.dialog.querySelector('[data-review-editor]').hidden,false);
  assert.equal(controller.dialog.querySelector('button[type=submit]').hidden,false);
  controller.dialog.querySelector('[name=reviewNotes]').value='Keep this explanation';
  controller.setEssayMode(false);controller.dialog.querySelector('[name=body]').value='I am happy.';
  controller.setEssayMode(true);
  assert.equal(controller.dialog.querySelector('[name=reviewNotes]').value,'Keep this explanation');
  assert.equal(controller.active.data.body,'I am happy.');
  assert.equal(controller.dialog.querySelector('[data-review-reading]').textContent,'Keep this explanation');
  assert.equal(controller.dialog.querySelector('[name=reviewNotes]').readOnly,true);
  const tab=controller.dialog.querySelector('[data-lang-action=review-mode]');
  tab.dispatchEvent(new window.KeyboardEvent('keydown',{key:'Home',bubbles:true}));
  assert.equal(controller.active.essayMode,'write');
  controller.dialog.close();
  controller.openLesson(lesson,true,null);assert.equal(controller.dialog.classList.contains('language-essay-fullscreen'),false);
});
