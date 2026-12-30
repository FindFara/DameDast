import { companionDefaults } from "../shared/companion-presets.js";
export { refreshCompanionDefaults as refreshFinanceDefaults } from "../shared/companion-defaults.js";
export const currentFinanceDefaults=Object.freeze(companionDefaults("dastpor").map(item=>item.widgetKey));
