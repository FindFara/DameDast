import { openAnchoredPopover } from "./popover.js";
import { escapeHtml as esc } from "../../finance.js";
import { t } from "../../i18n.js";
import { accountSpace } from "../../account-scope.js";
import { accountAvatarMarkup, bindAccountAvatars } from "../../profile-menu.js";
import { bilingual, productDescription, productName } from "./text.js";

const deskKey = "damedast";
export const moduleHomeHref = definition => definition.route + (definition.key === deskKey || definition.key === "dastpor" ? "" : "#home");
const widgetWorkspaceHref = definition => definition.route + (definition.key === deskKey ? "" : "#workspace");
const railPaths = {"workbench":"<rect x=\"3\" y=\"3\" width=\"8\" height=\"8\" rx=\"2.5\"/><rect x=\"14\" y=\"3\" width=\"7\" height=\"5\" rx=\"2\"/><rect x=\"14\" y=\"11\" width=\"7\" height=\"10\" rx=\"2.5\"/><rect x=\"3\" y=\"14\" width=\"8\" height=\"7\" rx=\"2.5\"/>","plus":"<path d=\"M12 5v14M5 12h14\"/><circle cx=\"12\" cy=\"12\" r=\"10\" opacity=\".12\" fill=\"currentColor\" stroke=\"none\"/>","edit":"<path d=\"m6 15 9-9 3 3-9 9-4 1z\"/><path d=\"m14 7 3 3M5 21h14\"/>","settings":"<path d=\"m9 3-1 3-3 1-2 5 2 5 3 1 1 3h6l1-3 3-1 2-5-2-5-3-1-1-3z\" fill=\"currentColor\" opacity=\".12\" stroke=\"none\"/><circle cx=\"12\" cy=\"12\" r=\"8\"/><circle cx=\"12\" cy=\"12\" r=\"3\"/><path d=\"M12 1v3m0 16v3M1 12h3m16 0h3\"/>","sync":"<path d=\"M6 17a5 5 0 0 1 0-10 6 6 0 0 1 11-1 5 5 0 0 1 1 10\"/><path d=\"m8 13 3 3 5-6\" stroke-width=\"2.4\"/>","profile":"<circle cx=\"12\" cy=\"8\" r=\"4\" fill=\"currentColor\" opacity=\".18\" stroke=\"none\"/><circle cx=\"12\" cy=\"8\" r=\"3.5\"/><path d=\"M4 21c0-5 3-8 8-8s8 3 8 8\"/>"};
Object.assign(railPaths,{
 "home":'<path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1z"/>',
 "widgets":'<rect x="3" y="3" width="7" height="7" rx="2"/><rect x="14" y="3" width="7" height="7" rx="2"/><rect x="3" y="14" width="7" height="7" rx="2"/><path d="M17.5 14v7M14 17.5h7"/>',
 "appearance":'<path d="M12 3a9 9 0 1 0 0 18h1a2 2 0 0 0 1-3.7 1.5 1.5 0 0 1 1-2.8h2A4 4 0 0 0 21 10c0-4-4-7-9-7z"/><circle cx="7.5" cy="10" r="1"/><circle cx="11" cy="6.5" r="1"/><circle cx="16" cy="8" r="1"/><circle cx="7.5" cy="15" r="1"/>'
});
const railIcon = (key, fallback) => railPaths[key] ? `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true">${railPaths[key]}</svg>` : fallback(key);


export function workspaceMenu(applications, selected, current, page, icon, avatar = false) {
  const baseIcon = icon;
  icon = key => railIcon(key,baseIcon);
  const links = applications.filter(({ definition, enabled }) => enabled &&
    (definition.key === deskKey || selected.includes(definition.key)));
  const renderLink = ({ definition }) => {
    const active = page === "workspace" && definition.key === current;
    const label = definition.key === deskKey ? bilingual("Default", "پیش‌فرض") : productName(definition);
    return `<a href="${widgetWorkspaceHref(definition)}" data-workspace-product="${definition.key}" ${active ? 'aria-current="page"' : ""}>
      ${icon(definition.key === deskKey ? "workbench" : definition.icon)}<span>${esc(label)}</span></a>`;
  };
  return `<nav class="workspace-menu" aria-label="${bilingual("Workspaces", "فضاهای کار")}">
    ${avatar ? `<a class="workspace-logo" href="/" aria-label="${bilingual("DemDast", "دم‌دست")}"><img src="/icons/demdast-mark.png" width="32" height="32" alt=""></a>
` : ""}
    <div class="workspace-menu-primary">${links.filter(({ definition }) => definition.key === deskKey).map(renderLink).join("")}
    <div class="workspace-menu-modules">
      ${links.filter(({ definition }) => definition.key !== deskKey).map(renderLink).join("")}
      <button type="button" class="workspace-menu-action" data-platform="applications">${icon("plus")}<span>${bilingual("Add module", "افزودن ماژول")}</span></button>
    </div>
    ${avatar && current !== deskKey ? (() => {
      const definition = applications.find(app => app.definition.key === current)?.definition;
      return definition?.pages[0] ? `<a href="${moduleHomeHref(definition)}">${icon("arrow")}<span>${bilingual("Open product", "باز کردن محصول")}</span></a>` : "";
    })() : ""}
    </div><div class="workspace-menu-utilities">
      ${avatar ? `<button type="button" class="workspace-menu-action" data-platform="edit-layout">${icon("edit")}<span>${bilingual("Edit layout", "ویرایش چیدمان")}</span></button>` : ""}
      <button type="button" class="workspace-menu-action" data-platform="settings" aria-haspopup="dialog" aria-controls="workspace-settings-dialog">${icon("settings")}<span>${t("Settings")}</span></button>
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

export function openApplications(dialog,applications,selected,icon,change,options={}) {
 const anchor=options.anchor || document.querySelector('.workspace-dock [data-platform="applications"]');
 if(!anchor)return;
 const modules=applications.filter(({definition})=>definition.key!==deskKey);
 const markup=`<div class="workspace-mini-modules" aria-label="${bilingual("Modules","ماژول‌ها")}">${modules.map(({definition})=>`
  <a href="${esc(moduleHomeHref(definition))}" data-module-open="${esc(definition.key)}" ${options.current===definition.key ? 'aria-current="page"' : ""}>${icon(definition.icon)}<span><strong>${esc(productName(definition))}</strong><small>${esc(productDescription(definition))}</small></span></a>`).join("")}</div>
  <div class="workspace-mini-actions">${options.settings ? `<button type="button" data-module-account>${railIcon("profile",icon)}${bilingual("Account and settings","حساب و تنظیمات")}</button>` : ""}${options.sync ? `<button type="button" data-module-sync>${railIcon("sync",icon)}${t("Sync")}</button>` : ""}<span role="status" data-module-status></span></div>`;
 const panel=openAnchoredPopover(anchor,markup,async(event,node,close)=>{
  if(event.target.closest("a"))close();
  if(event.target.closest("[data-module-account]")){close();options.settings?.();}
  const sync=event.target.closest("[data-module-sync]");
  if(sync && !sync.disabled){sync.disabled=true;try{await options.sync?.();node.querySelector("[data-module-status]").textContent=bilingual("Synced","همگام‌سازی شد.");}catch(error){options.error?.(error);}finally{sync.disabled=false;}}
 });
 panel.id="workspace-modules-menu";
}
export function workspaceDock(applications,current,icon,session={}) {
 const mark=key=>railIcon(key,icon);
 const modules=["dastpor","sarosamoon","sarzaboon"].map(key=>applications.find(app=>app.definition.key===key)).filter(Boolean);
 const link=(definition,key,label)=>`<a href="${esc(widgetWorkspaceHref(definition))}" data-workspace-product="${esc(definition.key)}" ${definition.key !== deskKey ? `title="${esc(bilingual("Widget workspace: ", "میز کار ویجت‌های ") + productName(definition))}"` : ""} ${definition.key===current ? 'aria-current="page"' : ""}>${mark(key)}<span>${esc(label)}</span></a>`;
 return `<nav class="workspace-dock" aria-label="${bilingual("Workspace navigation","منوی میز کار")}">
  <div class="workspace-dock-links">
   ${link({key:deskKey,route:"/"},"home",bilingual("Workspace","میز کار"))}
   ${modules.map(({definition})=>link(definition,definition.icon,bilingual("Widgets: ", "ویجت ") + productName(definition))).join("")}
  </div>
  <span class="workspace-dock-divider" aria-hidden="true"></span>
  <div class="workspace-dock-tools">
   <button type="button" data-platform="open-modules" aria-haspopup="dialog">${mark("workbench")}<span>${bilingual("Modules","ماژول‌ها")}</span></button>
   <button type="button" data-platform="add-widget" aria-haspopup="dialog" aria-controls="platform-dialog">${mark("widgets")}<span>${bilingual("Widgets","ویجت‌ها")}</span></button>
   <button type="button" data-platform="edit-layout" aria-pressed="false">${mark("edit")}<span>${bilingual("Layout","چیدمان")}</span></button>
   <button type="button" class="workspace-dock-profile" data-platform="profile" aria-label="${t("Account")}" title="${t("Account")}" aria-expanded="false" aria-controls="workspace-account-menu">${accountAvatarMarkup(session)}</button>
  </div>
 </nav>`;
}

export function accountPopoverMarkup(session,icon,amountsVisible=true) {
 const signedIn=accountSpace(session)!=="guest";
 const name=signedIn ? session.name || t("Google account") : bilingual("Guest workspace","میز کار مهمان");
 const row=(action,key,label)=>`<button type="button" data-account-menu="${action}">${railIcon(key,icon)}<span>${label}</span></button>`;
 return `<button type="button" class="workspace-account-heading" data-account-menu="account">${accountAvatarMarkup(session)}<span><strong><bdi dir="auto">${esc(name)}</bdi></strong><small>${bilingual("View profile","مشاهدهٔ پروفایل")}</small></span></button>
 <div class="workspace-account-options">
 ${row("settings","settings",t("Settings"))}
 ${row("appearance","appearance",bilingual("Appearance","ظاهر"))}
 ${row("widgets","widgets",bilingual("Manage widgets","مدیریت ویجت‌ها"))}
 ${signedIn ? row("sync","sync",t("Sync")) : ""}
 <button type="button" role="switch" aria-checked="${!amountsVisible}" data-account-menu="privacy">${icon("wallet")}<span>${bilingual("Hide financial amounts","پنهان‌کردن مبالغ مالی")}</span><i class="account-menu-switch" aria-hidden="true"></i></button>
 </div>
 <div class="workspace-account-auth">${signedIn ? `<button type="button" class="account-menu-logout" data-action="logout">${icon("signOut")}<span>${t("Sign out")}</span></button>` : `<button type="button" data-action="google">${icon("signIn")}<span>${t("Sign in with Google")}</span></button>${session.passwordLogin ? `<button type="button" data-action="password-login">${icon("key")}<span>${t("Sign in to account")}</span></button>` : ""}`}</div>`;
}

export function openAccountPopover(anchor,session,icon,options) {
 const existing=document.getElementById("workspace-account-menu");
 if(existing?.matches(":popover-open")) {existing.hidePopover();return;}
 const panel=openAnchoredPopover(anchor,accountPopoverMarkup(session,icon,options.amountsVisible),(event,node,close)=>{
  const button=event.target.closest("[data-account-menu],[data-action]");
  if(!button)return;
  const action=button.dataset.accountMenu;
  close();
  if(action)options.select(action);
 }, {className:"workspace-account-popover",id:"workspace-account-menu"});
 bindAccountAvatars(panel);
 panel.querySelector("button")?.focus({preventScroll:true});
}
