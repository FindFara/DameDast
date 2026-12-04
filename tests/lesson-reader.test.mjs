import test from 'node:test';
import assert from 'node:assert/strict';
import {JSDOM} from 'jsdom';
import {renderMarkdown} from '../src/DameDast.Web/wwwroot/language-markdown.js';
import {renderLanguagePage} from '../src/DameDast.Web/wwwroot/language-ui.js';
import {LanguageController} from '../src/DameDast.Web/wwwroot/language-controller.js';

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
