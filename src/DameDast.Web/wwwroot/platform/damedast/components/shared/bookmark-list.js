import { bilingual } from "../../../shared/text.js";
import bookmarkTile from "../bookmark-tile.js";

export default function renderBookmarkList(c, key) {
const order = c.bookmarkOrder || [];
      const links = c.records.filter(record => record.kind === "bookmark" && !record.deleted && (key === "bookmarks" || record.data.tags?.includes("quick")));
      links.sort((a,b) => { const rank = id => order.includes(id) ? order.indexOf(id) : order.length; return rank(a.id) - rank(b.id); });
      return `<ul class="desk-link-tiles">${links.map(bookmarkTile).join("")}${Array.from({length:Math.max(1,12-links.length)}, () => `<li><button type="button" class="desk-add-link" data-desk-action="add-bookmark" data-quick="${key === "quick-links"}" aria-label="${bilingual("Add bookmark", "افزودن بوکمارک")}">＋</button></li>`).join("")}</ul>`;
}
