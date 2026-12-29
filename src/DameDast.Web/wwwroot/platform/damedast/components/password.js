import { bilingual } from "../../shared/text.js";
import { compactGenerator } from "./shared/compact-generator.js";
export default function render(c={}) {
 const before=`<label class="generator-length">${bilingual('Length','طول')}<input type="number" data-dev-length dir="ltr" lang="en" step="1" min="4" max="128" value="16" aria-label="${bilingual('Password length','طول رمز عبور')}"></label>`;
 const after=`<div class="generator-options">${[['numbers','Numbers','اعداد',true],['uppercase','Uppercase','حروف بزرگ',true],['symbols','Symbols','نمادها',false]].map(([key,en,fa,checked])=>`<label><input type="checkbox" data-dev-${key} ${checked?'checked':''}>${bilingual(en,fa)}</label>`).join('')}</div>`;
 return compactGenerator('password',bilingual('Password generator','سازندهٔ رمز عبور'),c,{before,after,placeholder:bilingual('Password','رمز عبور'),generateLabel:bilingual('Generate password','تولید رمز')});
}
