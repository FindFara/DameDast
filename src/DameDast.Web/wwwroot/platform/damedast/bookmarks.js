import { escapeHtml as esc } from "../../finance.js";
import { t } from "../../i18n.js";
import { bilingual } from "../shared/text.js";

export const suggestions = Object.freeze([
  ["Telegram", "https://web.telegram.org/", "➤"], ["Gmail", "https://mail.google.com/", "M"],
  ["Trello", "https://trello.com/", "▥"], ["Google Meet", "https://meet.google.com/", "▰"],
  ["Notion", "https://www.notion.so/", "N"], ["Google Drive", "https://drive.google.com/", "△"],
  ["Google Calendar", "https://calendar.google.com/", "31"], ["GitHub", "https://github.com/", "⌘"],
  ["Google Docs", "https://docs.google.com/document/", "▤"], ["Google Sheets", "https://docs.google.com/spreadsheets/", "▦"]
]);
export function bookmarkUrl(value) {
  try {
    const url = new URL(String(value).trim());
    return ["https:", "http:"].includes(url.protocol) && !url.username && !url.password ? url.href : null;
  } catch { return null; }
}
export function bookmarkData(title, url, record = null, quick = false) {
  return { ...record?.data, title: title.trim(), url: bookmarkUrl(url),
    excerpt: record?.data.excerpt || "", tags: record?.data.tags || (quick ? ["quick"] : []) };
}
export function bookmarkDialogMarkup(record = null) {
  return `<header><h2>${record ? t("Edit") : bilingual("Add bookmark", "افزودن بوکمارک")}</h2><form method="dialog"><button class="platform-icon" aria-label="${t("Close")}">×</button></form></header>
    <form class="bookmark-form">
      <div class="bookmark-preview"><span aria-hidden="true" data-bookmark-preview>◎</span></div>
      <button type="button" class="bookmark-import" disabled title="${bilingual("Available only in a supported browser extension", "فقط در افزونهٔ سازگار مرورگر در دسترس است")}">${bilingual("Import browser bookmarks", "وارد کردن بوکمارک از مرورگر")}</button>
      <label>${t("Title")}<input name="title" maxlength="160" required dir="auto" value="${esc(record?.data.title || "")}" autocomplete="off"></label>
      <label>${bilingual("Website address", "آدرس اینترنتی")}<input name="url" type="url" maxlength="2000" required dir="ltr" placeholder="https://" value="${esc(record?.data.url || "")}" aria-describedby="bookmark-url-error"></label>
      <p id="bookmark-url-error" class="bookmark-error" role="alert"></p>
      <div class="bookmark-suggestions" aria-label="${bilingual("Suggested websites", "سایت‌های پیشنهادی")}">${suggestions.map(([name, url, mark], index) => `<button type="button" data-bookmark-suggestion="${index}"><i aria-hidden="true">${mark}</i><span>${esc(name)}</span></button>`).join("")}</div>
      <button type="submit" class="platform-button platform-action" disabled>${record ? t("Save") : bilingual("Add bookmark", "افزودن بوکمارک")}</button>
    </form>`;
}
export function openBookmarkDialog(dialog, callbacks, record = null, quick = false) {
  const opener = document.activeElement;
  const origin = opener?.closest("[data-instance]")?.dataset.instance;
  const scope = callbacks.scope();
  dialog.onclick = null;
  dialog.classList.add("bookmark-dialog");
  dialog.innerHTML = bookmarkDialogMarkup(record);
  const form = dialog.querySelector(".bookmark-form");
  const title = form.elements.title, url = form.elements.url;
  const submit = form.querySelector('[type="submit"]');
  const error = form.querySelector(".bookmark-error");
  const validate = () => {
    const valid = bookmarkUrl(url.value);
    submit.disabled = !title.value.trim() || !valid;
    error.textContent = url.value.trim() && !valid ? bilingual("Enter an http or https address.", "آدرس معتبر با http یا https وارد کن.") : "";
    form.querySelector("[data-bookmark-preview]").textContent = Array.from(title.value.trim())[0]?.toUpperCase() || "◎";
  };
  form.addEventListener("input", validate);
  form.addEventListener("click", event => {
    const button = event.target.closest("[data-bookmark-suggestion]");
    if (!button) return;
    const suggestion = suggestions[Number(button.dataset.bookmarkSuggestion)];
    if (!suggestion) return;
    title.value = suggestion[0]; url.value = suggestion[1]; validate();
  });
  form.onsubmit = async event => {
    event.preventDefault();
    validate();
    if (submit.disabled) return;
    submit.disabled = true;
    try {
      if (callbacks.scope() !== scope) throw new Error(bilingual("Account changed. Reopen the form.", "حساب تغییر کرده؛ فرم را دوباره باز کن."));
      await callbacks.saveBookmark(bookmarkData(title.value, url.value, record, quick), record);
      dialog.close();
    } catch (reason) { error.textContent = reason.message; }
    finally { submit.disabled = !title.value.trim() || !bookmarkUrl(url.value); }
  };
  dialog.addEventListener("close", () => { dialog.classList.remove("bookmark-dialog");
    const fallback = [...document.querySelectorAll("[data-instance]")].find(card => card.dataset.instance === origin)?.querySelector('[data-desk-action="add-bookmark"]');
    (opener?.isConnected ? opener : fallback)?.focus(); }, { once: true });
  validate();
  if (!dialog.open) dialog.showModal();
  title.focus();
}
