import { escapeHtml as esc } from "../../finance.js";
import { t } from "../../i18n.js";
import { accountAvatarMarkup } from "../../profile-menu.js";
import { bilingual as label } from "./text.js";
import { moduleConfig, moduleSettingsSections, resolveModuleSettingsSection } from "./module-config.js";

import { moduleIcon } from "./module-icons.js";

export class ModuleNavigation {
  constructor(callbacks) { this.callbacks = callbacks; }

  markup(key, page = null, quickMenu = "") {
    const config = moduleConfig(key);
    this.key = key;
    const groups = config.groups;
    const { icon } = this.callbacks;
    const session = this.callbacks.session?.() || {};
    // Module artwork (e.g. DastPor finance icons) replaces the generic glyph in the sidebar.
    const navIcon = (route, glyph) => {
      const file = config.navArtwork?.[route];
      return file
        ? `<i class="module-nav-artwork"><img src="${file}" alt="" aria-hidden="true" decoding="async"></i>`
        : icon(glyph);
    };
    const navLink = (route, href, glyph, title, className = "") => `<a class="${className}" href="${href}" data-module-page="${route}" ${page === route ? 'aria-current="page"' : ""}>${navIcon(route, glyph)}<span>${esc(title)}</span></a>`;
    const profile = `<a href="#profile" class="module-profile" data-module-page="moduleProfile" ${page === "moduleProfile" ? 'aria-current="page"' : ""}>${accountAvatarMarkup(session)}<span><strong dir="auto">${esc(session.name || label("Personal account", "حساب شخصی"))}</strong><small>${session.authenticated ? label("Your account", "حساب شما") : label("Guest", "مهمان")}</small></span></a>`;
    const settings = navLink("moduleSettings", "#settings", "settings", t("Settings"), "module-settings-entry");
    const back = `<a href="/" class="module-back"><i class="fi fi-rr-home" aria-hidden="true"></i><span>${label("Back to workspace", "بازگشت به میز کار")}</span></a>`;
    // Named groups collapse by default; the group holding the active page stays open.
    const mainMenu = `${groups.map(([en, fa, links]) => {
      const collapsed = !!en && !links.some(([route]) => route === page);
      const header = en ? `<h2><button type="button" data-module-nav-toggle aria-expanded="${!collapsed}">${label(en, fa)}<svg class="module-nav-chevron" viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg></button></h2>` : "";
      return `<div class="module-nav-group">${header}<div class="module-nav-links" ${collapsed ? "hidden" : ""}>${links.map(([route, glyph, english, persian]) => navLink(route, route === config.home ? config.homeHref : `#${route}`, glyph, label(english, persian))).join("")}</div></div>`;
    }).join("")}`;
    const utilities = `<div class="module-nav-group module-settings-links" data-module-main-utilities><h2>${label("General", "عمومی")}</h2>${settings}${back}</div>`;
    const settingsMenu = `<div class="module-nav-group"><h2>${t("Settings")}</h2>${moduleSettingsSections(key).map(([id, glyph, title]) => `<a href="#settings/${id}" data-module-page="moduleSettings" data-module-settings-section="${id}">${icon(glyph)}<span>${t(title)}</span></a>`).join("")}</div>`;
    const footer = `<div data-module-menu-context="main">${profile}</div><div data-module-menu-context="settings" hidden>${navLink(config.home, config.homeHref, "arrow", label("Back", "بازگشت"), "module-settings-back")}</div>`;
    return `<aside class="module-sidebar" aria-label="${esc(label(...config.title)) + " · " + t("Menu")}">
      <a class="module-brand" href="${config.homeHref}"><i>${moduleIcon(key, icon, config.icon)}</i><span><strong>${esc(label(...config.title))}</strong><small>${esc(label(...config.caption))}</small></span></a>
      <nav class="module-side-navigation" aria-label="${label("Companion sections", "بخش‌های هم‌دست")}">
        <div data-module-menu-context="main">${mainMenu}</div>
        <div data-module-menu-context="settings" hidden>${settingsMenu}</div>
        ${utilities}
      </nav>
      <div class="module-sidebar-footer">${footer}</div>
    </aside>
    <nav class="module-mobile-nav" aria-label="${label("Companion navigation", "منوی هم‌دست")}">
      <button type="button" data-module-toggle="menu" aria-haspopup="dialog" aria-controls="module-menu" aria-expanded="false"><span>${label("Menu", "منو")}</span></button>
      ${groups.flatMap(([, , links]) => links).filter(([route]) => config.mobile.includes(route)).map(([route, glyph, en, fa]) => navLink(route, route === config.home ? config.homeHref : `#${route}`, glyph, label(en, fa))).join("")}
      ${quickMenu ? `<button type="button" data-module-toggle="quick" aria-haspopup="dialog" aria-controls="module-quick" aria-expanded="false">${icon("plus")}<span>${label("New entry", "ثبت تراکنش")}</span></button>` : ""}
    </nav>
    <dialog id="module-menu" class="module-dialog module-mobile-menu" aria-label="${label("Menu", "منو")}"><header><a class="module-brand" href="${config.homeHref}"><i>${moduleIcon(key, icon, config.icon)}</i><span><strong>${esc(label(...config.title))}</strong><small>${esc(label(...config.caption))}</small></span></a><form method="dialog"><button class="icon-button" aria-label="${t("Close")}">${icon("close")}</button></form></header><nav class="module-side-navigation"><div data-module-menu-context="main">${mainMenu}</div><div data-module-menu-context="settings" hidden>${settingsMenu}</div>${utilities}</nav><div class="module-sidebar-footer module-mobile-menu-footer">${footer}</div></dialog>
    ${quickMenu}`;
  }

  updateNavigation(root, page, section = "account") {
    section = resolveModuleSettingsSection(this.key, section);
    if (page === "moduleHome" && moduleConfig(this.key).home === "workspace") page = "workspace";
    const context = page === "moduleSettings" ? "settings" : "main";
    const nav = root.querySelector(".module-side-navigation");
    const previous = nav?.dataset.context || "main";
    this.menuScroll ||= {};
    const scrollKey = mode => `${this.key}:${mode}`;
    if (nav && previous !== context) this.menuScroll[scrollKey(previous)] = nav.scrollTop;
    for (const menu of root.querySelectorAll("[data-module-menu-context]")) menu.hidden = menu.dataset.moduleMenuContext !== context;
    for (const utilities of root.querySelectorAll("[data-module-main-utilities]")) utilities.hidden = context === "settings";
    for (const link of root.querySelectorAll("[data-module-page]")) {
      if (link.classList.contains("module-settings-entry")) link.hidden = context === "settings";
      const active = link.dataset.modulePage === page && (!link.dataset.moduleSettingsSection || link.dataset.moduleSettingsSection === section);
      if (active) link.setAttribute("aria-current", "page");
      else link.removeAttribute("aria-current");
    }
    if (nav) {
      nav.dataset.context = context;
      nav.setAttribute("aria-label", context === "settings" ? t("Settings") : label("Companion sections", "بخش‌های هم‌دست"));
      if (previous !== context) nav.scrollTop = this.menuScroll[scrollKey(context)] || 0;
    }
    const activeGroup = nav?.querySelector('.module-nav-links [aria-current="page"]')?.closest(".module-nav-links");
    if (activeGroup) {
      activeGroup.hidden = false;
      activeGroup.parentElement.querySelector("[data-module-nav-toggle]")?.setAttribute("aria-expanded", "true");
    }
  }

  handle(event) {
    const control = event.target.closest("button, a");
    if (!control) {
      if (event.target.matches(".module-dialog")) {
        const box = event.target.getBoundingClientRect();
        if (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom) event.target.close();
      }
      return;
    }
    const target = control.dataset.moduleToggle;
    const navToggle = control.closest("[data-module-nav-toggle]");
    if (navToggle) {
      const links = navToggle.closest(".module-nav-group").querySelector(".module-nav-links");
      links.hidden = !links.hidden;
      navToggle.setAttribute("aria-expanded", String(!links.hidden));
      return;
    }
    if (target) {
      const dialog = document.getElementById(`module-${target}`);
      dialog.showModal();
      control.setAttribute("aria-expanded", "true");
      dialog.addEventListener("close", () => control.setAttribute("aria-expanded", "false"), { once: true });
    }
    if (control.closest(".module-dialog") && !control.closest("form")) control.closest("dialog").close();
  }
}


