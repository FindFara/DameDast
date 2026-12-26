import { t } from "../../../i18n.js";
import { link, list } from "../../shared/widgets.js";
import { productivityContext } from "./shared/context.js";

export default function render(c) {
const {kind}=productivityContext(c);
return list(kind("personalGoal")) + link(t("Goals"), "goals");
}
