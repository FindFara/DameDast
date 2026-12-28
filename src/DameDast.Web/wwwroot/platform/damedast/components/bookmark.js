import { bookmarkMark, bookmarkIcon } from "../shortcuts.js";
import { escapeHtml as esc } from "../../../finance.js";
import { bilingual } from "../../shared/text.js";
import { bookmarkUrl } from "../bookmarks.js";

export default function renderBookmark(c) {
const item=c.widgetConfiguration || {};
      const href=bookmarkUrl(item.url);
      const title=item.title || bilingual("Bookmark","بوکمارک");
      const mark=href ? bookmarkMark(href,title) : "";
      return href ? `<a class="workspace-bookmark" href="${esc(href)}" title="${esc(title)}" target="_blank" rel="noopener noreferrer">${bookmarkIcon(href) ? `<i aria-hidden="true">${mark}</i>` : mark}<span>${esc(title)}</span></a>` : "";
}
