import { accountAvatarMarkup } from "./profile-menu.js";
import { accountSpace } from "./account-scope.js";
import {contextHelp} from './context-help.js';
import {learningSections} from "./development.js";
import { notificationOptions } from "./notification-preferences.js";
import { dashboardSettings } from "./dashboard-settings-ui.js";
import { themeOptions } from "./themes.js";
import {readNoteSettings} from "./keep-preferences.js";
import { restoredWorkspaces } from "./backup.js";
import { t, getLanguage, getTheme, getDigitStyle, numberLocale } from "./i18n.js";
import { escapeHtml as esc } from "./finance.js";
import { preferences, calendarVisibilityOptions, weeklyAgendaVisibilityOptions } from "./preferences.js";
import { holidayData } from "./holidays.js";
import { companionSettings } from "./platform/shared/companion-settings.js";

export function info(label, text) {
  return contextHelp(t(text), {label:t("About")+" "+t(label)});
}
const row = (label, help, control) =>
  `<div class="setting-row"><div class="setting-label"><label>${t(label)}</label>${info(label, help)}</div><div class="setting-control">${control}</div></div>`;
const option = (value, title, selected) =>
  `<option value="${value}" ${selected === value ? "selected" : ""}>${t(title)}</option>`;
export function themePicker(selected = getTheme()) {
  return `<form class="theme-picker" data-theme-form><fieldset><legend>${t("Theme")}</legend><div class="theme-palette-options">${themeOptions.map(theme => `<label class="theme-palette-option" style="--preview-bg:${theme.background};--preview-accent:${theme.accent}"><input type="radio" name="themeChoice" value="${theme.id}" ${selected === theme.id ? "checked" : ""} required><span class="theme-palette-circle" aria-hidden="true"></span><span class="theme-palette-name">${t(theme.label)}</span></label>`).join("")}</div></fieldset><div class="theme-picker-actions"><button type="submit" class="primary">${t("Save")}</button></div></form>`;
}
export function passwordFormMarkup(setup) {
  return `<form class="account-password-form" data-account-password="${setup ? "setup" : "login"}" method="post">
    <label class="field">${t("Username")}<input name="username" autocomplete="username" pattern="[a-zA-Z0-9._\\-]{3,48}" required maxlength="48" dir="ltr"></label>
    <label class="field">${t("Password")}<input name="password" type="password" autocomplete="${setup ? "new-password" : "current-password"}" minlength="${setup ? 12 : 1}" maxlength="128" required dir="ltr"></label>
    ${setup ? `<label class="field password-confirmation-field">${t("Confirm password")}<input name="passwordConfirmation" type="password" autocomplete="new-password" minlength="12" maxlength="128" required dir="ltr"></label>` : ""}
    <p data-password-error role="alert" hidden></p>
    <div class="account-password-actions"><button type="submit" class="primary">${t(setup ? "Register" : "Sign in")}</button></div>
  </form>`;
}
export function settingsPage(c, { icon, actionButton, pageHeading }) {
  const p = preferences(),
    button = (action, label) => actionButton(action, label, "", "secondary");
  const workspaces = restoredWorkspaces();
  const groupIcons={companions:'workbench',workspace:'projects',appearance:'sun',dashboard:'overview',week:'calendar',notifications:'bell',notes:'notes',calendar:'calendar',account:'accounts',backups:'download',devices:'connected',demo:'wallet'};
  const groups=[['appearance','Appearance'],['companions','Companions'],...(!c.product ? [['dashboard','Dashboard layout']] : []),['week','This week'],['notifications','Notification settings'],['notes','Notes settings'],['calendar','Calendar'],['account','Account'],['backups','Backups'],['devices','Data and devices'],...(workspaces.length?[['workspace','Backup data copies']]:[]),...(c.session.demoEnabled?[['demo','Sample data']]:[])];
  const selected=c.settingsActiveGroup||Object.keys(c.settingsGroupsOpen||{}).find(id=>c.settingsGroupsOpen[id])||'appearance';
  const active=groups.some(([id])=>id===selected)?selected:'appearance';
  const navButton=([id,label])=>`<button type="button" data-settings-section="${id}" aria-controls="settings-panel-${id}" aria-current="${active===id?'page':'false'}">${icon(groupIcons[id]||'settings')}<span>${t(label)}</span></button>`;
  const groupLabel=(en,fa)=>getLanguage()==="fa"?fa:en;
  const navGroups=[["Account","حساب کاربری",["account"]],["Preferences","تنظیمات",["appearance","companions","dashboard","week","notifications","notes","calendar"]],["Data","داده‌ها",["backups","devices","workspace","demo"]]];
  const submenu=`<nav class="settings-submenu" aria-label="${t('Settings')}">${navGroups.map(([en,fa,ids])=>{const items=ids.map(id=>groups.find(group=>group[0]===id)).filter(Boolean);return items.length?`<div class="settings-nav-group"><span class="settings-nav-caption">${groupLabel(en,fa)}</span>${items.map(navButton).join("")}</div>`:"";}).join("")}</nav>`;
  const startGroup = (id, label, style = "") => `<section class="panel setting-group ${style}" data-setting-group="${id}" id="settings-panel-${id}" aria-labelledby="settings-title-${id}" ${active===id?'':'hidden'}><h2 class="settings-section-heading" id="settings-title-${id}"><span class="asset-row-symbol">${icon(groupIcons[id]||'settings')}</span>${t(label)}</h2><div class="setting-group-content">`;
  const endGroup = `</div></section>`;
  return `<div class="settings-page collection-page collection-settings">${pageHeading(c, "Settings")}<div class="settings-shell">${submenu}<div class="settings-layout settings-v2">${workspaces.length ? `${startGroup("workspace", "Backup data copies", "settings-workspace")}${row("Data source", "Choose the current account data or a local copy restored from backup.", `<select id="workspace-setting" aria-label="${t("Data source")}">${c.session.authenticated ? `<option value="google" ${c.space.startsWith("google:") ? "selected" : ""}>${t("Google account")}</option>` : ""}${!c.session.authenticated ? `<option value="guest" ${c.space === "guest" ? "selected" : ""}>${t("Local")}</option>` : ""}${workspaces.map((w) => `<option value="${w.scope}" ${c.space === w.scope ? "selected" : ""}>${esc(w.name)}</option>`).join("")}</select>`)}${endGroup}` : ""}
 ${startGroup("companions", "Companions")}${companionSettings(c)}${endGroup}
 ${startGroup("appearance", "Appearance")}${appearanceSettings(c)}
 ${endGroup}${c.product ? "" : `${startGroup("dashboard", "Dashboard layout")}${dashboardSettings(c.dashboardLayoutDraft || p.dashboardLayout, !!c.dashboardLayoutDraft, icon)}${endGroup}`}${startGroup("week", "This week")}
 ${weekSettings(c)}
 ${endGroup}${startGroup("notifications", "Notification settings")}
 <div class="notification-setting-options">${notificationOptions.map(([id,label]) => `<label class="notification-setting-option"><span>${t(label)}</span><input type="checkbox" role="switch" data-notification-kind="${id}" ${p.notificationKinds.includes(id) ? 'checked' : ''} aria-label="${t(label)}"></label>`).join('')}</div>
 ${endGroup}${startGroup("notes", "Notes settings")}
 ${notesSettings(c)}
 ${endGroup}${startGroup("calendar", "Calendar")}
 ${calendarSettings(c)}
 ${endGroup}
 ${startGroup("account", "Account", "data-settings")}${accountSettings(c, { actionButton })}
 ${endGroup}${startGroup("backups", "Backups", "data-settings")}
 <div class="backup-section-options">
 ${row("Notes backup", "Includes notes, tasks, projects, habits, saved links and reminders.", button("backup-notes", "Export notes"))}
 ${row("Financial backup", "Includes accounts, transactions, installments, budgets, assets and financial plans.", button("backup-finance", "Export finances"))}
 </div>
 ${row("Full backup", "Includes both sections and all app preferences.", button("backup", "Export everything"))}
 ${row("Restore backup", "Opens a validated backup as a local data copy. Your existing records are kept.", button("restore-backup", "Import backup"))}
 ${endGroup}${startGroup("devices", "Data and devices")}
 ${row("Download extension", "Capture selected holdings from your financial sites.", `<a class="secondary button settings-extension-download" href="/downloads/damdast-extension.zip" download>${icon('download')}${t('Download extension')}</a>`)}
 ${row("Reminders", "Background notifications need permission, sign-in and the .NET reminder service.", button("push", "Enable reminders"))}
 ${row("Device", "Install the same web app on your phone or desktop.", button("install", "Install app"))}
 ${endGroup}
 ${c.session.demoEnabled ? `${startGroup("demo", "Sample data")}<div class="demo-actions">${button("demo", "Try demo")}${c.space === "demo" ? button("reset-demo", "Reset demo") : ""}</div>${endGroup}` : ""}</div></div></div>`;
}

export const settingsActionButton = (action, label, attributes = "", style = "secondary") =>
  `<button type="button" class="${style}" data-action="${esc(action)}" ${attributes}>${t(label)}</button>`;

export function appearanceSettings(c) {
  return `
 ${row("Language", "Changes the app language and reading direction.", `<select id="language-setting" aria-label="${t("Language")}">${option("en", "English", getLanguage())}${option("fa", getLanguage() === "en" ? "Fa" : "فارسی", getLanguage())}</select>`)}
 <label class="glass-transparency-setting"><input type="checkbox" data-glass-transparency ${globalThis.document?.documentElement?.dataset.transparency === "reduced" ? "checked" : ""}>${t("Reduce transparency")}</label>
 ${row("Number display", "Choose Persian or English digits independently of the app language.", `<select id="digit-style-setting" aria-label="${t('Number display')}">${option('auto','Follow app language',getDigitStyle())}${option('fa','Persian digits',getDigitStyle())}${option('en','English digits',getDigitStyle())}</select>`)}
 <div class="setting-row theme-setting-row"><div class="setting-label"><label>${t("Theme")}</label>${info("Theme", "Choose Blue Glass Light or Dark, then save.")}</div><div class="setting-control">${themePicker(c.themeDraft || getTheme())}</div></div>

`;
}

export function accountSettings(c, { actionButton = settingsActionButton, guestName } = {}) {
  const button = (action, label) => actionButton(action, label, "", "secondary");
  const groupLabel = (en, fa) => getLanguage() === "fa" ? fa : en;
  return `
 <div class="settings-account-identity">${accountAvatarMarkup(c.session)}<div><strong><bdi dir="auto">${esc(accountSpace(c.session)!=="guest"?c.session.name||t("Google account"):guestName || groupLabel("Guest workspace","میز کار مهمان"))}</bdi></strong><small>${accountSpace(c.session)!=="guest"?t("Google account"):groupLabel("Local account","حساب محلی")}</small></div></div>
 ${row("Sign in / sign up", "Google identifies your account; records and drawings sync to your app server.", button(c.space.startsWith("google:") ? "sync" : c.session.authenticated ? "workspace-google" : "google", c.space.startsWith("google:") ? "Sync" : c.session.authenticated ? "Open Google workspace" : "Sign in / sign up"))}
 ${c.session.canSetPassword ? passwordFormMarkup(true)
  : !c.session.passwordLogin ? `<p class="small-note">${t("Username and password setup requires the DameDast server.")}</p>`
  : !c.session.authenticated ? row("Sign in to account", "To set up a username and password, sign in with Google first.", button("password-login", "Sign in to account"))
  : ""}
 ${c.space.startsWith("google:") ? row("Pending changes", "Changes waiting to be accepted by the server.", button("review-pending", "Review pending")) + row("Guest data", "Copy local records into your signed-in workspace.", button("migrate-guest", "Import")) : ""}
 ${c.session.authenticated ? row("Google account", "Signs this device out of your workspace.", button("logout", "Sign out")) : ""}
`;
}

export function weekSettings(c) {
  const p = preferences();
  const allowed = c.product === "sarosamoon" ? ["habit", "todo"] : c.product === "sarzaboon" ? ["study", "plan", "essay", "vocabulary", "lesson"] : null;
  const choices = weeklyAgendaVisibilityOptions.filter(([id]) => !allowed || allowed.includes(id));
  return `
 <div class="notification-setting-options">${[...choices,...(c.product === "sarosamoon" ? [] : learningSections(c.records)).map(r=>['custom:'+r.id,r.data.name])].map(([id,label])=>`<label class="notification-setting-option"><span>${esc(id.startsWith('custom:')?label:t(label))}</span><input type="checkbox" role="switch" data-weekly-agenda-item="${id}" ${p.weeklyAgendaHidden.includes(id)?'':'checked'} aria-label="${esc(id.startsWith('custom:')?label:t(label))}"></label>`).join('')}</div>
`;
}

export function notesSettings(c) {
  const notes = readNoteSettings(c.space);
  return `
 ${row("Default notes view", "Choose the initial layout for your notes.", `<select data-note-preference="view" aria-label="${t("Default notes view")}">${option("grid","Grid",notes.view)}${option("list","List",notes.view)}</select>`)}
 ${row("Text link previews", "Show a compact text preview for links in notes.", `<label class="switch-control"><input type="checkbox" data-note-preference="linkPreviews" ${notes.linkPreviews ? "checked" : ""} aria-label="${t("Text link previews")}"><span></span></label>`)}
`;
}

export function calendarSettings(c) {
  const p = preferences();
  const choices = calendarVisibilityOptions.filter(([kind]) => c.product !== "sarosamoon" || ["event", "task", "reminder"].includes(kind));
  return `
 ${row("Calendar system", "Calendar views and repeating events can use Persian or Gregorian months.", `<select data-preference="calendar" aria-label="${t("Calendar system")}">${option("persian", "Solar Hijri", p.calendar)}${option("gregory", "Gregorian", p.calendar)}</select>`)}
 ${row("First day of week", "Sets the first column in week and month views.", `<select data-preference="weekStart" aria-label="${t("First day of week")}">${option(6, "Saturday", p.weekStart)}${option(1, "Monday", p.weekStart)}${option(0, "Sunday", p.weekStart)}</select>`)}
 ${row("Weekend", "Marks your non-working days without changing event dates.", `<select data-preference="weekend" aria-label="${t("Weekend")}">${option("friday", "Friday", p.weekend)}${option("thursday-friday", "Thursday and Friday", p.weekend)}${option("saturday-sunday", "Saturday and Sunday", p.weekend)}</select>`)}
 ${row("Iran holidays", "Shows holidays from the dated calendar dataset. Ad-hoc closures are not included.", `<label class="switch-control"><input type="checkbox" data-preference="holidays" ${p.holidays ? "checked" : ""} aria-label="${t("Iran holidays")}"><span></span></label>`)}
 ${row("Show on calendar", "Choose which items appear on your calendar. This choice is saved on this device.", `<div class="calendar-visibility-options" role="group" aria-label="${t("Show on calendar")}">${choices.map(([kind, label]) => `<label class="planner-filter"><input type="checkbox" data-calendar-item="${kind}" ${p.calendarItems.includes(kind) ? "checked" : ""}><span class="kind-dot kind-${kind}"></span>${t(label)}</label>`).join("")}</div>`)}
 <p class="holiday-coverage small-note">${t("Local holiday calendar")} · ${t("Available through")} ${holidayData.years.at(-1).toLocaleString(numberLocale(),{useGrouping:false})}</p>
`;
}

