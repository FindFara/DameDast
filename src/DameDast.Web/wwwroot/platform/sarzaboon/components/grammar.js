import { link, list } from "../../shared/widgets.js";
import { platformText } from "../../shared/text.js";
import { languageContext } from "./shared/context.js";

export default function render(c) {
const {kind}=languageContext(c);
return list(kind("languageLesson")) + link(platformText("Grammar"), "languageLessons");
}
