import { bilingual } from "../../shared/text.js";
import { compactGenerator } from "./shared/compact-generator.js";
export default function render(c={}) {
 return compactGenerator('uuid',bilingual('UUID generator','سازندهٔ UUID'),c,{placeholder:'UUID',generateLabel:bilingual('Generate','ساخت UUID')});
}
