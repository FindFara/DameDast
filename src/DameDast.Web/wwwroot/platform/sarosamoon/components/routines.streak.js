import { empty } from "../../shared/widgets.js";

export default function render(c) {
return c.routineWidgets?.("routines.streak") || empty();
}
