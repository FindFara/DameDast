import { accountSettings, appearanceSettings, weekSettings, notesSettings, calendarSettings, settingsActionButton as button } from "../../settings-ui.js";
import { notificationOptions } from "../../notification-preferences.js";
import { preferences } from "../../preferences.js";
import { t } from "../../i18n.js";
import { bilingual as label } from "./text.js";
import { moduleConfig, moduleSettingsSections } from "./module-config.js";

import { companionSettings } from "./companion-settings.js";

const panel = (id, title, content) => `<section class="panel setting-group" id="module-settings-${id}" aria-labelledby="module-settings-title-${id}"><h2 class="settings-section-heading" id="module-settings-title-${id}">${title}</h2><div class="setting-group-content">${content}</div></section>`;
const row = (title, control) => `<div class="setting-row"><div class="setting-label">${title}</div><div class="setting-control">${control}</div></div>`;

export function moduleSettingsPage(c, icon) {
  const enabled = preferences().notificationKinds;
  const notifications = notificationOptions.filter(([kind]) => moduleConfig(c.product).notifications.includes(kind));
  const sections = {
    account: () => accountSettings(c, { guestName: label("Guest account", "حساب مهمان") }),
    appearance: () => appearanceSettings(c),
    companions: () => companionSettings(c),
    week: () => weekSettings(c),
    notes: () => notesSettings(c),
    calendar: () => calendarSettings(c),
    notifications: () => `<div class="notification-setting-options">${notifications.map(([kind, title]) => `<label class="notification-setting-option"><span>${t(title)}</span><input type="checkbox" role="switch" data-notification-kind="${kind}" ${enabled.includes(kind) ? "checked" : ""} aria-label="${t(title)}"></label>`).join("")}</div>`,
    backups: () => (c.product === "dastpor" ? row(t("Financial backup"), button("backup-finance", "Export finances")) : row(t("Notes backup"), button("backup-notes", "Export notes"))) + row(t("Restore backup"), button("restore-backup", "Import backup")),
    devices: () => (c.product === "dastpor" ? row(t("Download extension"), `<a class="secondary button settings-extension-download" href="/downloads/damdast-extension.zip" download>${icon("download")}${t("Download extension")}</a>`) : "") + row(t("Reminders"), button("push", "Enable reminders")) + row(t("Device"), button("install", "Install app")),
  };
  const sectionsList = moduleSettingsSections(c.product);
  const active = sectionsList.find(([id]) => id === c.moduleSettingsSection) || sectionsList[0];
  return `<section class="module-settings settings-page collection-settings" data-module-settings-panel="${active[0]}">
    <header class="module-content-heading"><h1>${t("Settings")}</h1></header>
    ${panel(active[0], t(active[2]), sections[active[0]]())}
  </section>`;
}

export function moduleProfilePage(c) {
  return `<section class="module-settings module-account settings-page collection-settings">
    <header class="module-content-heading"><h1>${label("User account", "حساب کاربری")}</h1></header>
    ${panel("account", t("Account"), accountSettings(c, { guestName: label("Guest account", "حساب مهمان") }))}
  </section>`;
}

