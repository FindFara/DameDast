import { localizedNumber } from "../../../i18n.js";
import { bilingual } from "../../shared/text.js";
import { productivityContext } from "./shared/context.js";
export default function render(c) {
 const {current,done}=productivityContext(c),date=new Date(`${c.today}T12:00:00Z`),locale=bilingual('en-US','fa-IR');
 const part=options=>new Intl.DateTimeFormat(locale,{...options,timeZone:'Asia/Tehran'}).format(date);
 return `<a class="companion-day" href="#calendar"><strong>${part({day:'numeric'})}</strong><span><b>${part({weekday:'long'})}</b><small>${part({month:'long',year:'numeric'})}</small><small>${localizedNumber(current.filter(row=>!done(row)).length)} ${bilingual('tasks ahead','کار پیش رو')}</small></span></a>`;
}
