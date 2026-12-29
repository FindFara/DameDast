import { bilingual } from "../../shared/text.js";
import { developerShell, developerSource, developerButton } from "./shared/developer-shell.js";
export default function render(c={}) {return developerShell('json-formatter',bilingual('JSON formatter','مرتب‌ساز JSON'),c,`${developerSource(bilingual('JSON input','ورودی JSON'),'{"hello":"world"}')}<div class="developer-actions">${developerButton('format','Format','مرتب‌سازی')}${developerButton('minify','Minify','فشرده‌سازی')}</div>`,false);}
