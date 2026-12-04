import {renderMarkdown} from './language-markdown.js';
import {escapeHtml as esc} from './finance.js';
import {getLanguage} from './i18n.js';
const tr=(en,fa)=>getLanguage()==='fa'?fa:en;
export function validateAnnotations(items) {
  if(items==null)return;
  if(!Array.isArray(items)||items.length>200||new Set(items.map(a=>a?.id)).size!==items.length||items.some(a=>!a||typeof a.id!=='string'||!/^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/i.test(a.id)||/^0{8}-0{4}-0{4}-0{4}-0{12}$/.test(a.id)||!Number.isInteger(a.start)||a.start<0||a.start>400000||typeof a.text!=='string'||!a.text.trim()||a.text.length>2000||['prefix','suffix','meaning'].some(k=>typeof a[k]!=='string'||a[k].length>(k==='meaning'?500:40)))||items.reduce((sum,a)=>sum+a.text.length+a.meaning.length,0)>40000)throw Error(tr('Invalid lesson highlights.','علامت‌های جزوه معتبر نیستند.'));
}
export function locateAnnotation(text,a) {
  const matches=[];let index=text.indexOf(a.text);
  while(index!==-1){matches.push(index);index=text.indexOf(a.text,index+1);}
  const contextual=matches.filter(i=>(!a.prefix||text.slice(0,i).endsWith(a.prefix))&&(!a.suffix||text.slice(i+a.text.length).startsWith(a.suffix)));
  if(contextual.includes(a.start))return a.start;
  if(contextual.length===1)return contextual[0];
  return matches.length===1?matches[0]:-1;
}
export function applyAnnotations(article,items=[]) {
  for(const mark of article.querySelectorAll('mark[data-lesson-mark]'))mark.replaceWith(...mark.childNodes);
  article.normalize();
  const text=article.textContent;
  for(const a of items){
    const start=locateAnnotation(text,a);if(start<0)continue;const end=start+a.text.length;
    const walker=article.ownerDocument.createTreeWalker(article,4);let node,offset=0;const segments=[];
    while((node=walker.nextNode())){const next=offset+node.length;if(next>start&&offset<end)segments.push({node,from:Math.max(0,start-offset),to:Math.min(node.length,end-offset)});offset=next;}
    for(const segment of segments.reverse()){
      const middle=segment.node.splitText(segment.from);middle.splitText(segment.to-segment.from);
      const mark=article.ownerDocument.createElement('mark');mark.dataset.lessonMark=a.id;mark.tabIndex=0;mark.setAttribute('role','button');mark.title=a.meaning||tr('Edit highlight','ویرایش هایلایت');mark.setAttribute('aria-label',`${a.text}${a.meaning?' — '+a.meaning:''}`);middle.replaceWith(mark);mark.append(middle);
    }
  }
}
export function lessonReaderMarkup(data,direction='auto') {
  return `<section data-lesson-reader><div class="lesson-reading-tools" role="toolbar" aria-label="${tr('Reading tools','ابزار خواندن')}"><button type="button" data-lesson-tool="highlight" disabled>${tr('Highlight','هایلایت زرد')}</button><button type="button" data-lesson-tool="meaning" disabled>${tr('Add meaning','افزودن معنی')}</button><button type="button" data-lesson-tool="remove" disabled>${tr('Remove','حذف علامت')}</button><span data-lesson-selection dir="auto">${tr('Select a word or passage','واژه یا متن را انتخاب کن')}</span></div><div class="lesson-meaning-editor" hidden><label>${tr('Meaning','معنی')}<textarea data-lesson-meaning maxlength="500" rows="2" dir="auto"></textarea></label><button type="button" data-lesson-tool="save">${tr('Save meaning','ثبت معنی')}</button><button type="button" data-lesson-tool="cancel">${tr('Cancel','انصراف')}</button></div><p class="lesson-annotation-error" role="alert"></p><article class="language-markdown" dir="${direction}">${renderMarkdown(data.markdown)}</article></section>`;
}
export class LessonReader {
  constructor(root,{data,save,busy=()=>{}}){
    this.root=root;this.article=root.querySelector('.language-markdown');this.data=data;this.save=save;this.busy=busy;this.selection=null;this.saving=false;this.listeners=[];
    const listen=(target,type,fn)=>{target.addEventListener(type,fn);this.listeners.push(()=>target.removeEventListener(type,fn));};
    listen(root.ownerDocument,'selectionchange',()=>this.capture());
    listen(this.article,'mouseup',()=>this.capture());listen(this.article,'keyup',()=>this.capture());
    listen(root,'pointerdown',event=>{if(event.target.closest('button[data-lesson-tool]'))event.preventDefault();});
    listen(root,'click',event=>{const mark=event.target.closest('[data-lesson-mark]');if(mark){this.selectMark(mark.dataset.lessonMark);return;}const button=event.target.closest('[data-lesson-tool]');if(button)void this.action(button.dataset.lessonTool).catch(error=>this.error(error));});
    listen(this.article,'keydown',event=>{const mark=event.target.closest('[data-lesson-mark]');if(mark&&['Enter',' '].includes(event.key)){event.preventDefault();this.selectMark(mark.dataset.lessonMark);}});
    applyAnnotations(this.article,data.annotations||[]);
  }
  destroy(){for(const remove of this.listeners)remove();}
  error(error){this.root.querySelector('.lesson-annotation-error').textContent=error.message;}
  capture(){
    if(this.saving)return;const selection=this.root.ownerDocument.defaultView.getSelection();
    if(!selection?.rangeCount||selection.isCollapsed)return;
    const range=selection.getRangeAt(0);if(!this.article.contains(range.startContainer)||!this.article.contains(range.endContainer))return;
    const before=range.cloneRange();before.selectNodeContents(this.article);before.setEnd(range.startContainer,range.startOffset);
    const text=range.toString();if(!text.trim()||text.length>2000)return;
    const start=before.toString().length,full=this.article.textContent;
    const existing=(this.data.annotations||[]).find(a=>locateAnnotation(full,a)===start&&a.text===text);
    this.selection=existing||{id:crypto.randomUUID(),start,text,prefix:full.slice(Math.max(0,start-32),start),suffix:full.slice(start+text.length,start+text.length+32),meaning:''};this.update();
  }
  update(){
    this.root.querySelector('[data-lesson-selection]').textContent=this.selection?.text||tr('Select a word or passage','واژه یا متن را انتخاب کن');
    for(const button of this.root.querySelectorAll('[data-lesson-tool]'))button.disabled=this.saving||(!this.selection&&['highlight','meaning','remove'].includes(button.dataset.lessonTool))||(button.dataset.lessonTool==='remove'&&!(this.data.annotations||[]).some(a=>a.id===this.selection?.id));
  }
  selectMark(id){if(this.saving)return;this.selection=(this.data.annotations||[]).find(a=>a.id===id);if(!this.selection)return;this.update();this.openMeaning();}
  openMeaning(){const editor=this.root.querySelector('.lesson-meaning-editor');editor.hidden=false;editor.querySelector('textarea').value=this.selection.meaning||'';editor.scrollIntoView?.({block:'nearest'});editor.querySelector('textarea').focus();}
  async action(action){
    if(this.saving)return;
    if(action==='cancel'){this.root.querySelector('.lesson-meaning-editor').hidden=true;return;}
    if(!this.selection)return;
    if(action==='meaning'){this.openMeaning();return;}
    const current=this.data.annotations||[];let next;
    if(action==='remove')next=current.filter(a=>a.id!==this.selection.id);
    else if(action==='save'||action==='highlight'){
      const full=this.article.textContent,start=locateAnnotation(full,this.selection);
      if(start<0)throw Error(tr('Select the text again.','متن را دوباره انتخاب کن.'));
      if(current.some(a=>a.id!==this.selection.id&&locateAnnotation(full,a)>=0&&start<locateAnnotation(full,a)+a.text.length&&start+this.selection.text.length>locateAnnotation(full,a)))throw Error(tr('Edit the existing highlight instead.','علامت موجود را ویرایش کن.'));
      const item={...this.selection,start,meaning:action==='save'?this.root.querySelector('[data-lesson-meaning]').value.trim():this.selection.meaning};
      if(action==='save'&&!item.meaning)throw Error(tr('Enter a meaning.','معنی را وارد کن.'));
      next=[...current.filter(a=>a.id!==item.id),item];
    }else return;
    validateAnnotations(next);this.saving=true;this.busy(true);this.update();this.root.querySelector('.lesson-annotation-error').textContent='';
    try{const updated=await this.save(next);this.data=updated||{...this.data,annotations:next};applyAnnotations(this.article,this.data.annotations||[]);this.selection=null;this.root.querySelector('.lesson-meaning-editor').hidden=true;this.root.ownerDocument.defaultView.getSelection()?.removeAllRanges();}
    finally{this.saving=false;this.busy(false);this.update();}
  }
}
