import { defaultNotificationKinds, normalizeNotificationKinds } from "./notification-preferences.js";
import { defaultDashboardLayout, normalizeDashboardLayout } from "./dashboard-layout.js";
import { scopedStorageKey } from "./account-scope.js";
const key = "damdast-preferences-v2";
export const calendarVisibilityOptions = [
  ["event", "Events"],
  ["task", "Tasks"],
  ["reminder", "Reminders"],
  ["installment", "Installments"],
  ["goal", "Goals"],
];
export const weeklyAgendaVisibilityOptions = [
 ['study','Specialized study'],['plan','Personal development'],['essay','Essay'],
 ['vocabulary','Vocabulary'],['lesson','Language lesson'],['habit','Routines'],['todo','To-do'],
];
const validWeeklyArea=kind=>weeklyAgendaVisibilityOptions.some(([allowed])=>allowed===kind)||typeof kind==='string'&&/^custom:[\da-f]{8}(-[\da-f]{4}){3}-[\da-f]{12}$/i.test(kind);
const defaults = {
  weeklyAgendaHidden: [],
  dashboardLayout: defaultDashboardLayout(),
  notificationKinds: defaultNotificationKinds(),
  calendar: "persian",
  weekStart: 6,
  weekend: "friday",
  holidays: true,
  workbenchEditing: false,
  calendarItems: calendarVisibilityOptions.map(([kind]) => kind),
};
export function preferences() {
  try {
    const raw = JSON.parse(localStorage.getItem(scopedStorageKey(key)) || "{}");
    const saved = raw && typeof raw === "object" && !Array.isArray(raw) ? { ...raw } : {};
    // A retired or damaged field must not reset the rest of the user's customization.
    const valid = {
      calendar: value => ["persian", "gregory"].includes(value),
      weekStart: value => [0, 1, 6].includes(value),
      weekend: value => ["friday", "thursday-friday", "saturday-sunday"].includes(value),
      holidays: value => typeof value === "boolean",
      workbenchEditing: value => typeof value === "boolean",
      digits: value => ["auto", "fa", "en"].includes(value),
    };
    for (const [field, accepts] of Object.entries(valid))
      if (field in saved && !accepts(saved[field])) delete saved[field];
    if('weeklyAgendaHidden' in saved){
      if(!Array.isArray(saved.weeklyAgendaHidden))delete saved.weeklyAgendaHidden;
      else saved.weeklyAgendaHidden=[...new Set(saved.weeklyAgendaHidden)].filter(validWeeklyArea);
    }
    if ("calendarItems" in saved) {
      if (!Array.isArray(saved.calendarItems)) delete saved.calendarItems;
      else saved.calendarItems = [...new Set(saved.calendarItems)].filter(kind => calendarVisibilityOptions.some(([allowed]) => allowed === kind));
    }
    return validatePreferences({
      ...defaults,
      ...saved,
    });
  } catch {
    return { ...defaults, dashboardLayout: defaultDashboardLayout(), notificationKinds: defaultNotificationKinds() };
  }
}
export function validatePreferences(value) {
  if (
    !value ||
    (value.digits!==undefined && !["auto","fa","en"].includes(value.digits)) ||
    (value.weeklyAgendaHidden!==undefined&&(!Array.isArray(value.weeklyAgendaHidden)||value.weeklyAgendaHidden.some(kind=>!validWeeklyArea(kind))||new Set(value.weeklyAgendaHidden).size!==value.weeklyAgendaHidden.length)) ||
    !["persian", "gregory"].includes(value.calendar) ||
    ![0, 1, 6].includes(value.weekStart) ||
    !["friday", "thursday-friday", "saturday-sunday"].includes(value.weekend) ||
    typeof value.holidays !== "boolean" ||
    (value.workbenchEditing !== undefined &&
      typeof value.workbenchEditing !== "boolean") ||
    (value.calendarItems !== undefined &&
      (!Array.isArray(value.calendarItems) ||
        value.calendarItems.some((kind) =>
          !calendarVisibilityOptions.some(([allowed]) => kind === allowed)) ||
        new Set(value.calendarItems).size !== value.calendarItems.length))
  )
    throw Error("Invalid preferences.");
  const current = { ...value, weeklyAgendaHidden:[...(value.weeklyAgendaHidden||[])], dashboardLayout: normalizeDashboardLayout(value.dashboardLayout), notificationKinds: normalizeNotificationKinds(value.notificationKinds) };
  delete current.mainBackground; // Ignore the retired background override in old settings and backups.
  return current;
}
export function savePreferences(value) {
  const next = validatePreferences({ ...preferences(), ...value });
  localStorage.setItem(scopedStorageKey(key), JSON.stringify(next));
  return next;
}
