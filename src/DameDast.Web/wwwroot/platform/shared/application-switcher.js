import { escapeHtml as esc } from "../../finance.js";
import { t } from "../../i18n.js";
import { bilingual, productDescription, productName } from "./text.js";

export function switcherMarkup(applications, product, icon) {
  return `<details class="application-switcher">
    <summary class="platform-button">${icon("workbench")} ${bilingual("Applications", "محصول‌ها")}</summary>
    <div class="application-options">
      ${applications.filter(app => app.enabled).map(({ definition }) =>
        `<a href="${definition.route}" ${definition.key === product ? 'aria-current="page"' : ""}>
          ${icon(definition.icon)} <span>${esc(productName(definition))}</span></a>`).join("")}
      <button type="button" class="platform-button" data-platform="applications">${bilingual("Add application", "افزودن محصول")}</button>
    </div>
  </details>`;
}

export function openApplications(dialog, applications, icon, change) {
  dialog.innerHTML = `<header><h2>${bilingual("Applications", "محصول‌ها")}</h2><form method="dialog"><button class="platform-button">${t("Close")}</button></form></header>
    <ul class="application-manager">${applications.map(({ definition, enabled }) => `<li>${icon(definition.icon)}
      <div><strong>${esc(productName(definition))}</strong><p>${esc(productDescription(definition))}</p></div>
      ${definition.key === "damedast" ? "" : `<button type="button" class="platform-button" data-application="${definition.key}" aria-pressed="${enabled}">${enabled ? bilingual("Deactivate", "غیرفعال‌کردن") : bilingual("Activate", "فعال‌کردن")}</button>`}
    </li>`).join("")}</ul>`;
  dialog.onclick = async event => {
    const button = event.target.closest("[data-application]");
    if (!button) return;
    button.disabled = true;
    try {
      await change(button.dataset.application, button.getAttribute("aria-pressed") !== "true");
      dialog.close();
    } finally { button.disabled = false; }
  };
  if (!dialog.open) dialog.showModal();
}
