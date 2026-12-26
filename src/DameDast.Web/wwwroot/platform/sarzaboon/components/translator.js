import { escapeHtml as esc } from "../../../finance.js";
import { t } from "../../../i18n.js";
import { bilingual } from "../../shared/text.js";
import { widgetButton as btn } from "../../shared/widget-button.js";

export default function translatorMarkup(draft = {}) {
  const languages = [["fa", "فارسی"], ["en", "English"], ["de", "Deutsch"], ["tr", "Türkçe"], ["ar", "العربية"]];
  const select = (name, value) => `<select name="${name}" aria-label="${bilingual(name === "source" ? "Source language" : "Target language", name === "source" ? "زبان مبدأ" : "زبان مقصد")}">${languages.map(([id, label]) => `<option value="${id}" ${id === value ? "selected" : ""}>${label}</option>`).join("")}</select>`;
  const source = languages.some(([id]) => id === draft.source) ? draft.source : "fa";
  const target = languages.some(([id]) => id === draft.target) ? draft.target : "en";
  const text = String(draft.text || "").slice(0,5000);
  const url = "https://translate.google.com/?sl=" + source + "&tl=" + target + "&text=" + encodeURIComponent(text) + "&op=translate";
  return `<div class="desk-translator" data-translator><div class="desk-translator-bar">${select("source", source)}${btn(bilingual("Swap languages", "جابه‌جایی زبان‌ها"), "swap-languages", "⇄")}${select("target", target)}${btn(bilingual("Expand", "بزرگ‌نمایی"), "expand-translator", "⤢")}</div>
    <textarea name="text" maxlength="5000" dir="auto" aria-label="${bilingual("Text to translate", "متن برای ترجمه")}" placeholder="${bilingual("Enter your text", "متن مورد نظرت را وارد کن")}">${esc(text)}</textarea>
    <div class="desk-translator-result">${bilingual("Translation service is not connected.", "سرویس ترجمه متصل نیست.")}</div>
    <div class="desk-translator-actions">${btn(t("Copy"), "copy-source", "⧉")}<button type="button" class="platform-icon" disabled aria-label="${bilingual("Copy translation unavailable", "کپی ترجمه در دسترس نیست")}">⧉</button><a data-translation-link href="${esc(url)}" target="_blank" rel="noopener noreferrer">${t("Open translation")} ↗</a></div>
    <output class="desk-status" data-copy-status role="status"></output></div>`;
}
