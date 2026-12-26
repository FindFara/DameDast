import { dateText } from "../../../finance.js";
import { localizedNumber, t } from "../../../i18n.js";
import { link } from "../../shared/widgets.js";
import { bilingual } from "../../shared/text.js";
import { productivityContext } from "./shared/context.js";

export default function render(c) {
const {tasks,done,date,due,current}=productivityContext(c);
return `<strong class="widget-value">${dateText(c.today, true)}</strong><p>${localizedNumber(current.filter(row => !done(row)).length)} ${bilingual("tasks today", "کار امروز")} · ${localizedNumber(due.filter(row => date(row) < c.today && !done(row)).length)} ${bilingual("overdue", "عقب‌افتاده")}</p>${link(t("Calendar"), "calendar")}`;
}
