import { localizedNumber } from "../../../i18n.js";
import { platformText } from "../../shared/text.js";
import { productivityContext } from "./shared/context.js";

export default function render(c) {
const {current,completed}=productivityContext(c);
return `<strong class="widget-value">${localizedNumber(completed)} / ${localizedNumber(current.length)}</strong><progress max="${current.length || 1}" value="${completed}" aria-label="${platformText("Daily progress")}"></progress>`;
}
