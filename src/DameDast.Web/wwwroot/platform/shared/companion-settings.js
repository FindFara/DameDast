import { escapeHtml as esc } from "../../finance.js";
import { bilingual, productName } from "./text.js";
import { moduleIcon } from "./module-icons.js";

export function companionSettings(c) {
  const selected = new Set(c.selectedCompanions || []);
  const companions = (c.companionApplications || []).filter(({ definition }) => definition.key !== "damedast");
  return `<p class="small-note">${bilingual("Choose which companions appear in the floating menu. Your data stays saved.", "انتخاب کن کدام هم‌دست‌ها در منوی شناور دیده شوند. اطلاعاتت ذخیره می‌ماند.")}</p>
    <div class="notification-setting-options companion-setting-options">${companions.map(({ definition, enabled }) => {
      const name = productName(definition);
      const label = bilingual(`Show ${name} in the floating menu`, `نمایش ${name} در منوی شناور`);
      return `<label class="notification-setting-option"><span class="companion-setting-identity">${moduleIcon(definition.key)}<span>${esc(name)}</span></span><input id="companion-${esc(definition.key)}" type="checkbox" role="switch" data-companion-key="${esc(definition.key)}" ${enabled && selected.has(definition.key) ? "checked" : ""} aria-label="${esc(label)}"></label>`;
    }).join("")}</div>`;
}
