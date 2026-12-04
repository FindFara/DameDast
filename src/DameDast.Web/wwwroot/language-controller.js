import { showFeedback } from "./feedback.js";
import { closeIcon } from "./ui-icons.js";
import { t } from "./i18n.js";
import { today, escapeHtml as esc } from "./finance.js";
import { shiftDay } from "./planner.js";
import {monthOf,shiftMonth,dateInMonth,jalaliParts,updateCalendarControl} from "./calendar.js";
import {directionShortcut,textDirection} from "./text-direction.js";
import {
  dailyVocabulary,
  validateLanguage,
  parseWordLines,
  rebaseCorrections,
  usedWords,
  wordCount,
} from "./language-model.js";
import {
  renderLanguagePage,
  tr,
  langButton,
  wordChips,
  correctionList,
} from "./language-ui.js";
import { LessonReader, lessonReaderMarkup } from "./lesson-annotations.js";

export class LanguageController {
  constructor(callbacks) {
    this.callbacks = callbacks;
    this.date = today();
    this.search = "";
    this.active = null;
    document.addEventListener("click", (event) => {
      const button = event.target.closest("[data-lang-action]");
      if (button) void this.action(button).catch((error) => this.error(error));
    });
    document.addEventListener("input", (event) => this.input(event));
    document.addEventListener("keydown", event => { if(this.active && event.target.closest?.("[data-language-form]")) directionShortcut(event,input=>this.input({target:input})); });
    document.addEventListener("change", (event) => {
      if(event.target.closest?.('[data-language-calendar]') && event.target.matches('[data-solar-year],[data-solar-month]')) {
        const result=updateCalendarControl(event.target);this.date=dateInMonth(result.value,jalaliParts(this.date).day);this.callbacks.refresh();return;
      }
      if (event.target.matches("[data-language-file]"))
        void this.importFiles([...event.target.files]).catch((error) =>
          this.error(error),
        );
      if (event.target.name === "language-day") {
        this.date = event.target.value;
        this.callbacks.refresh();
      }
    });
    document.addEventListener("submit", (event) => {
      if (event.target.matches("[data-language-form]")) {
        event.preventDefault();
        void this.save().catch((error) => this.error(error));
      }
    });
    window.addEventListener("beforeunload", () => this.capture());
    window.addEventListener("resize", () => { if(this.dialog?.open && this.active?.kind === "languageEssay") this.updateReviewState(); });
  }
  render(c) {
    return renderLanguagePage(c, this);
  }
  capture() {
    const a = this.active;
    if (!a || a.mode === "read" || !this.dialog?.open) return;
    const form = this.dialog.querySelector("form");
    if (!form) return;
    if (a.kind === "languageEssay") {
      const next = form.elements.body.value;
      a.data.corrections = rebaseCorrections(
        a.data.body,
        next,
        a.data.corrections,
      );
      const notes = form.elements.reviewNotes.value;
      if (next !== a.data.body || notes !== a.data.reviewNotes)
        a.data.reviewed = false;
      a.data.reviewNotes = notes;
      a.data.body = next;
      a.data.title = form.elements.title.value.trim();
      a.data.bodyDirection=textDirection(form.elements.body.dir,"ltr");
      a.data.reviewDirection=textDirection(form.elements.reviewNotes.dir);
      a.data.titleDirection=textDirection(form.elements.title.dir);
    } else if (a.kind === "languageVocabulary") {
      a.data.title = form.elements.title.value.trim();
      a.data.topic = form.elements.topic.value;
      a.wordLines = form.elements.words.value;
      a.data.titleDirection=textDirection(form.elements.title.dir);a.data.topicDirection=textDirection(form.elements.topic.dir,"ltr");a.data.wordsDirection=textDirection(form.elements.words.dir,"ltr");
    } else {
      a.data.title = form.elements.title.value.trim();
      a.data.markdown = form.elements.markdown.value;
      a.data.titleDirection=textDirection(form.elements.title.dir);a.data.markdownDirection=textDirection(form.elements.markdown.dir);
    }
    try {
      localStorage.setItem(
        a.key,
        JSON.stringify({
          id: a.id,
          version: a.version,
          data: a.data,
          vocabulary: a.vocabulary,
          wordLines: a.wordLines,
          essayMode: a.essayMode,
        }),
      );
    } catch {
      this.status(
        tr(
          "Draft could not be saved on this device. Keep this window open until saving succeeds.",
          "پیش‌نویس روی دستگاه ذخیره نشد؛ تا ذخیرهٔ موفق این پنجره را باز نگه دار.",
        ),
        true,
      );
    }
    if (a.space !== this.callbacks.context().space) this.dialog.close();
  }
  input(event) {
    if (event.target.matches("[data-language-search]")) {
      this.search = event.target.value;
      this.filterLessons();
      return;
    }
    if (event.target.closest("[data-language-form]")) {
      this.capture();
      this.updateEssay();
    }
  }
  filterLessons() {
    const c = this.callbacks.context(),
      query = this.search.trim().toLowerCase();
    let count = 0;
    for (const card of document.querySelectorAll("[data-lesson-card]")) {
      const r = c.records.find((r) => r.id === card.dataset.lessonCard);
      card.hidden = !`${r?.data.title} ${r?.data.fileName || ""} ${r?.data.markdown}`
        .toLowerCase()
        .includes(query);
      if (!card.hidden) count++;
    }
    const empty = document.querySelector("[data-lessons-no-results]");
    if (empty) empty.hidden = count > 0 || !query;
  }
  async action(button) {
    const action = button.dataset.langAction,
      c = this.callbacks.context();
    if (
      action === "previous-day" ||
      action === "next-day" ||
      action === "today" ||
      action === "select-day"
    ) {
      this.date =
        action === "today"
          ? today()
          : action === "select-day"
            ? button.dataset.date
            : shiftDay(this.date, action === "previous-day" ? -1 : 1);
      this.callbacks.refresh();
      return;
    }
    if(action==='language-month') {this.date=dateInMonth(shiftMonth(monthOf(this.date),Number(button.dataset.step)),jalaliParts(this.date).day);this.callbacks.refresh();return;}
    if (action === "new-lesson") {
      this.openLesson({id:crypto.randomUUID(),kind:"languageLesson",version:0,data:{title:"",markdown:"",fileName:""}}, false, button);
      return;
    }
    if (action === "import") {
      document.querySelector("[data-language-file]")?.click();
      return;
    }
    if (action === "new-essay") {
      if(!dailyVocabulary(c.records,this.date).id && !c.records.some(r=>!r.deleted && r.kind==='languageEssay' && r.data.date===this.date))this.openVocabulary(button);
      else this.openEssay(this.date, button);
      return;
    }
    if (action === "open-essay" || action === "open-essay-errors") {
      const r = c.records.find((r) => r.id === button.dataset.id);
      if (r) this.openEssay(r.data.date, button, action === "open-essay-errors" ? "review" : "write");
      return;
    }
    if (action === "edit-vocabulary") {
      this.openVocabulary(button);
      return;
    }
    if (action === "read-words") {
      const r = dailyVocabulary(c.records, this.date);
      if (!r.id) { this.openVocabulary(button); return; }
      await this.callbacks.save(
        "languageVocabulary",
        { ...r.data, read: !r.data.read },
        r.id || crypto.randomUUID(),
        false,
        r.version,
        c.space,
      );
      return;
    }
    if (action === "read-lesson" || action === "edit-lesson") {
      const r = c.records.find((r) => r.id === button.dataset.id);
      if (r) this.openLesson(r, action === "read-lesson", button);
      return;
    }
    if (action === "lesson-direction") {
      const a = this.active;
      if (a?.kind !== "languageLesson" || a.mode !== "read") return;
      a.readingDirection = a.readingDirection === "rtl" ? "ltr" : "rtl";
      this.dialog.querySelector(".language-markdown").dir = a.readingDirection;
      button.setAttribute("aria-pressed", String(a.readingDirection === "rtl"));
      try { localStorage.setItem(`damedast-language-reading:${encodeURIComponent(a.space)}:${a.id}`, a.readingDirection); } catch {}
      return;
    }
    if (action === "close") {
      if (!this.saving) {
        this.capture();
        this.dialog.close();
      }
      return;
    }
    if(action === "edit-essay") {if(this.active?.kind==='languageEssay' && !this.saving){this.capture();this.active.essayEditing=!this.active.essayEditing;this.updateEssay();if(this.active.essayEditing)this.dialog.querySelector('[name=body]').focus();}return;}
    if (action === "edit-review") { this.setReviewEditing(!this.active?.reviewEditing); return; }
    if (action === "done-reviewed") {
      await this.save(true);
      return;
    }
    if (action === "download-lesson") {
      const r = c.records.find((r) => r.id === button.dataset.id);
      if (r) {
        const url = URL.createObjectURL(
            new Blob([r.data.markdown], {
              type: "text/markdown;charset=utf-8",
            }),
          ),
          link = document.createElement("a");
        link.href = url;
        link.download = r.data.fileName || `${r.data.title}.md`;
        link.click();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
      }
      return;
    }
  }
  restoreDraft(a) {
    a.key = `damedast-language-draft:${encodeURIComponent(a.space)}:${a.kind}:${a.kind === "languageLesson" ? a.id : a.data.date}`;
    try {
      const saved = JSON.parse(localStorage.getItem(a.key) || "null");
      if (saved && saved.data && saved.id) {
        Object.assign(a, saved);
      }
    } catch {}
    return a;
  }
  openEssay(date, opener, pane = "write") {
    const c = this.callbacks.context(),
      record = c.records.find(
        (r) => !r.deleted && r.kind === "languageEssay" && r.data.date === date,
      ),
      vocabulary = dailyVocabulary(c.records, date);
    if (!record && !vocabulary.id) {
      this.date = date; this.openVocabulary(opener);
      this.status(tr("Add your words first.", "اول کلمات این روز را وارد کن."));
      return;
    }
    const a = this.restoreDraft({
      kind: "languageEssay",
      id: record?.id || crypto.randomUUID(),
      version: record?.version || 0,
      space: c.space,
      vocabulary: {
        ...structuredClone(vocabulary),
        id: record?.data.vocabularyId || vocabulary.id || crypto.randomUUID(),
      },
      data: record
        ? structuredClone(record.data)
        : {
            date,
            title: "",
            body: "",
            vocabularyId: vocabulary.id || null,
            assignedWords: structuredClone(vocabulary.data.words),
            corrections: [],
            reviewed: false,
            reviewNotes: "",
          },
    });
    a.essayPane=pane;
    a.essayEditing=a.version===0;
    a.data.vocabularyId = a.vocabulary.id;
    a.data.reviewNotes ??= "";
    // Preserve any unfinished correction from the previous editor as review notes.
    if (a.pending) {
      a.data.reviewNotes = [
        a.data.reviewNotes,
        a.pending.original,
        a.pending.replacement,
        a.pending.explanation,
      ]
        .filter(Boolean)
        .join("\n");
      delete a.pending;
    }
    this.show(
      a,
      `<div data-essay-context><div class="language-editor-assignment"><strong dir="ltr">${esc(a.vocabulary.data.title)}</strong><div class="language-word-chips" data-editor-words></div></div><label class="field" data-essay-title-editor hidden>${tr('Title','عنوان')}<input name="title" dir="${textDirection(a.data.titleDirection)}" maxlength="120" value="${esc(a.data.title)}" readonly></label></div><div class="language-editor-mode"><span data-language-count></span></div><section id="essay-writing-panel" data-essay-write><div class="language-mistakes-heading"><h3>${tr('Essay','انشا')}</h3>${langButton('edit-essay',tr('Edit text','ویرایش متن'),'','text-button')}</div><div class="language-essay-reading" data-essay-reading dir="${textDirection(a.data.bodyDirection,'ltr')}"></div><label class="field" data-essay-editor hidden>${tr('Essay','انشا')}<textarea name="body" readonly dir="${textDirection(a.data.bodyDirection,'ltr')}" lang="en" maxlength="20000" rows="1">${esc(a.data.body)}</textarea></label></section><section id="essay-mistakes-panel" data-essay-review hidden><div class="language-mistakes-card"><div class="language-mistakes-heading"><h3>${tr("Mistakes", "اشتباهات")}</h3>${langButton('edit-review',tr('Edit text','ویرایش متن'),'aria-expanded="false" aria-controls="essay-review-editor"','text-button')}</div><div class="language-reviewed-text" data-reviewed-body dir="auto"></div><div class="language-review-reading" data-review-reading dir="auto"></div><label class="field" id="essay-review-editor" data-review-editor hidden>${tr("Review notes", "توضیح اشتباهات")}<textarea name="reviewNotes" dir="${textDirection(a.data.reviewDirection)}" maxlength="5000" rows="1" readonly>${esc(a.data.reviewNotes)}</textarea></label></div></section>`,
      pane==='review'?tr('Mistakes','اشتباهات'):tr('Essay','انشا'),
      opener,
    );
    this.updateEssay();
    this.setEssayMode(pane === "review" && a.version > 0);
  }
  openVocabulary(opener) {
    const c = this.callbacks.context(),
      r = dailyVocabulary(c.records, this.date),
      a = this.restoreDraft({
        kind: "languageVocabulary",
        id: r.id || crypto.randomUUID(),
        version: r.version,
        space: c.space,
        data: structuredClone(r.data),
        wordLines: r.data.words
          .map((w) => `${w.term} | ${w.meaning} | ${w.example}`)
          .join("\n"),
      });
    this.show(
      a,
      `<label class="field">${tr("Title", "عنوان")}<input name="title" maxlength="120" dir="${textDirection(a.data.titleDirection)}" required value="${esc(a.data.title)}"></label><label class="field">${tr("Essay topic", "موضوع انشا")}<textarea name="topic" dir="${textDirection(a.data.topicDirection,'ltr')}" maxlength="300" required>${esc(a.data.topic)}</textarea></label><label class="field">${tr("One word per line: word | meaning | example", "هر کلمه در یک خط: کلمه | معنی | مثال")}<textarea name="words" dir="${textDirection(a.data.wordsDirection,'ltr')}" rows="12" required>${esc(a.wordLines)}</textarea></label>`,
      tr("Daily words", "کلمات روز"),
      opener,
    );
  }
  openLesson(r, read, opener) {
    let readingDirection = textDirection(r.data.markdownDirection);
    try {
      const saved = localStorage.getItem(`damedast-language-reading:${encodeURIComponent(this.callbacks.context().space)}:${r.id}`);
      if (["rtl", "ltr"].includes(saved)) readingDirection = saved;
    } catch {}
    const c = this.callbacks.context(),
      a = read
        ? {
            kind: r.kind,
            id: r.id,
            version: r.version,
            space: c.space,
            data: structuredClone(r.data),
            mode: "read",
            readingDirection,
          }
        : this.restoreDraft({
            kind: r.kind,
            id: r.id,
            version: r.version,
            space: c.space,
            data: structuredClone(r.data),
          });
    this.show(
      a,
      read
        ? lessonReaderMarkup(r.data,readingDirection)
        : `<label class="field">${tr("Title", "عنوان")}<input name="title" maxlength="120" dir="${textDirection(a.data.titleDirection)}" required value="${esc(a.data.title)}"></label><label class="field">${tr("Text / Markdown", "متن / Markdown")}<textarea name="markdown" dir="${textDirection(a.data.markdownDirection)}" rows="16" maxlength="200000" required>${esc(a.data.markdown)}</textarea></label>`,
      a.data.title,
      opener,
    );
  }
  show(a, content, title, opener) {
    if (this.active) this.capture();
    this.lessonReader?.destroy();
    this.lessonReader = null;
    if (!this.dialog) {
      this.dialog = document.createElement("dialog");
      this.dialog.className = "language-dialog";
      this.dialog.setAttribute("aria-labelledby", "language-dialog-title");
      document.body.append(this.dialog);
      this.dialog.addEventListener("close", () => {
        if (this.dialog.open) return;
        this.lessonReader?.destroy();
        this.lessonReader = null;
        this.active = null;
        if (this.opener?.isConnected) this.opener.focus();
        else document.querySelector(".page-toolbar-toggle")?.focus();
      });
      this.dialog.addEventListener("cancel", (event) => {
        if (this.saving) event.preventDefault();
        else this.capture();
      });
      this.dialog.addEventListener("click", (event) => {
        if (event.target === this.dialog && !this.saving) {
          this.capture();
          this.dialog.close();
        }
      });
    }
    this.active = a;
    this.dialog.classList.toggle("language-essay-fullscreen", a.kind === "languageEssay");
    this.dialog.classList.toggle("language-reader-fullscreen", a.kind === "languageLesson" && a.mode === "read");
    this.opener = opener;
    this.dialog.innerHTML = `<form data-language-form><header class="dialog-heading"><h2 id="language-dialog-title" dir="auto">${esc(title)}</h2>${a.kind === 'languageLesson' && a.mode === 'read' ? langButton('lesson-direction', '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5h16M9 10h11M4 15h16M9 20h11"/></svg>', `aria-label="${tr('Right-to-left reading', 'خواندن از راست به چپ')}" title="${tr('Right-to-left reading', 'خواندن از راست به چپ')}" aria-pressed="${a.readingDirection === 'rtl'}"`, 'icon-button language-reading-direction') : ''}${langButton("close", closeIcon, `aria-label="${t("Close")}"`, "icon-button")}</header><div class="language-dialog-body">${content}</div><footer class="language-dialog-footer"><span class="language-save-status" role="status"></span><div class="language-row-actions">${a.mode === "read" ? langButton("download-lesson", tr("Download Markdown", "دریافت Markdown"), `data-id="${a.id}"`) : `<button type="submit" class="primary">${t("Save")}</button>${a.kind === "languageEssay" ? langButton("done-reviewed", tr("Done reviewed", "بازبینی تمام شد"), "hidden", "primary") : ""}`}${langButton("close", t("Close"), "", "secondary")}</div></footer></form>`;
    if (a.kind === "languageLesson" && a.mode === "read") {
      this.lessonReader = new LessonReader(this.dialog.querySelector('[data-lesson-reader]'), {
        data:a.data,
        busy:value => {this.saving=value;},
        save:async annotations => {
          const context=this.callbacks.context();
          const current=context.records.find(r=>!r.deleted && r.id===a.id && r.kind==='languageLesson');
          if(context.space!==a.space || !current || current.data.markdown!==a.data.markdown) throw Error(tr('The lesson changed. Reopen it.','جزوه تغییر کرده است؛ دوباره بازش کن.'));
          const data={...current.data,annotations};
          validateLanguage('languageLesson',data);
          await this.callbacks.save('languageLesson',data,a.id,false,current.version,a.space);
          a.data=data;
          a.version=this.callbacks.context().records.find(r=>r.id===a.id)?.version || current.version;
          return data;
        },
      });
    }
    if (!this.dialog.open) this.dialog.showModal();
  }
  status(message, error = false) {
    if (message === tr("Saving…", "در حال ذخیره…")) return;
    showFeedback(message, {type: error ? "error" : "success"});
  }
  error(error) {
    if (this.dialog?.open) this.status(t(error.message), true);
    else this.callbacks.error(error);
  }
  updateEssay() {
    const a = this.active;
    if (!a || a.kind !== "languageEssay" || !this.dialog?.open) return;
    this.dialog.querySelector("[data-editor-words]").innerHTML = wordChips(
      a.data.assignedWords,
      a.data.body,
    );
    this.dialog.querySelector("[data-language-count]").textContent =
      `${wordCount(a.data.body)} ${tr("words", "کلمه")} · ${usedWords(a.data.body, a.data.assignedWords).length}/${a.data.assignedWords.length} ${tr("used", "استفاده شده")}`;
    this.dialog.querySelector('[data-lang-action="done-reviewed"]').hidden =
      a.essayMode !== "review" || a.data.reviewed;
    this.dialog.querySelector("[data-reviewed-body]").innerHTML =
      correctionList(a.data.corrections || []) ||
      (a.data.reviewNotes ? '' : `<p class="muted">${tr("No mistakes recorded.", "اشتباهی ثبت نشده است.")}</p>`);
    this.dialog.querySelector('[data-review-reading]').textContent = a.data.reviewNotes || '';
    this.updateReviewState();
  }
  updateReviewState() {
    const a=this.active;
    const editing=a.essayMode==='review' && !!a.reviewEditing;
    this.dialog.querySelector('[data-review-reading]').hidden=editing;
    this.dialog.querySelector('[data-review-editor]').hidden=!editing;
    const input=this.dialog.querySelector('[name=reviewNotes]');
    input.readOnly=!editing;
    const button=this.dialog.querySelector('[data-lang-action=edit-review]');
    button.textContent=editing?tr('Read','خواندن'):tr('Edit text','ویرایش متن');
    button.setAttribute('aria-expanded',String(editing));
    const writing=a.essayMode==='write' && !!a.essayEditing;
    const body=this.dialog.querySelector('[name=body]');body.readOnly=!writing;body.required=writing;
    this.dialog.querySelector('[name=title]').readOnly=!writing;
    this.dialog.querySelector('[data-essay-title-editor]').hidden=!writing;
    this.dialog.querySelector('[data-essay-editor]').hidden=!writing;
    const reading=this.dialog.querySelector('[data-essay-reading]');reading.hidden=writing;reading.textContent=a.data.body;reading.dir=textDirection(a.data.bodyDirection,'ltr');
    this.dialog.querySelector('[data-review-reading]').dir=textDirection(a.data.reviewDirection);
    this.dialog.querySelector('[data-lang-action=edit-essay]').textContent=writing?tr('Read','خواندن'):tr('Edit text','ویرایش متن');
    this.dialog.querySelector('button[type=submit]').hidden=!writing && !editing;
    if(writing){body.style.height='auto';body.style.height=Math.max(180,body.scrollHeight+2)+'px';}
    if(editing){input.style.height='auto';input.style.height=Math.max(100,input.scrollHeight+2)+'px';}
  }
  setReviewEditing(editing) {
    if(this.active?.kind!=='languageEssay' || this.active.essayMode!=='review' || this.saving)return;
    this.capture();this.active.reviewEditing=editing;this.updateReviewState();
    if(editing)this.dialog.querySelector('[name=reviewNotes]').focus();
  }
  setEssayMode(review) {
    const a = this.active;
    if (review && a.version === 0) return;
    this.capture();
    a.essayMode = review ? "review" : "write";
    a.reviewEditing = false;
    this.dialog.querySelector("[data-essay-context]").hidden = review;
    this.dialog.querySelector("[name=body]").required = !review;
    this.dialog.querySelector("[data-essay-write]").hidden = review;
    this.dialog.querySelector("[data-essay-review]").hidden = !review;
    this.dialog.querySelector('[data-lang-action="done-reviewed"]').hidden = !review || a.data.reviewed;
    this.updateEssay();
    this.capture();
  }
  async save(doneReviewed = false) {
    if (this.saving) return;
    this.capture();
    const a = this.active;
    if (!a || a.mode === "read") return;
    const writing = a.kind === "languageEssay" && a.essayMode !== "review";
    if (a.kind === "languageEssay") {
      if (doneReviewed && (writing || a.version === 0)) return;
      if (writing) a.data.reviewed = false;
      else if (doneReviewed) a.data.reviewed = true;
    }
    if (a.kind === "languageVocabulary")
      a.data.words = parseWordLines(a.wordLines);
    this.saving = true;
    this.status(tr("Saving…", "در حال ذخیره…"));
    const form = this.dialog.querySelector("form");
    for (const el of form.querySelectorAll("input,textarea,button"))
      el.disabled = true;
    try {
      if (a.kind === "languageEssay") {
        const c = this.callbacks.context(),
          pack = c.records.find(
            (r) =>
              !r.deleted &&
              r.kind === "languageVocabulary" &&
              r.data.date === a.data.date,
          );
        if (!pack) throw Error("Save the daily words before the essay.");
        if (pack.id !== a.data.vocabularyId)
          throw Error("The assigned words changed. Reopen the essay.");
      }
      validateLanguage(a.kind, a.data, this.callbacks.context().records, a.id);
      await this.callbacks.save(
        a.kind,
        a.data,
        a.id,
        false,
        a.version,
        a.space,
      );
      localStorage.removeItem(a.key);
      this.lessonReader?.destroy();this.lessonReader=null;this.active=null;this.dialog.close();
    } catch (error) {
      if (doneReviewed) a.data.reviewed = false;
      throw error;
    } finally {
      this.saving = false;
      for (const el of form.querySelectorAll("input,textarea,button"))
        el.disabled = false;

    }
  }
  async importFiles(files) {
    if (files.length > 10)
      throw Error(tr("Import up to 10 files at a time.", "هر بار حداکثر ۱۰ فایل وارد کن."));
    const scope = this.callbacks.context().space;
    let last;
    for (const file of files) {
      if (!/\.(md|markdown|txt)$/i.test(file.name) || file.size > 200000)
        throw Error(tr("Choose a Markdown or text file under 200 KB.", "فایل Markdown یا متنی کمتر از ۲۰۰ کیلوبایت انتخاب کن."));
      const markdown = (await file.text()).replace(/^\uFEFF/, "");
      const title = (
        /^#\s+(.+)$/m.exec(markdown)?.[1] ||
        file.name.replace(/\.(md|markdown|txt)$/i, "")
      ).slice(0, 120);
      const data = { title, markdown, fileName: file.name };
      validateLanguage("languageLesson", data);
      const id = crypto.randomUUID();
      await this.callbacks.save("languageLesson", data, id, false, 0, scope);
      last = id;
    }
    const r = this.callbacks.context().records.find((r) => r.id === last);
    if (r) this.openLesson(r, true, null);
  }
}
