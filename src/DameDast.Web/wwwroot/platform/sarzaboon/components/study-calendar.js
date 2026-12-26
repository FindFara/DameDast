import { dateText } from "../../../finance.js";
import { t } from "../../../i18n.js";
import { empty, link, list } from "../../shared/widgets.js";
import { languageContext } from "./shared/context.js";

export default function render(c) {
const {kind,vocabulary}=languageContext(c);
const dates = [...new Set([...vocabulary, ...kind("languageEssay"), ...kind("developmentEntry")].map(record => record.data.date).filter(Boolean))].sort().reverse();
      return `${dates.length ? `<ul class="widget-list">${dates.slice(0, 4).map(day => `<li>${dateText(day, true)}</li>`).join("")}</ul>` : empty()}${link(t("Learning"), "learning")}`;
}
