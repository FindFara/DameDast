import { calendarMarkup, gregorianMonth } from "./shared/month-calendar.js";
import { monthOf } from "../../../calendar.js";
export default function render(c) {
 const system="gregory",month=system==="gregory" ? gregorianMonth(c.today) : monthOf(c.today);
 return `<div class="desk-calendar-widget" data-desk-calendar="${month}" data-calendar-system="${system}">${calendarMarkup(month,c.today,system)}</div>`;
}
