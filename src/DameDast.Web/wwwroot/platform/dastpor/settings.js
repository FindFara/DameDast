import { accountSettings, appearanceSettings, settingsActionButton as button } from "../../settings-ui.js";
import { notificationOptions } from "../../notification-preferences.js";
import { preferences } from "../../preferences.js";
import { t } from "../../i18n.js";
import { bilingual as label } from "../shared/text.js";

const panel = (id, title, content) => `<section class="panel setting-group" id="dastpor-settings-${id}" aria-labelledby="dastpor-settings-title-${id}"><h2 class="settings-section-heading" id="dastpor-settings-title-${id}">${title}</h2><div class="setting-group-content">${content}</div></section>`;
const row = (title, control) => `<div class="setting-row"><div class="setting-label">${title}</div><div class="setting-control">${control}</div></div>`;

export const financeSettingsSections = [
  ["account", "user", "User account"],
  ["appearance", "sun", "Appearance"],
  ["notifications", "bell", "Notification settings"],
  ["backups", "download", "Backups"],
  ["devices", "connected", "Data and devices"],
];

export function financeSettingsPage(c, icon) {
  const enabled = preferences().notificationKinds;
  const notifications = notificationOptions.filter(([kind]) => ["installments", "goals", "checks"].includes(kind));
  const sections = {
    account: () => accountSettings(c, { guestName: label("Guest account", "حساب مهمان") }),
    appearance: () => appearanceSettings(c),
    notifications: () => `<div class="notification-setting-options">${notifications.map(([kind, title]) => `<label class="notification-setting-option"><span>${t(title)}</span><input type="checkbox" role="switch" data-notification-kind="${kind}" ${enabled.includes(kind) ? "checked" : ""} aria-label="${t(title)}"></label>`).join("")}</div>`,
    backups: () => row(t("Financial backup"), button("backup-finance", "Export finances")) + row(t("Restore backup"), button("restore-backup", "Import backup")),
    devices: () => row(t("Download extension"), `<a class="secondary button settings-extension-download" href="/downloads/damdast-extension.zip" download>${icon("download")}${t("Download extension")}</a>`) + row(t("Reminders"), button("push", "Enable reminders")) + row(t("Device"), button("install", "Install app")),
  };
  const active = financeSettingsSections.find(([id]) => id === c.financeSettingsSection) || financeSettingsSections[0];
  return `<section class="dastpor-settings settings-page collection-settings" data-finance-settings-section="${active[0]}">
    <header class="dastpor-content-heading"><h1>${t("Settings")}</h1></header>
    ${panel(active[0], t(active[2]), sections[active[0]]())}
  </section>`;
}

export function financeProfilePage(c) {
  return `<section class="dastpor-settings dastpor-account settings-page collection-settings">
    <header class="dastpor-content-heading"><h1>${label("User account", "حساب کاربری")}</h1></header>
    ${panel("account", t("Account"), accountSettings(c, { guestName: label("Guest account", "حساب مهمان") }))}
  </section>`;
}
