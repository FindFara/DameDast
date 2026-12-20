import { escapeHtml as esc } from "../../finance.js";
import { t } from "../../i18n.js";
import { bilingual, productDescription, productName } from "./text.js";

const deskKey = "damedast";

export function workspaceMenu(applications, selected, current, page, icon, avatar = false) {
  const links = applications.filter(({ definition, enabled }) => enabled &&
    (definition.key === deskKey || selected.includes(definition.key)));
  const renderLink = ({ definition }) => {
    const active = page === "workspace" && definition.key === current;
    const label = definition.key === deskKey ? bilingual("Default", "پیش‌فرض") : productName(definition);
    return `<a href="${definition.route}" data-workspace-product="${definition.key}" ${active ? 'aria-current="page"' : ""}>
      ${icon(definition.key === deskKey ? "home" : definition.icon)}<span>${esc(label)}</span></a>`;
  };
  return `<nav class="workspace-menu" aria-label="${bilingual("Workspaces", "فضاهای کار")}">
    ${avatar ? `<a class="workspace-logo" href="/" aria-label="${bilingual("DemDast", "دم‌دست")}"><img src="/icons/logo.png" width="32" height="32" alt=""></a>
      <button type="button" class="workspace-menu-action" data-platform="add-widget">${icon("plus")}<span>${bilingual("Add widget", "افزودن ویجت")}</span></button>
      <button type="button" class="workspace-menu-action" data-platform="edit-layout">${icon("edit")}<span>${bilingual("Edit layout", "ویرایش چیدمان")}</span></button>` : ""}
    ${links.filter(({ definition }) => definition.key === deskKey).map(renderLink).join("")}
    <div class="workspace-menu-modules">
      ${links.filter(({ definition }) => definition.key !== deskKey).map(renderLink).join("")}
      <button type="button" class="workspace-menu-action" data-platform="applications">${icon("plus")}<span>${bilingual("Add module", "افزودن ماژول")}</span></button>
    </div>
    ${avatar && current !== deskKey ? (() => {
      const definition = applications.find(app => app.definition.key === current)?.definition;
      return definition?.pages[0] ? `<a href="${definition.route}#${definition.pages[0]}">${icon("arrow")}<span>${bilingual("Open product", "باز کردن محصول")}</span></a>` : "";
    })() : ""}
    <div class="workspace-menu-utilities">
      <a href="/#bookmarks">${icon("bookmarks")}<span>${t("Bookmarks")}</span></a>
      <a href="/#workbench">${icon("workbench")}<span>${bilingual("Tools", "ابزارها")}</span></a>
      <a href="/#settings" ${page === "settings" ? 'aria-current="page"' : ""}>${icon("settings")}<span>${t("Settings")}</span></a>
    </div>
    ${avatar ? `<button type="button" class="workspace-menu-action" data-platform="sync">${icon("sync")}<span>${t("Sync")}</span></button>` : ""}
    ${avatar ? `<button type="button" class="workspace-menu-action workspace-avatar" data-platform="settings" aria-haspopup="dialog" aria-controls="workspace-settings-dialog">${icon("profile")}<span>${bilingual("Profile and settings", "حساب و تنظیمات")}</span></button>` : ""}
  </nav>`;
}

export function enableRailTooltips(shell) {
  const railItem = event => event.target.closest(".workspace-dashboard-nav .workspace-menu :is(a, button)");
  let pressed, shown, holdTimer, hideTimer, startX, startY;
  const hide = () => {
    clearTimeout(hideTimer);
    if (shown) delete shown.dataset.tipOpen;
    shown = null;
  };
  const release = () => {
    clearTimeout(holdTimer);
    if (shown) hideTimer = setTimeout(hide, 1600);
    pressed = null;
  };
  shell.addEventListener("pointerdown", event => {
    if (event.pointerType !== "touch") return;
    release();
    hide();
    pressed = railItem(event);
    if (!pressed) return;
    startX = event.clientX;
    startY = event.clientY;
    holdTimer = setTimeout(() => {
      shown = pressed;
      shown.dataset.tipOpen = "";
    }, 450);
  });
  shell.addEventListener("pointermove", event => {
    if (pressed && Math.hypot(event.clientX - startX, event.clientY - startY) > 10) release();
  });
  shell.addEventListener("pointerup", release);
  shell.addEventListener("pointercancel", release);
  shell.addEventListener("contextmenu", event => {
    if (pressed && pressed === railItem(event)) event.preventDefault();
  });
  shell.addEventListener("click", event => {
    if (!shown || shown !== railItem(event) || event.detail === 0) return;
    event.preventDefault();
    event.stopImmediatePropagation();
  }, true);
}

export function switcherMarkup(menu, icon) {
  return `<details class="application-switcher">
    <summary class="platform-button">${icon("workbench")} ${bilingual("Workspaces", "فضاهای کار")}</summary>
    <div class="application-options">${menu}</div>
  </details>`;
}

export function openApplications(dialog, applications, selected, icon, change) {
  const modules = applications.filter(({ definition }) => definition.key !== deskKey);
  dialog.innerHTML = `<header><h2>${bilingual("Workspace modules", "ماژول‌های فضای کار")}</h2><form method="dialog"><button class="platform-button">${t("Close")}</button></form></header>
    <ul class="application-manager">${modules.map(({ definition }) => {
      const added = selected.includes(definition.key);
      return `<li>${icon(definition.icon)}
      <div><strong>${esc(productName(definition))}</strong><p>${esc(productDescription(definition))}</p></div>
      <button type="button" class="platform-button" data-application="${definition.key}" aria-pressed="${added}">${added ? bilingual("Remove from menu", "برداشتن از منو") : bilingual("Add workspace", "افزودن به منو")}</button>
    </li>`;
    }).join("")}</ul>`;
  dialog.onclick = async event => {
    const button = event.target.closest("[data-application]");
    if (!button) return;
    button.disabled = true;
    try {
      if (await change(button.dataset.application, button.getAttribute("aria-pressed") !== "true")) dialog.close();
    } finally { button.disabled = false; }
  };
  if (!dialog.open) dialog.showModal();
}
