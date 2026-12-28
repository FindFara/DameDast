import { escapeHtml as esc } from "../../../finance.js";
import { t } from "../../../i18n.js";
import { googleServices, googleServiceIcon } from "../../../google-services.js";
import { bilingual } from "../../shared/text.js";
import { bookmarkUrl } from "../bookmarks.js";
import { bookmarkMark, bookmarkIcon } from "../shortcuts.js";

export default function bookmarkTile(record) {
  const href = bookmarkUrl(record.data.url);
  if (!href) return "";
  const url = new URL(href);
  const title = record.data.title || url.hostname;
  const service = googleServices.find(item => new URL(item.url).hostname === url.hostname);
  const mark = service ? googleServiceIcon(service.id) : bookmarkMark(href);
  return `<li draggable="true" data-bookmark-id="${esc(record.id)}"><a href="${esc(href)}" title="${esc(title)}" target="_blank" rel="noopener noreferrer">${service || bookmarkIcon(href) ? `<i aria-hidden="true">${mark}</i>` : mark}<span dir="auto">${esc(title)}</span></a>
    <details class="desk-bookmark-menu"><summary aria-label="${esc(t("More"))} · ${esc(title)}">⋯</summary><div>
      <button type="button" data-desk-action="edit-bookmark" data-id="${record.id}">${t("Edit")}</button>
      <button type="button" data-desk-action="move-bookmark" data-id="${record.id}" data-step="-1">${bilingual("Move earlier", "انتقال به قبل")}</button>
      <button type="button" data-desk-action="move-bookmark" data-id="${record.id}" data-step="1">${bilingual("Move later", "انتقال به بعد")}</button>
      <button type="button" data-action="delete" data-id="${record.id}" data-kind="bookmark">${t("Delete")}</button>
    </div></details></li>`;
}
