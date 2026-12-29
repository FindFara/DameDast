import { bilingual } from "../../shared/text.js";
import { compactGenerator } from "./shared/compact-generator.js";
export default function render(c={}) {
 const before=`<div class="generator-range"><label>${bilingual('From','از')}<input type="number" data-dev-minimum dir="ltr" lang="en" step="1" value="1" aria-label="${bilingual('Minimum','حداقل')}"></label><label>${bilingual('To','تا')}<input type="number" data-dev-maximum dir="ltr" lang="en" step="1" value="100" aria-label="${bilingual('Maximum','حداکثر')}"></label></div>`;
 return compactGenerator('random-number',bilingual('Random number','عدد تصادفی'),c,{before,placeholder:bilingual('Number','عدد'),generateLabel:bilingual('Generate number','تولید عدد')});
}
