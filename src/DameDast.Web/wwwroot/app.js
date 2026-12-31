import { hasModuleNavigation, usesModuleNavigation, moduleConfig, resolveModuleSettingsSection } from "./platform/shared/module-config.js";
import { editGoal, goalsPage } from "./platform/sarosamoon/goals.js";
import { moduleProfilePage, moduleSettingsPage } from "./platform/shared/module-settings.js";
import { ProductPlatform } from "./platform/shared/platform.js";
import { layoutRect } from "./platform/shared/ui-scale.js";
import { bilingual } from "./platform/shared/text.js";
import {tehranParts} from './organizer.js';
import {portfolioDayChanges,validatePortfolioDay,missingPortfolioDates,currentPortfolioPoint} from './portfolio-history-store.js';
import { filterAssetMarketOptions } from "./assets-ui.js";
import {assetCategory} from './asset-categories.js';
import {installContextHelp} from './context-help.js';
import {validateLockedRelease,checkLockedReleaseChange} from "./locked-assets.js";
import { portfolioHistorySymbols,portfolioValueHistory } from "./asset-dashboard.js";
import { openMarketRequest } from "./market-request.js";
import { showFeedback } from "./feedback.js";
import { normalizeFixedExpense } from "./fixed-expense-schedule.js";
import { emptyPaymentFilters, normalizePaymentFilters } from "./payment-filters.js";
import { assetKinds, preserveAssetTypes, assetTypePreset, assetValueText } from "./asset-types.js";
import { importedAssetChanges, importedAssetFromForm, selectedAssetSnapshots } from './asset-import.js';
import { financeGroup, financeGroups, financeTypeField } from "./finance-collections.js";
import { learningWeekChanges, learningWeekDays } from "./learning-week.js";
import { LearningWeekController } from "./learning-week-controller.js";
import { enabledNotificationReport } from "./notification-preferences.js";
import { closeIcon, chevronIcon } from "./ui-icons.js";
import { defaultDashboardLayout, moveDashboardSection, toggleDashboardSection } from "./dashboard-layout.js";
import { validateExercise } from "./exercise.js";
import { ExerciseClock } from "./exercise-clock.js";
import { developmentKind, validateDevelopment, learningSections } from "./development.js";
import { isTheme } from "./themes.js";
import { developmentArea, developmentFields, toggleDevelopmentFields } from "./development-ui.js";
import { prepareDevelopmentResources } from "./development-resources.js";
import { dailyVocabulary } from "./language-model.js";
import { LanguageController } from "./language-controller.js";
import { languagePages, validateLanguage } from "./language-model.js";
import {synchronizePageToolbar, resetPageToolbar} from "./page-toolbar.js";
import {saveNoteSettings} from "./keep-preferences.js";
import {validateNote,checkLabelName,prepareNoteSave} from "./keep-model.js";
import { validateProductivity, habitLogId } from "./productivity.js";
import { searchResults } from "./productivity-ui.js";
import { extensionClips, acknowledgeClip } from "./clip-inbox.js";
import { accountSpace, setAccountScope, scopedStorageKey, accountHeaders, initialSpace, canOpenSpace } from "./account-scope.js";
import { parseCardNumber } from "./account-card-number.js";
import { ProfileMenu, bindAccountAvatars } from "./profile-menu.js";
import { passwordFormMarkup } from "./settings-ui.js";
import { filterTransactions, normalizeTransactionFilters } from "./transaction-board.js";
import { migrateLegacyPreferences } from "./legacy-storage.js";
import { readPins, togglePin, savePins } from "./nav-pins.js";
import "./select-sheet.js";
import "./date-picker.js";
import { isDrawingNote, toggleTask } from "./notebook.js";
import { NotePageController, isNoteRoute } from "./keep-notes.js";
import { DeskToolController } from "./desk-tool-controller.js";
import { PlannerController } from "./planner-controller.js";
import { validateCalendarEntry, shiftDay } from "./planner.js";
import { preferences, savePreferences } from "./preferences.js";
import {
  createBackup,
  readBackupFile,
  restoreBackup,
  rememberRestoredWorkspace,
  restoredWorkspaces,
} from "./backup.js";
import { WorkbenchController } from "./workbench-controller.js";
import { CreateMenuController, createLauncher } from "./create-menu.js";
import { WORKBENCH_ID, validateWorkbench } from "./workbench.js";
import { validateDrawing } from "./drawing.js";
import {
  assetEntries,
  validatePosition,
  normalizeDecimal,
  decimalUnits,
  decimalText,
  assetWholeToman,
  marketValueCents,
} from "./assets.js";
import { assetLotRow } from "./assets-ui.js";
import {
  installNumericFormatting,
  formatNumericFields,
  plainNumeric,
  groupedNumeric,
} from "./number-inputs.js";
import { fromJalali, validIso } from "./calendar.js";
import { instruments as marketInstruments } from "./market-catalog.js";
import { navigationGroups, plannerPages, resolveLearningRoute, resolveFinanceRoute } from "./navigation.js";
import {
  organizerReport,
  notificationKey,
  parseTimes,
  validateReminder,
} from "./organizer.js";
import {
  organizerTab,
  notificationsMarkup,
} from "./organizer-ui.js";
import {
  dateControl,
  monthOf,
  shiftMonth,
  inMonth,
  validMonth,
  updateCalendarControl,
  solarNumeric,
  dateInMonth,
} from "./calendar.js";
import {
  categoryList,
  categoryHasTransactions,
  visibleBudgets,
  categoryInfo,
  validatePlan,
  recurringForMonth,
  categoryColors,
} from "./planning.js";
import { planEditorRow } from "./planning-ui.js";
import { parseBenchmarkCsv } from "./backtest.js";
import { syncBatch } from "./connected-store.js";
import { loadSpace, saveSpace } from "./store.js";
import { ConnectedStore } from "./connected-store.js";
import { demoPortfolio } from "./connected-ui.js";
import {
  BUNDLE,
  normalizeBundle,
} from "./extension/shared/portfolio.js";
import {
  categories,
  today,
  money,
  addMonths,
  escapeHtml as esc,
  materialize,
  makeDemo,
  DEMO_VERSION,
} from "./finance.js";
import {
  t,
  message,
  isRtl,
  locale,
  localizedNumber,
  getLanguage,
  getTheme,
  getDigitStyle,
  setDigitStyle,
  numberLocale,
  setLanguage,
  setTheme,
  applyPreferences,
  effectiveTheme,
} from "./i18n.js";
import {
  sections,
  icon,
  renderPage,
  editorFields,
  addLabel,
  pickerCaption,
} from "./ui.js";

import { createPageViewTracker } from "./page-views.js";
const trackPageView = createPageViewTracker();
migrateLegacyPreferences();
const $ = (selector) => document.querySelector(selector);
installContextHelp(document);
const profileMenu = new ProfileMenu($("#profile-button"), $("#profile-menu"));
let connectedFilter = "all";
const financeFilters = { installments:"all", assets:"all" };
let assetImportDraft=null,extensionReceiving=false;
let paymentFilterOpen = false, paymentAll = false;
let paymentFilters = emptyPaymentFilters(), paymentPage = 1, fixedDateTouched = false;
let financeRoute = null;
const financeDrafts = new Map();
let dashboardAmountsVisible = false;
let assetKey = "",
  assetPeriod = 30,
  assetSort = null,
  assetHoldingsTab = "assetPosition",
  assetCurves = {},
  assetHistoryLoading = false,
  assetGeneration = 0;
let developmentDate = today();
let learningCategory = "all";
let developmentEditorSpace = null;
let projectId = null;
let clipInbox = [];
const connected = new ConnectedStore(() => {
  if (ready && ["assets", "connected", "workbench"].includes(page)) render();
  if(ready)void storeImportedAssets().catch(showError);
});
let assetImportPromise=Promise.resolve();
let session = { authenticated: false, googleConfigured: false, demoEnabled: false },
  space = "guest",
  state,
  page = "overview";
let selectedMonth = monthOf(today()),
  filter = "",
  typeFilter = "",
  flowPeriod = "monthly";
let transactionFilters = {};
let transactionFiltersOpen = false;
let refreshInProgress = false;
let notificationsHtml = "";
let editorPreset = null;
let marketCategory = "all",
  marketSearch = "",
  serverClockSkew = 0;
const navGroupsOpen = {};
const pinnablePages = navigationGroups.flatMap(group => group.items);
let navPins = readPins(pinnablePages);
let notesView = "grid";
try { if (localStorage.getItem(scopedStorageKey("damedast-notes-view")) === "list") notesView = "list"; } catch {}
const settingsGroupsOpen = {};
let settingsActiveGroup = "appearance";
let themeDraft = null;
let dashboardLayoutDraft = null;
const noteLayout = new ResizeObserver(entries => {
  for (const { target } of entries) {
    const gap = parseFloat(getComputedStyle(target).marginBottom) || 0;
    const span = `span ${Math.ceil(layoutRect(target).height + gap)}`;
    if (target.style.gridRowEnd !== span) target.style.gridRowEnd = span;
  }
});

let benchmarkData = null,
  benchmarkLoading = false,
  benchmarkError = "",
  benchmarkCap = 40,
  benchmarkFundMin = 20;
let editing = null,
  editorKind,
  movementType = "expense",
  installPrompt,
  syncPromise,
  ready = false;
let marketData = null,
  marketHistory = [],
  marketSymbol = "GOLD",
  marketPeriod = 7,
  marketLoading = false,
  marketHistoryLoading = false,
  lastMarketRead = 0,
  marketError = "",
  historyGeneration = 0;
const channel =
  "BroadcastChannel" in window ? new BroadcastChannel("damedast") : null;
const emptyState = () => ({
  snapshot: { revision: 0, records: [] },
  pending: [],
});
const withLock = (callback) =>
  navigator.locks
    ? navigator.locks.request(`damedast:${space}`, callback)
    : callback();
const records = () => materialize(state).filter((r) => !r.deleted);
const portfolioSnapshots = () => space==='demo'?demoPortfolio():space===accountSpace(session)?connected.snapshots:[];
const assetSnapshots = () => space==='demo'?demoPortfolio():[];
function storeImportedAssets(input=null) {
  const expectedSpace=space,key=input?null:connected.key,snapshots=input||portfolioSnapshots();
  if(!ready||space==='demo'||(!input&&(space!==accountSpace(session)||key!=='portfolio:'+(session.authenticated?session.userId:'guest'))))return Promise.resolve();
  assetImportPromise=assetImportPromise.catch(()=>{}).then(async()=>{
    let changed=false;
    await withLock(async()=>{
      if(space!==expectedSpace||(key&&connected.key!==key))return;
      const next=await loadSpace(expectedSpace),changes=await importedAssetChanges(materialize(next),snapshots);
      if(!changes.length||space!==expectedSpace||(key&&connected.key!==key))return;
      next.pending.push(...changes);await saveSpace(expectedSpace,next);state=next;changed=true;channel?.postMessage({space:expectedSpace});
    });
    if(changed&&space===expectedSpace){render();if(space.startsWith('google:'))void sync();}
  });
  return assetImportPromise;
}
const ofKind = (kind) => records().filter((r) => r.kind === kind);
const categoryOptions = () =>
  categoryList(records(), categories).map((c) => [
    c.id,
    c.builtin ? t(c.name) : c.name,
  ]);
const numInput = (value) =>
  String(value ?? "")
    .replace(/[۰-۹]/g, (c) => String(c.charCodeAt(0) - 1776))
    .replace(/[٠-٩]/g, (c) => String(c.charCodeAt(0) - 1632))
    .replace(/[,٬\s]/g, "")
    .replace(/٫/g, ".");
const context = () => ({
  developmentDate,
  learningCategory,
  projectId,
  amountsVisible: dashboardAmountsVisible,
  settingsGroupsOpen,
  settingsActiveGroup,
  companionApplications: platform.apps(),
  selectedCompanions: platform.selectedWorkspaces(),
  themeDraft,
  dashboardLayoutDraft,
  notesView,
  workbenchEditing: desk.editing,
  planner: planner.state,
  assetKey,
  assetPeriod,
  assetSort,
  assetHoldingsTab,
  assetCurves,
  assetHistoryLoading,
  page,
  now: new Date(Date.now() + serverClockSkew).toISOString(),
  marketCategory,
  marketSearch,
  records: records(),
  space,
  session,
  month: selectedMonth,
  filter,
  typeFilter,
  financeType: financeFilters[page] || "all",
  assetImportDraft:assetImportDraft?.space===space?assetImportDraft:null,
  paymentFilters, paymentPage, paymentFilterOpen, paymentAll,
  transactionFilters,
  transactionFiltersOpen,
  refreshInProgress,
  flowPeriod,
  pendingCount: state.pending.length,
  marketData,
  marketHistory,
  marketSymbol,
  marketPeriod,
  marketLoading,
  marketHistoryLoading,
  benchmarkData,
  benchmarkLoading,
  benchmarkError,
  benchmarkCap,
  benchmarkFundMin,
  marketError,
  connectedSnapshots: portfolioSnapshots(),
  assetSnapshots: assetSnapshots(),
  connectedSession: connected.session,
  connectedStatus: connected.status,
  connectedError: connected.error,
  connectedFilter,
});
const desk = new WorkbenchController({
  context: () => context(),
  save: saveWorkbenchLayout,
  refresh: render,
  error: (error) => showError(error),
  icon,
});
const notePage = new NotePageController({
  context, refresh: render, error: showError,
  save: (data, id, version, noteScope) => commit("note", data, id, false, version, noteScope),
  write: commit, refreshData: refreshWorkspace,
});
const exerciseClock = new ExerciseClock(showError);
const learningWeek = new LearningWeekController({ context, save: saveLearningWeek, saved: () => toast("Saved.") });
const language = new LanguageController({ context, refresh: render, error: showError, save: commit });
const deskTools = new DeskToolController({ context, error: showError });

async function saveWorkbenchLayout(layout, base) {
  if (base.space !== space)
    throw Error("This record changed. Reopen the form.");
  await commit(
    "workbench",
    layout,
    base.record?.id || WORKBENCH_ID,
    false,
    base.record?.version || 0,
    base.space,
  );
}

const network = async (url, options = {}) => {
  const response = await fetch(url, {
    ...options,
    headers: { ...(url === "/api/session" ? {} : accountHeaders(session)), ...options.headers },
    signal: options.signal || AbortSignal.timeout(25000),
  });
  if (response.status === 401 && session.authenticated && url !== "/api/session") reloadAccount();
  return response;
};

const workspaceSettings = document.createElement("dialog");
workspaceSettings.id = "workspace-settings-dialog";
workspaceSettings.setAttribute("aria-labelledby", "workspace-settings-title");
workspaceSettings.addEventListener("close", () => {
  if (workspaceSettings.open) return;
  workspaceSettings.replaceChildren();
  if (page === "workspace") $('.workspace-dock [data-platform="profile"]')?.focus({ preventScroll: true });
});
document.body.append(workspaceSettings);

function renderWorkspaceSettings() {
  workspaceSettings.innerHTML = `<header>
    <h2 id="workspace-settings-title">${t("Settings")}</h2>
    <form method="dialog"><button type="submit" class="platform-button workspace-settings-close" aria-label="${t("Close")}" autofocus><span aria-hidden="true">×</span></button></form>
  </header><div class="workspace-settings-body">${renderPage({ ...context(), page: "settings", product: platform.current.definition.key })}</div>`;
  bindAccountAvatars(workspaceSettings);
}

const platform = new ProductPlatform({
  saveBookmark: (data, old) => commit("bookmark", data, old?.id, false, old?.version),
  newTask: title => planner.dialog(null, { kind: "task", startDate: today(), title }),
  openTask: (record, date, taskId) => planner.dialog(record, taskId ? { taskId } : { occurrence: date }),
  saveNote: text => commit("note", prepareNoteSave(null, { title: text.split("\n")[0].slice(0, 80), body: text, color: "sage" })),
  openSettings(group) {
    if (usesModuleNavigation(platform.current?.definition.key, page)) {
      location.hash = group === "account" ? "profile" : "settings";
      return;
    }
    if (["appearance", "account"].includes(group)) settingsActiveGroup = group;
    renderWorkspaceSettings();
    if (!workspaceSettings.open) workspaceSettings.showModal();
  },
  async review(card, known) {
    const intervalDays = known ? Math.min(90, (card.review?.data.intervalDays || 1) * 2) : 1;
    const reviewedOn = today();
    const dueOn = new Date(Date.parse(reviewedOn + "T12:00:00Z") + intervalDays * 86400000).toISOString().slice(0, 10);
    await commit("languageReview", { vocabularyId: card.vocabularyId, term: card.term, reviewedOn, dueOn, intervalDays },
      card.review?.id, false, card.review?.version);
  },
  amountsVisible: () => dashboardAmountsVisible,
  session: () => session, scope: () => space === "demo" ? "demo" : accountSpace(session), network, icon, render, sync, error: showError,
  financeEntry(kind, preset, id) {
    if (id) openEditor("transaction", id);
    else if (["income", "expense"].includes(kind)) openEditor("transaction", null, kind, preset);
    else openEditor(kind);
  },
  action: name => {
    if (name === "privacy") { dashboardAmountsVisible = !dashboardAmountsVisible; render(); return; }
    if (name === "finance-quick") {
      const dialog = $("#platform-dialog");
      dialog.onclick = null;
      const options = [["income", "Income"], ["expense", "Expense"], ["transfer", "Transfer"],
        ["account", "New account"], ["assetPosition", "Add asset"], ["installment", "New installment"]];
      dialog.innerHTML = `<header><h2>${bilingual("Quick entry", "ثبت سریع")}</h2><form method="dialog"><button class="platform-button">${t("Close")}</button></form></header>
        <div class="widget-library">${options.map(([kind, label]) => `<button type="button" class="platform-button" data-quick-finance="${kind}">${t(label)}</button>`).join("")}</div>`;
      dialog.querySelectorAll("[data-quick-finance]").forEach(button => button.onclick = () => {
        dialog.close(); platform.callbacks.action(button.dataset.quickFinance);
      });
      dialog.showModal();
      return;
    }
    if (name.startsWith("goal-")) {
      const record = ofKind("personalGoal").find(row => row.id === name.split(":")[1]);
      editGoal(platform.grid, record,
        (data, old) => commit("personalGoal", data, old?.id, false, old?.version),
        old => commit("personalGoal", old.data, old.id, true, old.version));
      return;
    }
    if (name === "task") { planner.dialog(null, { kind: "task", startDate: today() }); return; }
    if (name === "word" || name === "learning-goal") {
      const goal = name === "learning-goal";
      const vocabulary = dailyVocabulary(records(), today());
      const previousGoal = ofKind("languageGoal")[0];
      const dialog = platform.grid.dialog(goal ? bilingual("Daily goal", "هدف روزانه") : bilingual("Add word", "افزودن لغت"),
        `<form class="workspace-settings" data-language-quick>
          ${goal ? `<label>${bilingual("Words per day", "لغت در روز")}<input name="dailyWords" type="number" min="1" max="500" required value="${previousGoal?.data.dailyWords || 10}"></label>` :
            `<label>${bilingual("Word", "لغت")}<input name="term" maxlength="160" required dir="auto"></label>
             <label>${bilingual("Meaning", "معنی")}<input name="meaning" maxlength="300" required dir="auto"></label>
             <label>${bilingual("Example", "مثال")}<input name="example" maxlength="500" dir="auto"></label>`}
          <p class="form-error" role="alert"></p><button class="platform-button platform-action">${t("Save")}</button></form>`);
      const form = dialog.querySelector("[data-language-quick]");
      form.onsubmit = async event => {
        event.preventDefault();
        const data = Object.fromEntries(new FormData(form));
        const button = form.querySelector("button");
        button.disabled = true;
        try {
          if (goal) await commit("languageGoal", { dailyWords: Number(data.dailyWords) }, previousGoal?.id, false, previousGoal?.version);
          else {
            const word = { term: data.term.trim(), meaning: data.meaning.trim(), example: data.example.trim() };
            const old = vocabulary.data;
            await commit("languageVocabulary", { ...old, title: old.title || bilingual("Daily words", "لغت‌های امروز"),
              topic: old.topic || bilingual("Daily practice", "تمرین روزانه"), words: [...old.words, word] },
              vocabulary.id || undefined, false, vocabulary.version);
          }
          dialog.close();
        } catch (error) { form.querySelector(".form-error").textContent = error.message; }
        finally { button.disabled = false; }
      };
      return;
    }
    if (["income", "expense", "transfer"].includes(name)) { openEditor("transaction", null, name); return; }
    openEditor(name);
  }
});
$("#view").addEventListener("click", event => platform.handle(event));
$("#view").addEventListener("submit", event => {
  if (!event.target.matches("[data-platform-search]")) return;
  event.preventDefault();
  $("#workspace-search-input").value = new FormData(event.target).get("query");
  openWorkspaceSearch();
});
Object.assign(sections, {
  workspace: ["Workspace", sections.overview[1]],
  moduleHome: ["Home", sections.overview[1]],
  moduleSettings: ["Settings", sections.settings[1]],
  moduleProfile: ["Account", sections.settings[1]],
  routines: ["RoozBeRooz", sections.habits[1]],
  savings: ["Savings goals", sections.goals[1]],
  flashcards: ["Flashcards", sections.languageVocabulary[1]],
  languageProgress: ["Learning progress", sections.learning[1]]
});

function toast(key, type = "success") {
  showFeedback(t(key), { type });
}
function showError(error) {
  toast(message(error?.message || "Something went wrong."), "error");
}
function notify(title, text, actions = []) {
  $("#notice").classList.remove("account-password-dialog");
  $("#notice-content").innerHTML =
    `<div class="dialog-heading"><h2>${t(title)}</h2><button class="icon-button" data-notice-close aria-label="${t("Close")}">${icon("close")}</button></div><div class="notice-text">${text}</div><div class="dialog-actions">${actions.map((a, i) => `<button class="${a.className || "secondary"}" data-notice="${i}">${t(a.label)}</button>`).join("")}<button class="secondary" data-notice-close>${t("Close")}</button></div>`;
  if (!$("#notice").open) $("#notice").showModal();
  $("#notice-content")
    .querySelectorAll("[data-notice]")
    .forEach(
      (button) =>
        (button.onclick = async () => {
          $("#notice").close();
          try {
            await actions[Number(button.dataset.notice)].run();
          } catch (error) {
            showError(error);
          }
        }),
    );
  $("#notice-content")
    .querySelectorAll("[data-notice-close]")
    .forEach((button) => (button.onclick = () => $("#notice").close()));
}
async function persist() {
  await saveSpace(space, state);
  channel?.postMessage({ space });
}
function updateStatus(key) {
  let status = key;
  if (!status)
    status =
      space === "demo"
        ? "Demo"
        : !navigator.onLine
          ? "Offline"
          : space.startsWith("google:")
            ? !session.authenticated
              ? "Sign in to sync"
              : state.pending.length
                ? "Pending changes"
                : "Synced"
            : "Local";
  $("#sync-status").textContent = t(status);
  $("#sync-status").dataset.state =
    status === "Synced" ? "synced" : status === "Offline" ? "offline" : "local";
}
const planner = new PlannerController({
  context,
  refresh: render,
  error: showError,
  edit: openEditor,
  save: (kind, data, id, version) =>
    commit(
      kind,
      kind === "note" ? { ...data, updatedOn: today() } : data,
      id,
      false,
      version,
    ),
  remove: (record) =>
    commit(record.kind, record.data, record.id, true, record.version),
});
new CreateMenuController({
  create: (kind) => {
    const date = page === "calendar" ? planner.state.date : today();
    if (kind === "task")
      planner.dialog(null, { kind: "task", startDate: date });
    else if (kind === "transaction")
      openEditor("transaction", null, null, { date });
    else if (kind === "note") openEditor("note");
    else if(kind==='connected-read')void receiveExtension().catch(showError);
  },
});
function renderChrome() {
  applyPreferences();
  $(".shell-tools").setAttribute("aria-label", t("Quick actions"));
  const launcherKey=`${page}:${getLanguage()}:${page==='workbench'?preferences().workbenchEditing:''}`;
  if($('#global-create').dataset.launcher!==launcherKey){resetPageToolbar();$('#global-create').innerHTML=createLauncher(page);$('#global-create').dataset.launcher=launcherKey;}
  $("#app-menu-button").setAttribute("aria-label", t("Menu"));
  $("#app-menu-button").innerHTML = icon("more");
  $("#app-menu-close").setAttribute("aria-label", t("Close"));
  $("#brand-name").textContent = t("DameDast");
  $("#brand-caption").textContent = "";
  $("#brand-caption").hidden = true;
  $("#workspace-label").textContent = t("Workspace");
  $("#page-label").textContent = t(sections[page][0]);
  $("#navigation").setAttribute("aria-label", t("Menu"));
  const activePage = page === "organizer" ? "notes" : page;
  const navLink = (key, pinnable = false) =>
    `<div class="nav-link-row"><a href="#${key}" class="nav-item ${activePage === key ? "active" : ""}" ${activePage === key ? 'aria-current="page"' : ""}>${icon(key)}<span>${t(sections[key][0])}</span>${key === "transactions" ? `<span class="nav-count">${money(ofKind("transaction").length)}</span>` : ""}</a>${pinnable ? `<button type="button" class="nav-pin ${navPins.includes(key) ? "is-pinned" : ""}" data-action="nav-pin" data-page="${key}" aria-pressed="${navPins.includes(key)}" aria-label="${t(navPins.includes(key) ? "Unpin menu" : "Pin menu")} · ${t(sections[key][0])}">${icon("pin")}</button>` : ""}</div>`;
  $("#navigation").innerHTML =
    (navPins.length ? `<section class="nav-pins" aria-label="${t("Pinned menus")}"><header><strong>${t("Pinned menus")}</strong><small>${localizedNumber(navPins.length)}</small></header>${navPins.map(key => navLink(key)).join("")}</section>` : "") +
    navLink("overview") + navLink("workbench") +
    navigationGroups.map(group => `<details class="nav-group" data-nav-group="${group.id}" ${navGroupsOpen[group.id] ? "open" : ""}><summary class="${group.items.includes(activePage) ? "has-active" : ""}"><span>${t(group.label)}</span>${chevronIcon}</summary><div class="nav-group-items">${group.items.map(key => navLink(key, true)).join("")}</div></details>`).join("") +
    `<div class="nav-footer-links">${navLink("reports")}${navLink("settings")}<div class="nav-link-row"><a class="nav-item" href="/intro">${icon("overview")}<span>${t("About DameDast")}</span></a></div></div>`;
  $("#mobile-navigation").innerHTML = [
    "overview",
    "workbench",
    "organizer",
    "market",
    "settings",
  ]
    .map((key) => {
      const active =
        key === "organizer" ? plannerPages.includes(page) : page === key;
      return `<a href="#${key}" class="${active ? "active" : ""}" ${active ? 'aria-current="page"' : ""}>${icon(key)}<span>${t(key === "settings" ? "More" : sections[key][0])}</span></a>`;
    })
    .join("");
  profileMenu.render(session, space);

  document.querySelectorAll("[data-language]").forEach((button) => {
    if (button.dataset.language === "fa")
      button.textContent = getLanguage() === "en" ? "Fa" : "فارسی";
    const active = button.dataset.language === getLanguage();
    button.classList.toggle("active", active);
    button.setAttribute("aria-pressed", String(active));
  });
  $("#theme-button").innerHTML = icon(
    effectiveTheme() === "dark" ? "sun" : "moon",
  );
  $("#theme-button").setAttribute("aria-label", t("Switch theme"));
  $("#theme-button").title = t("Switch theme");
  $("#google-button").hidden = false;
  $("#google-button").innerHTML =
    `<span class="google-g" aria-hidden="true">G</span><span>${t(session.authenticated ? "Google account" : "Sign in")}</span>`;
  $("#sync-button").innerHTML = icon(
    "refresh",
    refreshInProgress || syncPromise || marketLoading ? "is-spinning" : "",
  );
  $("#sync-button").setAttribute(
    "aria-busy",
    String(refreshInProgress || !!syncPromise || marketLoading),
  );
  $("#sync-button").disabled = refreshInProgress;
  $("#workspace-search-label").textContent = t("Search everywhere");
  $("#workspace-search-input").placeholder = t("Search menu");
  refreshWorkspaceSearch();
  updateNotificationBell();
  $("#sync-button").setAttribute(
    "aria-label",
    t(refreshInProgress ? "Refreshing…" : "Refresh"),
  );
  $("#mode-banner").hidden = space !== "demo";
  $("#mode-banner").innerHTML =
    space === "demo"
      ? `<span class="demo-label">${t("Demo data")}</span><button class="text-button" data-action="leave-demo">${t("Exit demo")} ${icon("arrow", "directional")}</button>`
      : "";
  $("#save-button").innerHTML = `${icon("check")}${t("Save")}`;
  $("#cancel-button").textContent = t("Cancel");
  $(".close-dialog").innerHTML = icon("close");
  $(".close-dialog").setAttribute("aria-label", t("Close"));
}
function render() {
  if (!state || accountReloading) return;
  void syncNotificationPreferences();
  notePage.capture();
  language.capture();
  deskTools.capture();
  let rawPage = location.hash.slice(1);
  const application = platform.route(isNoteRoute(rawPage) ? "notes" : rawPage);
  if (!application) { platform.renderUnavailable($("#view")); return; }
  const isFinance = application.definition.key === "dastpor";
  const hasOverview = ["dastpor", "sarosamoon"].includes(application.definition.key);
  if (rawPage === "suggestions") {
    rawPage = "home";
    history.replaceState(null, "", location.pathname + location.search + "#home");
  }
  const isModule = hasModuleNavigation(application.definition.key);
  if (isModule && !hasOverview && (!rawPage || rawPage === "home")) {
    rawPage = moduleConfig(application.definition.key).home;
    history.replaceState(null, "", location.pathname + location.search + "#" + rawPage);
  }
  const settingsRoute = isModule && /^settings(?:\/([^/]+))?$/.exec(rawPage);
  const moduleSettingsSection = resolveModuleSettingsSection(application.definition.key, settingsRoute?.[1]);
  const route=resolveLearningRoute(settingsRoute || isModule && rawPage === "financeSettings" ? "moduleSettings" : isModule && ["profile", "financeProfile"].includes(rawPage) ? "moduleProfile" : rawPage);
  const requested = ["bookmarks","workbench","settings","developmentExercise","workoutPrograms","workoutTimer","weightPlan"].includes(route) ? "workspace" : route === "monthlyPlan" ? "budgets" : ["developmentExercise","workoutPrograms","workoutTimer","weightPlan"].includes(route) ? "workbench" : route;
  const hash = resolveFinanceRoute(requested);
  if (financeRoute !== requested) {
    if (hash in financeFilters) financeFilters[hash] = requested === "monthlyExpenses" ? "monthlyExpense" : requested === "locked" ? "locked" : requested === "receivables" ? "receivable" : "all";
    financeRoute = requested;
  }
  if (desk.isInteracting && ["workbench", "settings"].includes(hash)) return;
  if (desk.gesture) desk.releasePointer();
  page = application.enabled && ((hasOverview && ["", "home", "overview"].includes(rawPage)) ||
    (application.definition.key !== "damedast" && rawPage === "home")) ? "moduleHome"
    : application && (!application.enabled || !rawPage) ? "workspace"
    : isNoteRoute(hash) ? "notes" : Object.hasOwn(sections, hash) && hash !== "moduleHome" ? hash : application ? "workspace" : "overview";
  if (application?.definition.key === "dastpor" && page === "goals") page = "savings";
  trackPageView(page, session.csrf);
  document.body.classList.toggle("workbench-fullscreen", page === "workbench");
  renderChrome();
  platform.renderHeader(page, sections);
  noteLayout.disconnect();
  const notesOpen = page === "notes";
  if (!notesOpen) notePage.deactivate();
  document.body.classList.toggle("notes-workspace", notesOpen);
  const c = context();
  c.product = application.definition.key;
  if (workspaceSettings.open) {
    if (page !== "workspace") {
      workspaceSettings.close();
      workspaceSettings.replaceChildren();
    } else {
      const focused = document.activeElement;
      const scroll = workspaceSettings.querySelector(".settings-layout")?.scrollTop || 0;
      const navScroll = workspaceSettings.querySelector(".settings-submenu")?.scrollTop || 0;
      renderWorkspaceSettings();
      const replacement = focused?.id ? document.getElementById(focused.id) : null;
      (replacement || workspaceSettings.querySelector('[data-settings-section][aria-current="page"]'))?.focus({ preventScroll: true });
      workspaceSettings.querySelector(".settings-layout").scrollTop = scroll;
      workspaceSettings.querySelector(".settings-submenu").scrollTop = navScroll;
    }
  }
  if (page !== "settings") c.records = platform.scopedRecords(c.records);
  if (isFinance && page === "moduleHome") platform.dastpor.render($("#view"), c, application.definition.pages);
  else if (application.definition.key === "sarosamoon" && page === "moduleHome") platform.sarosamoon.render($("#view"), { ...c, routineWidgets: key => platform.routines.widget(key) }, application.definition.pages);
  else if (isModule && page === "moduleSettings") $("#view").innerHTML = moduleSettingsPage({ ...c, moduleSettingsSection }, icon);
  else if (isModule && page === "moduleProfile") {
    $("#view").innerHTML = moduleProfilePage(c);
  }
  else if (page === "moduleHome") platform.renderModuleHome($("#view"), sections);
  else if (application && page === "workspace") platform.renderWorkspace($("#view"), c);
  else if (application?.definition.key === "sarosamoon" && page === "goals") $("#view").innerHTML = goalsPage(c.records);
  else if (application && page === "routines") platform.routines.page($("#view"));
  else if (application && ["flashcards", "languageProgress"].includes(page)) platform.renderLearning($("#view"), c, page);
  else if (notesOpen && document.querySelector(".keep-app")?.dataset.scope === space) notePage.update();
  else $("#view").innerHTML = notesOpen ? notePage.render(c) : languagePages.includes(page) ? language.render(c)
    : renderPage(page === "savings" ? { ...c, page: "goals" } : c);
  if (isModule && ["moduleSettings", "moduleProfile"].includes(page)) bindAccountAvatars($("#view"));
  if (languagePages.includes(page)) language.filterLessons();
  if (notesOpen) notePage.attach();
  document.querySelectorAll('.notes-grid:not(.notes-list) > .note-card').forEach(card => noteLayout.observe(card));
  exerciseClock.attach(space);
  desk.attach();
  deskTools.attach();
  planner.attach();
  formatNumericFields($("#view"));
  updateStatus();
  synchronizePageToolbar(page,t(sections[page][0]));
  if (
    marketIsVisible() &&
    !marketLoading &&
    Date.now() - lastMarketRead > 60000
  )
    void loadMarket();
}
function openEditor(kind, id = null, type = null, preset = null) {
  if(kind === "allocationPlan") { openEditor("budget"); return; }
  if (kind === "note") { notePage.open(id, preset); return; }
  if (kind === "transaction" && id) {
    const linked = records().find(r => r.id === id)?.data.installmentId;
    if (linked) { openEditor("installment", linked); return; }
    const asset = records().find(r => r.id === id)?.data.assetPositionId;
    if (asset) { openEditor("assetPosition", asset); return; }
    const record = records().find(r => r.id === id);
    if (record?.data.lockedAssetId) { openEditor("locked", record.data.lockedAssetId); return; }
  }
  if (kind === developmentKind) {
    developmentEditorSpace = space;
    preset ||= { date: developmentDate, area: developmentArea(page), title: "", notes: "", minutes: 0, done: false, resourceId: null };
  }
  financeDrafts.clear();
  fixedDateTouched = false;
  editorPreset = preset;
  if (kind === "transaction" && !ofKind("account").length) {
    toast("Create an account first.", "info");
    openEditor("account");
    return;
  }
  editing = id ? records().find((r) => r.id === id) : null;
  editorKind = kind;
  $("#editor").dataset.editorKind = kind;
  if (kind === "transaction")
    movementType = type || editing?.data.type || "expense";
  $("#dialog-title").textContent = editing
    ? `${t("Edit")} · ${t({ account: "Account", transaction: "Transaction", budget: "Budget", goal: "Goal", installment: "Installment", receivable: "Loan", locked: "Locked asset", reminder: "Reminder", assetPosition: "Asset", note: "Note", project: "Project", habit: "Routines", developmentEntry: "New activity", workoutProgram: "Workout programs", weightEntry: "Record weight", weightGoal: "Weight goal", bookmark: "Saved links", category: "Category", allocationPlan: "Monthly plan", monthlyExpense: "Monthly expense", investmentStep: "Investment step" }[kind])}`
    : addLabel(kind);
  $("#form-error").textContent = "";
  $("#dialog-fields").innerHTML = kind === developmentKind ? developmentFields(editing?.data || preset, records()) : editorFields(
    kind,
    editing?.data || preset,
    ofKind("account").map((a) => [
      a.id,
      space === "demo" ? t(a.data.name) : a.data.name,
    ]),
    movementType,
    !!editing,
    selectedMonth,
    categoryOptions(),
  );
  if (kind === developmentKind) {
    const root = $("#dialog-fields");
    root.dataset.wordsDirty = "false";
    toggleDevelopmentFields(root);
  }
  $("#dialog-fields").insertAdjacentHTML("afterbegin", financeTypeField(kind, !!editing, editing?.data.sourceKey || preset?.sourceKey));
  formatNumericFields($("#editor"));
  toggleLockedValue();
  updateAssetPreview();
  updatePlanTotal();
  applyMovementType();
  if (!$("#editor").open) $("#editor").showModal();
}
function toggleLockedRelease() {
  const toggle=document.querySelector('[data-locked-release-toggle]'),fields=document.querySelector('[data-locked-release-fields]');
  if(!toggle||!fields)return;
  fields.hidden=!toggle.checked;fields.disabled=!toggle.checked;
  toggleLockedValue();
}
function toggleLockedValue() {
  const toggle=document.querySelector('[data-locked-value-toggle]'),fields=document.querySelector('[data-locked-value-fields]'),fixed=document.querySelector('[data-locked-fixed-value]');
  if(!toggle||!fields||!fixed)return;
  fields.hidden=!toggle.checked;fields.disabled=!toggle.checked;
  const release=document.querySelector('[data-locked-release-toggle]')?.checked;
  const wasHidden=fixed.hidden;
  fixed.hidden=toggle.checked&&!release;
  const input=fixed.querySelector('[name=amount]');
  input.disabled=fixed.hidden;
  if(release&&toggle.checked&&wasHidden){
    try{
      const values=Object.fromEntries(new FormData($('#editor-form'))),valuation=collectAssetPositionForm(values,editing?.data.valuation || editorPreset?.valuation);
      const [entry]=assetEntries([{id:'release-preview',kind:'assetPosition',data:valuation}],[],marketData);
      if(entry?.valueCents!=null)input.value=String((entry.valueCents+50n)/100n);
    }catch{input.value=String(editing?.data.amount||'');}
  }
  updateAssetPreview();
}
function applyMovementType() {
  const destination = $("#editor [data-transfer-fields]");
  const category = $("#editor [data-category-fields]");
  if (destination) {
    destination.disabled = destination.hidden = movementType !== "transfer";
    category.disabled = category.hidden = movementType === "transfer";
  }
  document
    .querySelectorAll("[data-movement-type]")
    .forEach((button) =>
      button.classList.toggle(
        "selected",
        button.dataset.movementType === movementType,
      ),
    );
}
function validateData(kind, data, id) {
  validateDevelopment(kind, data, today(), records(),id);
  validateExercise(kind, data, records(), id);
  validateLanguage(kind, data, records(), id);
  validateProductivity(kind, data, records(), id);
  if (kind === "calendarEvent") validateCalendarEntry(data);
  if (kind === "installment" && data.payment) {
    if (!data.paid || !validIso(data.payment.date) || !ofKind("account").some(r => r.id === data.payment.accountId) || !categoryOptions().some(([value]) => value === data.payment.category)) throw Error("Choose an account and payment date.");
  }
  if (kind === "workbench") {
    validateWorkbench(data);
    if (ofKind("workbench").some((r) => r.id !== id))
      throw Error("Only one workbench is allowed.");
  }
  if (kind === "portfolioDay") validatePortfolioDay(data);
  if (kind === "assetPosition") validatePosition(data);
  if (kind === "note" && data.drawing) {
    validateDrawing(data.drawing);
    if (new TextEncoder().encode(JSON.stringify(data)).length > 750000)
      throw Error("Drawing note is too large.");
  }
  if (
    ["transaction", "budget", "monthlyExpense"].includes(kind) &&
    !categoryOptions().some(([value]) => value === data.category)
  )
    throw Error("Invalid category.");
  if (
    kind === "category" &&
    (!data.name.trim() ||
      data.name.length > 50 ||
      !categoryColors.includes(data.color))
  )
    throw Error("Enter a valid title or name.");
  if (
    kind === "category" &&
    categoryList(records(), categories).some(
      (c) =>
        c.recordId !== id &&
        c.name.toLowerCase() === data.name.trim().toLowerCase(),
    )
  )
    throw Error("This category name already exists.");
  if (kind === "reminder") validateReminder(data);
  if(kind === "note" && !data.drawing && !data.whiteboardId) validateNote(data);
  if(kind === "noteLabel") checkLabelName(data.name,records(),id);
  if (kind === "allocationPlan") {
    validatePlan(data);
    if (
      ofKind("allocationPlan").some(
        (p) => p.id !== id && p.data.month === data.month,
      )
    )
      throw Error("This month already has a plan.");
    if (
      data.rows.some(
        (r) => !categoryOptions().some(([value]) => value === r.category),
      )
    )
      throw Error("Invalid category.");
  }
  if (
    kind === "monthlyExpense" &&
    (!data.title.trim() ||
      !Number.isSafeInteger(data.amount) ||
      data.amount <= 0 ||
      data.amount > 1e12 ||
      !Number.isInteger(data.day) ||
      data.day < 1 ||
      data.day > 31 ||
      !validMonth(data.startMonth) ||
      (data.endMonth &&
        (!validMonth(data.endMonth) || data.endMonth < data.startMonth)))
  )
    throw Error("Invalid recurring expense schedule.");
  if (
    kind === "investmentStep" &&
    (!data.title.trim() ||
      !Number.isSafeInteger(data.amount) ||
      data.amount <= 0 ||
      data.amount > 1e12 ||
      !data.date)
  )
    throw Error("Enter an investment title, amount and date.");
  if (
    kind === "investmentStep" &&
    ((data.actualValue !== null &&
      (!Number.isSafeInteger(data.actualValue) ||
        data.actualValue < 0 ||
        data.actualValue > 1e12)) ||
      (data.actualValue !== null) !== !!data.valueDate ||
      (data.valueDate && data.valueDate < data.date))
  )
    throw Error("Choose a valuation date on or after the investment.");
  if (
    kind === "transaction" &&
    data.recurringExpenseId &&
    ofKind("transaction").some(
      (r) =>
        r.id !== id &&
        r.data.recurringExpenseId === data.recurringExpenseId &&
        r.data.recurringMonth === data.recurringMonth,
    )
  )
    throw Error("This monthly expense is already recorded.");

  const positive = (value) =>
    Number.isSafeInteger(value) && value > 0 && value <= 1e12;
  if (kind === "account") data.cardNumber = parseCardNumber(data.cardNumber);
  if (
    kind === "account" &&
    (!data.name.trim() ||
      !Number.isSafeInteger(data.openingBalance) ||
      Math.abs(data.openingBalance) > 1e12)
  )
    throw Error("Enter a name and valid balance.");
  if (kind === "transaction") {
    if (!positive(data.amount)) throw Error("Enter a valid amount.");
    if (!["income", "expense", "transfer"].includes(data.type)) throw Error("Invalid transaction type.");
    if (data.type === "transfer" && (!data.destinationId || data.destinationId === data.accountId)) throw Error(bilingual("Choose two different accounts for a transfer.", "برای انتقال، دو حساب متفاوت انتخاب کنید."));
    if (!data.date) throw Error("Choose a date.");
  }
  if (kind === "budget") {
    if (!positive(data.limit)) throw Error("Enter a valid amount.");
    if (
      ofKind("budget").some(
        (b) =>
          b.id !== id &&
          b.data.category === data.category &&
          (b.data.fixed || ofKind("budget").find(r=>r.id===id)?.data.category !== data.category),
      )
    )
      throw Error("This budget already exists.");
  }
  if (
    kind === "goal" &&
    (!data.name.trim() ||
      !positive(data.target) ||
      !Number.isSafeInteger(data.saved) ||
      data.saved < 0 ||
      data.saved > 1e12)
  )
    throw Error("Enter a goal, target and savings.");
  if (
    kind === "installment" &&
    (!data.title.trim() ||
      !positive(data.amount) ||
      !data.dueDate ||
      !Number.isInteger(data.reminderDays) ||
      data.reminderDays < 0 ||
      data.reminderDays > 30)
  )
    throw Error("Enter an installment title and valid reminder days.");
  if (
    kind === "receivable" &&
    (!data.person.trim() ||
      !positive(data.amount) ||
      !Number.isSafeInteger(data.returned) ||
      data.returned < 0 ||
      data.returned > data.amount ||
      !data.lentOn)
  )
    throw Error("Returned amount cannot exceed the loan.");
  if (kind === "locked") {
    if (!data.name.trim() || !positive(data.amount)) throw Error("Enter a valid amount.");
    if(data.valuation)validatePosition(data.valuation);
    validateLockedRelease(records(),data,id);
  }
}
async function commit(
  kind,
  data,
  id = crypto.randomUUID(),
  remove = false,
  expectedVersion = null,
  expectedSpace = space,
) {
  await withLock(async () => {
    if(space !== expectedSpace) throw Error("Account changed. Reopen the note.");
    const loaded = await loadSpace(expectedSpace);
    if(space !== expectedSpace) throw Error("Account changed. Reopen the note.");
    state = loaded;
    const current = materialize(state).find((r) => r.id === id);
    if (expectedVersion !== null && (current?.version || 0) !== expectedVersion)
      throw Error("This record changed. Reopen the form.");
    if (current?.deleted) throw Error("This record changed. Reopen the form.");
    if (current?.kind === "assetPosition" && current.data.purchase && (remove || kind !== "assetPosition"))
      throw Error("Remove the investment account before deleting or changing this asset.");
    checkLockedReleaseChange(materialize(state),{kind,id,delete:remove,data});
    if (kind === "transaction" && (current?.data.installmentId || data?.installmentId || current?.data.assetPositionId || data?.assetPositionId)) throw Error("Edit or reverse this payment from its installment.");
    if (remove && kind === "budget" && categoryHasTransactions(materialize(state),current?.data.category)) throw Error("This budget has transactions.");
    if (remove && kind === "installment" && current?.data.payment) throw Error("Reverse this payment before deleting the installment.");
    if (!remove && kind !== "project" && data?.projectId) data = {...data, projectId: null};
    if (!remove) { data = preserveAssetTypes(current, kind, data); validateData(kind, data, id); }
    state.pending.push({
      operationId: crypto.randomUUID(),
      id,
      kind,
      expectedVersion: current?.version || 0,
      delete: remove,
      data: remove ? null : data,
    });
    await persist();
  });
  if(space !== expectedSpace) return;
  render();
  if (space.startsWith("google:")) void sync();
}
async function saveLearningWeek(date, titles, ids, expectedSpace) {
  await withLock(async () => {
    if (space !== expectedSpace) throw Error("Account changed. Reopen the note.");
    const next = await loadSpace(expectedSpace);
    if (space !== expectedSpace) throw Error("Account changed. Reopen the note.");
    const changes = learningWeekChanges(date, titles, ids, materialize(next));
    next.pending.push(...changes);
    await saveSpace(expectedSpace, next);
    if (space !== expectedSpace) return;
    state = next;
    channel?.postMessage({space: expectedSpace});
  });
  if (space !== expectedSpace) return;
  developmentDate = learningWeekDays(date)[0]; learningCategory = "all";
  render();
  if (space.startsWith("google:")) void sync();
}
async function createSchedule(data, count) {
  if (!Number.isInteger(count) || count < 1 || count > 100)
    throw Error("Choose 1 to 100 installments.");
  validateData("installment", data);
  const changes = Array.from({ length: count }, (_, i) => {
    const dueDate = addMonths(data.dueDate, i);
    if (Number(dueDate.slice(0, 4)) > 2100)
      throw Error("Date must be before 2101.");
    return {
      operationId: crypto.randomUUID(),
      id: crypto.randomUUID(),
      kind: "installment",
      expectedVersion: 0,
      delete: false,
      data: { ...data, title: `${data.title} ${i + 1}/${count}`, dueDate },
    };
  });
  await withLock(async () => {
    state = await loadSpace(space);
    state.pending.push(...changes);
    await persist();
  });
  render();
  if (space.startsWith("google:")) void sync();
}
async function submitWeightLog(form) {
  const scope = decodeURIComponent(form.dataset.space);
  if (scope !== space) return;
  const data = { date: form.elements.weightDate.value, kg: Number(numInput(form.elements.kg.value)) };
  const error = form.querySelector(".form-error");
  error.textContent = "";
  const controls = [...form.querySelectorAll("input,button")];
  controls.forEach(control => control.disabled = true);
  try {
    await commit("weightEntry", data, crypto.randomUUID(), false, 0, scope);
    toast("Saved.");
  } catch (failure) {
    showError(failure);
  } finally { controls.forEach(control => control.disabled = false); }
}
function budgetCategoryList() {
  return ofKind('category').map(c=>{
    const used=categoryHasTransactions(records(),'custom:'+c.id);
    return `<div class="budget-category-item"><span dir="auto">${esc(c.data.name)}</span><button type="button" class="icon-button" data-action="budget-category-remove" data-id="${c.id}" ${used?`disabled title="${t('This category has transactions.')}"`:''} aria-label="${esc(t('Delete')+' · '+c.data.name)}">${icon('trash')}</button></div>`;
  }).join('');
}
function refreshBudgetCategoryOptions() {
  const select=$("#editor [name=category]");
  if(select?.tagName==='SELECT'){
    const selected=select.value;
    select.replaceChildren(...categoryOptions().map(([value,label])=>new Option(label,value,false,value===selected)));
    select.dispatchEvent(new Event('change',{bubbles:true}));
  }
  const list=document.querySelector('[data-budget-category-list]');
  if(list)list.innerHTML=budgetCategoryList();
}
function openLearningSection() {
  if(editorKind!==developmentKind||!$("#editor").open)return;
  const expectedSpace=space;
  let dialog=document.querySelector('#learning-section-dialog');
  if(!dialog){dialog=document.createElement('dialog');dialog.id='learning-section-dialog';document.body.append(dialog);}
  dialog.innerHTML=`<form><div class="dialog-heading"><h2>${t('Add section')}</h2><button type="button" class="icon-button" data-section-close aria-label="${t('Close')}">${icon('close')}</button></div><label class="field">${t('Section name')}<input name="name" required maxlength="50" dir="auto"></label><p class="form-error" role="alert"></p><button type="submit" class="primary">${t('Save')}</button></form>`;
  dialog.querySelector('[data-section-close]').onclick=()=>dialog.close();
  dialog.querySelector('form').onsubmit=async event=>{
    event.preventDefault();const form=event.currentTarget,button=form.querySelector('[type=submit]');button.disabled=true;
    try{
      const id=crypto.randomUUID();await commit('learningSection',{name:form.elements.name.value.trim()},id,false,null,expectedSpace);
      if(space===expectedSpace&&editorKind===developmentKind&&$("#editor").open){
        const select=$("#editor [name=area]");select.append(new Option(form.elements.name.value.trim(),'custom:'+id,true,true));select.dispatchEvent(new Event('change',{bubbles:true}));
      }
      dialog.close();
    }catch(error){form.querySelector('.form-error').textContent=t(error.message);}
    finally{button.disabled=false;}
  };dialog.showModal();
}
function openBudgetCategory() {
  if(editorKind!=="budget" || !$("#editor").open)return;
  const expectedSpace=space;
  let dialog=document.querySelector('#budget-category-dialog');
  if(!dialog){dialog=document.createElement('dialog');dialog.id='budget-category-dialog';document.body.append(dialog);}
  dialog.innerHTML=`<form><div class="dialog-heading"><h2>${t('Add category')}</h2><button type="button" class="icon-button" data-category-close aria-label="${t('Close')}">${icon('close')}</button></div><label class="field">${t('Category name')}<input name="name" required maxlength="50" dir="auto" autocomplete="off"></label><p class="form-error" role="alert"></p><button class="primary" type="submit">${t('Save')}</button></form><div class="budget-category-list" data-budget-category-list>${budgetCategoryList()}</div>`;
  dialog.querySelector('[data-category-close]').onclick=()=>dialog.close();
  dialog.querySelector('form').onsubmit=async event=>{
    event.preventDefault();
    const form=event.currentTarget,button=form.querySelector('[type=submit]');
    const name=form.elements.name.value.trim(),id=crypto.randomUUID();
    button.disabled=true;
    try {
      await commit('category',{name,color:categoryColors[[...name].reduce((sum,ch)=>sum+ch.codePointAt(0),0)%5]},id,false,null,expectedSpace);
      if($("#editor").open && editorKind==='budget' && space===expectedSpace){
        const select=$("#editor [name=category]");
        if(select?.tagName==='SELECT'){
          select.replaceChildren(...categoryOptions().map(([value,label])=>new Option(label,value,false,value==='custom:'+id)));
          select.dispatchEvent(new Event('change',{bubbles:true}));
        }
      }
      dialog.close();
    } catch(error){form.querySelector('.form-error').textContent=t(error.message);}
    finally{button.disabled=false;}
  };
  dialog.showModal();
}

async function submitEditor(event) {
  event.preventDefault();
  const button = $("#save-button");
  button.disabled = true;
  try {
    let data = Object.fromEntries(new FormData(event.target));
    if(editorKind==='account')data={...editing?.data,...data,color:editing?.data.color || 'blue'};
    for (const name of [
      "amount",
      "openingBalance",
      "limit",
      "target",
      "saved",
      "returned",
      "reminderDays",
      "count",
      "total",
      "day",
      "weeklyTarget",
      "minutes",
      "income", "expense", "userCount",
      "kg",
    ])
      if (name in data) data[name] = Number(numInput(data[name]));
    if (editorKind === developmentKind) {
      if (space !== developmentEditorSpace) throw Error("Account changed. Reopen the note.");
      data.done = ["essay", "vocabulary"].includes(data.area) ? false : !!editing?.data.done;
      data.resourceId = data.resourceId || null;
      const form = event.target, fileInput = form.elements.developmentFile, resourceInput = form.elements.resourceId;
      const file = fileInput.files[0], words = data.developmentWords;
      const entryScope = developmentEditorSpace, entryRecord = editing;
      delete data.developmentFile; delete data.developmentWords;
      validateDevelopment(editorKind, data, today(),records(),editing?.id);
      await prepareDevelopmentResources(data, { file, words, records: records(),
        save: (kind, payload, id, remove, version) => commit(kind, payload, id, remove, version, entryScope),
        attached: id => { resourceInput.value = id; fileInput.value = ""; } });
      if (space !== entryScope || editing !== entryRecord || editorKind !== developmentKind || !$("#editor").open) return;
    }
    if (editorKind === "habit") {
      data.days = new FormData(event.target).getAll("habitDays").map(Number);
      if (!data.days.length) throw Error("Choose at least one weekday.");
      data.weeklyTarget = data.days.length;
      delete data.habitDays;
    }
    if (["project", "habit"].includes(editorKind)) data.name = data.name.trim();
    if (editorKind === "bookmark") { data.tags = [...new Set((data.tagsText || "").split(/[,،]/).map(x => x.trim()).filter(Boolean))]; delete data.tagsText; }
    if (editorKind === "transaction") {
      data.type = movementType;
      data.destinationId = movementType === "transfer" ? data.destinationId || null : null;
      if (movementType === "transfer") data.category = "Other";
      const source = editing?.data || editorPreset;
      if (source?.recurringExpenseId) {
        data.recurringExpenseId = source.recurringExpenseId;
        data.recurringMonth = monthOf(data.date);
      }
    }
    if (typeof data.title === "string") data.title = data.title.trim();
    if (editorKind === "category") {
      data.name = data.name.trim();
      data.color = editing?.data.color || categoryColors[[...data.name].reduce((sum,ch)=>sum+ch.codePointAt(0),0)%5];
    }
    if (editorKind === "assetPosition") {
      const accountId = data.investmentAccountId;
      data=collectAssetPositionForm(data,editing?.data || editorPreset);
      delete data.investmentAccountId;
      const previous = editing?.data.purchase;
      data.purchase = null;
      if (accountId) {
        const amount = data.lots.reduce((sum, lot) => sum + Number(lot.costToman || 0), 0);
        if (!ofKind("account").some(account => account.id === accountId) || !data.lots.length ||
            data.lots.some(lot => lot.costToman == null) || !Number.isSafeInteger(amount) || amount <= 0)
          throw Error("Choose an investment account and enter the whole-toman purchase cost.");
        data.purchase = {accountId, amount, transactionId: previous?.transactionId || crypto.randomUUID(),
          date: previous?.date || data.lots.at(-1).boughtOn};
      }
    }
    if (editorKind === "reminder") {
      data.title = data.title.trim();
      data.body = data.body || "";
      data.times = parseTimes(data.timesText);
      delete data.timesText;
      data.interval = Number(numInput(data.interval));
      data.maxOccurrences =
        data.maxOccurrences === ""
          ? null
          : Number(numInput(data.maxOccurrences));
      data.endDate = data.endDate || null;
      data.pinned = !!data.pinned;
      data.completed = !!data.completed;
    }
    if (editorKind === "allocationPlan") {
      data.rows = collectPlanRows();
    }
    if (editorKind === "budget") { data.calendar = "persian"; data.fixed = true; data.month = null; data.updatedAt = new Date().toISOString(); }
    if (editorKind === "monthlyExpense") {
      data = normalizeFixedExpense(data, editing?.data, fixedDateTouched);
    }
    if (editorKind === "investmentStep") {
      data.actualValue =
        data.actualValue === "" ? null : Number(numInput(data.actualValue));
      data.valueDate = data.valueDate || null;
    }
    if (editorKind === "goal") {
      data.deadline = data.deadline || null;
      data.pinned = !!editing?.data.pinned;
    }
    if (editorKind === "receivable") data.dueDate = data.dueDate || null;
    if (editorKind === "locked") {
      if(data.variableValue){
        const previous=editing?.data.valuation || editorPreset?.valuation;
        data.valuation=collectAssetPositionForm({name:data.name,allocationCategory:data.allocationCategory,marketSymbol:data.marketSymbol,currentValue:data.currentValue,valuationsText:data.valuationsText,importedQuantity:data.importedQuantity,importedLocked:data.importedLocked},previous);
        if(editing?.data.released)data.amount=editing.data.amount;
        else if(!data.releaseNow){
          const [entry]=assetEntries([{id:editing?.id||'locked-preview',kind:'assetPosition',data:data.valuation}],[],marketData);
          data.amount=entry?.valueCents!=null?Number((entry.valueCents+50n)/100n):editing?.data.amount || editorPreset?.amount;
          if(!(data.amount>0))throw Error('Enter a current value or wait for market prices.');
        }
      } else data.valuation=null;
      for(const key of Object.keys(data))if(['variableValue','allocationCategory','marketSymbol','currentValue','valuationsText','importedQuantity','importedLocked'].includes(key)||key.startsWith('lot-date-'))delete data[key];
      data.releaseDate = data.releaseDate || null;
      data.released = editing?.data.released || false;
      data.release = editing?.data.release || null;
      if(data.releaseNow){
        if(!editing)throw Error('Save the locked asset before releasing it.');
        data.released=true;
        data.release={transactionId:editing.data.release?.transactionId || crypto.randomUUID(),accountId:data.releaseAccountId,date:today()};
      }
      delete data.releaseNow;delete data.releaseAccountId;
    }
    if (editorKind === "installment") {
      data.paid = editing?.data.paid || false;
      data.payment = editing?.data.payment || null;
      const count = data.count ?? 1;
      delete data.count;
      if (!editing && count > 1) {
        await createSchedule(data, count);
        $("#editor").close();
        toast("Saved.");
        return;
      }
    }
    if (assetKinds.includes(editorKind) && editorPreset?.assetTypeData) data.assetTypeData = editorPreset.assetTypeData;
    await commit(
      editorKind,
      data,
      editing?.id || (editorKind === "bookmark" ? editorPreset?.clipId : undefined),
      false,
      editing?.version ?? null,
      editorKind === developmentKind ? developmentEditorSpace : space,
    );
    if (editorKind === "bookmark" && editorPreset?.clipId) void acknowledgeClip(editorPreset.clipId);
    if (
      editorKind === "allocationPlan" &&
      data.calendar !== "gregory"
    )
      selectedMonth = data.month;
    $("#editor").close();
    render();
    toast("Saved.");
  } catch (error) {
    showError(error);
  } finally {
    button.disabled = false;
  }
}
async function sync() {
  if (syncPromise) return syncPromise;
  if (!space.startsWith("google:") || !navigator.onLine) return;
  syncPromise = withLock(async () => {
    state = await loadSpace(space);
    updateStatus("Syncing");
    try {
      const response = await network("/api/session", { cache: "no-store" });
      if (!response.ok) throw Error("Server unavailable.");
      const current = await response.json();
      if (!current.authenticated || `google:${current.userId}` !== space) {
        reloadAccount();
        return;
      }
      session = current;
      while (state.pending.some(change => platform.isRecordEnabled(change.kind))) {
        const changes = financeSyncBatch(state.pending.filter(change => platform.isRecordEnabled(change.kind))),
          result = await network("/api/sync", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              "X-CSRF-TOKEN": session.csrf,
            },
            body: JSON.stringify({ changes }),
          });
        if (result.status === 409) {
          const conflict = await result.json();
          await showConflict(conflict.recordId);
          return;
        }
        if (!result.ok) {
          const error = await result
            .json()
            .catch(() => ({ error: "Server unavailable." }));
          throw Error(error.error);
        }
        state.snapshot = await result.json();
        const sent = new Set(changes.map((change) => change.operationId));
        state.pending = state.pending.filter(
          (change) => !sent.has(change.operationId),
        );
        await persist();
      }
      const latest = await network("/api/finance", { cache: "no-store" });
      if (!latest.ok) throw Error("Server unavailable.");
      state.snapshot = await latest.json();
      try {
        const response = await network("/api/organizer", { cache: "no-store" });
        if (response.ok) {
          const overview = await response.json();
          if (
            overview.revision === state.snapshot.revision &&
            Number.isFinite(Date.parse(overview.now))
          )
            serverClockSkew = Date.parse(overview.now) - Date.now();
        }
      } catch {}
      await persist();
      render();
      return true;
    } catch {
      updateStatus("Pending changes");
      if (navigator.onLine) toast("Sync failed. Changes are kept locally.", "error");
      return false;
    }
  }).finally(() => {
    syncPromise = null;
    if (ready) { renderChrome(); platform.renderHeader(page, sections); }
  });
  return syncPromise;
}
async function refreshWorkspace() {
  if (refreshInProgress) return false;
  refreshInProgress = true;
  renderChrome();
  try {
    if (space.startsWith("google:")) {
      if (!navigator.onLine) { toast("Offline. Showing saved data."); return false; }
      if (await sync() === false) return false;
    } else {
      await withLock(async () => { state = await loadSpace(space); });
    }
    if (page === "connected") await connected.sync();
    if (marketIsVisible() && navigator.onLine) await loadMarket();
    render();
    toast(!navigator.onLine ? "Offline. Showing saved data." : marketError && marketIsVisible() ? "Data refreshed. Live prices are unavailable." : "Data and notifications refreshed.");
    return true;
  } catch (error) { showError(error); return false; }
  finally { refreshInProgress = false; renderChrome(); }
}
async function showConflict(id) {
  const response = await network("/api/finance", { cache: "no-store" });
  if (!response.ok) throw Error("Server unavailable.");
  const remote = await response.json(),
    server = remote.records.find((r) => r.id === id),
    local = records().find((r) => r.id === id);
  const describe = (record) =>
    !record || record.deleted
      ? t("Deleted")
      : `${record.data.name || record.data.title || record.data.person || record.data.note || t(record.data.category) || ""}${"amount" in record.data ? " · " + money(record.data.amount) + " " + t("toman") : ""}${"returned" in record.data ? " · " + t("Returned") + " " + money(record.data.returned) : ""}${"saved" in record.data ? " · " + money(record.data.saved) : ""}${"paid" in record.data ? " · " + t(record.data.paid ? "Paid" : "Unpaid") : ""}`;
  const resolve = async (keep) => {
    await withLock(async () => {
      state = await loadSpace(space);
      state.snapshot = remote;
      if (keep) {
        let version = server?.version || 0;
        for (const change of state.pending.filter(
          (change) => change.id === id,
        )) {
          change.expectedVersion = version++;
          change.operationId = crypto.randomUUID();
        }
      } else state.pending = state.pending.filter((change) => change.id !== id);
      await persist();
    });
    render();
    void sync();
  };
  notify(
    "Choose a version",
    `<p>${t("This record changed on another device.")}</p><div class="conflict-versions"><strong>${t("This device")}</strong><p dir="auto">${esc(describe(local))}</p><strong>${t("Server version")}</strong><p dir="auto">${esc(describe(server))}</p></div>`,
    [
      { label: "Keep server", run: () => resolve(false) },
      ...(!server?.deleted
        ? [
            {
              label: "Keep mine",
              className: "primary",
              run: () => resolve(true),
            },
          ]
        : []),
    ],
  );
}
function isValidMarket(data) {
  return (
    data &&
    Array.isArray(data.quotes) &&
    data.quotes.every(
      (q) =>
        marketInstruments.some((i) => i.symbol === q.symbol) &&
        typeof q.price === "number" &&
        Number.isFinite(q.price) &&
        q.price > 0 &&
        (q.changePercent === null || Number.isFinite(q.changePercent)) &&
        !Number.isNaN(Date.parse(q.asOf)),
    )
  );
}
async function loadMarket() {
  if (marketLoading) return;
  marketLoading = true;
  lastMarketRead = Date.now();
  marketError = "";
  renderIfMarketVisible();
  try {
    const response = await network("/api/market", { cache: "no-store" });
    if (!response.ok) throw Error();
    const data = await response.json();
    if (!isValidMarket(data)) throw Error();
    marketData = data;
    if (data.error) marketError = "Market feed unavailable";
    if (data.quotes.length)
      try {
        localStorage.setItem("damdast-market", JSON.stringify(data));
      } catch {}
    if (page === "market" && !marketHistoryLoading) void loadHistory();
    if (page === "assets") void loadAssetHistory();
  } catch {
    marketError = "Market feed unavailable";
    if (marketData) marketData = { ...marketData, stale: true };
  } finally {
    marketLoading = false;
    renderIfMarketVisible();
    if ($("#editor").open && editorKind === "assetPosition")
      updateAssetPreview();
  }
}
function marketIsVisible() {
  return ["overview", "market", "assets", "workbench"].includes(page) ||
    page === "workspace" && platform.current?.definition.key === "damedast" &&
    !!document.querySelector('[data-widget-type="damedast.prices"]');
}
function renderIfMarketVisible() {
  if (!ready || !marketIsVisible()) return;
  if (page === "workspace") platform.refreshMarket($("#view"), context());
  else render();
}
async function loadHistory() {
  const generation = ++historyGeneration,
    symbol = marketSymbol,
    days = marketPeriod;
  marketHistoryLoading = true;
  marketHistory = [];
  if (page === "market") render();
  try {
    const response = await network(
      `/api/market/history?symbol=${symbol}&days=${days}`,
      { cache: "no-store" },
    );
    if (!response.ok) throw Error();
    const points = await response.json();
    if (
      !Array.isArray(points) ||
      !points.every(
        (p) =>
          Number.isFinite(p.price) &&
          p.price > 0 &&
          Number.isFinite(p.timestamp),
      )
    )
      throw Error();
    if (generation === historyGeneration) marketHistory = points;
  } catch {
    if (generation === historyGeneration) marketHistory = [];
  } finally {
    if (generation === historyGeneration) {
      marketHistoryLoading = false;
      if (page === "market") render();
    }
  }
}
async function changeSpace(next) {
  if (!canOpenSpace(next, session, restoredWorkspaces())) throw Error("Sign in to continue.");
  if (syncPromise) await syncPromise;
  const url = new URL(location.href);
  if (next === "demo") url.searchParams.set("demo", "1");
  else url.searchParams.delete("demo");
  history.replaceState(null, "", url.pathname + url.search + url.hash);
  dashboardLayoutDraft = null;
  space = next;
  state = await loadSpace(space);
  render();
  void storeImportedAssets().catch(showError);
  if (space.startsWith("google:")) void sync();
}
let googleLoginPending = false;
async function googleLogin() {
  if (googleLoginPending) return;
  googleLoginPending = true;
  try {
    const response = await network("/api/session", { cache: "no-store" });
    if (!response.ok) throw Error();
    session = await response.json();
    if (session.authenticated) { reloadAccount(); return; }
    if (!session.googleConfigured) {
      notify("Sign-in unavailable.", t("Google sign-in is temporarily unavailable. Please try again later."));
      return;
    }
    localStorage.removeItem(scopedStorageKey("damdast-active-local-workspace"));
    location.href = "/auth/google?returnUrl=" + encodeURIComponent(location.pathname + location.hash);
  } catch {
    notify("Sign-in failed.", t("Cannot reach the local app server. Start the app and try again."));
  } finally { googleLoginPending = false; }
}

function openPasswordForm(setup) {
  const title = setup ? "Add username and password" : "Sign in to account";
  const dialog = $("#notice");
  notify(title, passwordFormMarkup(setup));
  dialog.classList.add("account-password-dialog");
  dialog.querySelector(".dialog-actions")?.remove();
  const form = dialog.querySelector("[data-account-password]");
  dialog.addEventListener("close", () => {
    form.reset();
    dialog.classList.remove("account-password-dialog");
  }, { once: true });
}

async function submitAccountPassword(event) {
  const form = event.target;
  if (!form.matches("form[data-account-password]")) return;
  event.preventDefault();

  const setup = form.dataset.accountPassword === "setup";
  const ownerId = session.userId;
  const dialog = form.closest("dialog");
  const button = form.querySelector('button[type="submit"]');
  const error = form.querySelector("[data-password-error]");
  if (button.disabled) return;
  if(setup && form.elements.password.value!==form.elements.passwordConfirmation.value) {
    error.textContent=t("Passwords do not match.");
    error.hidden=false;
    form.elements.passwordConfirmation.focus();
    return;
  }
  button.disabled = true;
  error.hidden = true;
  try {
    const sessionResponse = await network("/api/session", { cache: "no-store" });
    if (!sessionResponse.ok) throw Error();
    const auth = await sessionResponse.json();
    if (setup && (session.userId !== ownerId || auth.userId !== ownerId || !auth.canSetPassword)) {
      error.textContent = t("Sign in with Google again to set up a username and password.");
    } else {
      const response = await network(`/auth/password/${setup ? "setup" : "login"}`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-CSRF-TOKEN": auth.csrf },
        body: JSON.stringify(Object.fromEntries(new FormData(form))),
      });
      if (response.ok) {
        form.reset();
        dialog?.close();
        if (setup) {
          session.canSetPassword = false;
          render();
          toast("Username and password saved.");
        } else reloadAccount();
        return;
      }
      error.textContent = t(response.status === 429 ? "Too many attempts. Try again in a minute."
        : setup && response.status === 409 ? "This username is unavailable or your account already has a password."
        : !setup && response.status === 401 ? "The username or password is incorrect."
        : "Could not complete the request.");
    }
  } catch {
    error.textContent = t("Could not complete the request.");
  } finally {
    button.disabled = false;
  }
  error.hidden = false;
}


function install() {
  if (installPrompt) {
    installPrompt.prompt();
    installPrompt = null;
    return;
  }
  notify("Install app", t("Install from your browser menu."));
}
function download(content, name, type) {
  const url = URL.createObjectURL(new Blob(["\ufeff", content], { type }));
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = name;
  anchor.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
function exportCsv() {
  const accounts = ofKind("account"),
    name = (id) => accounts.find((a) => a.id === id)?.data.name || "";
  const rows = [
    [
      "Date",
      "Type",
      "Description",
      "Category",
      "Account",
      "To account",
      "Amount (toman)",
    ].map(t),
    ...filterTransactions(records(), transactionFilters, r => {
      const category = categoryInfo(records(), categories, r.data.category);
      return `${r.data.note || ""} ${category.builtin ? t(category.name) : category.name} ${name(r.data.accountId)}`;
    })
      .map((r) => [
        solarNumeric(r.data.date),
        t(
          { income: "Income", expense: "Expense", transfer: "Transfer" }[
            r.data.type
          ],
        ),
        r.data.note,
        t(r.data.category),
        name(r.data.accountId),
        r.data.destinationId ? name(r.data.destinationId) : "",
        r.data.amount,
      ]),
  ];
  const safe = (value) => {
    let text = String(value ?? "");
    if (/^[=+\-@\t\r]/.test(text)) text = "'" + text;
    return '"' + text.replaceAll('"', '""') + '"';
  };
  download(
    rows.map((row) => row.map(safe).join(",")).join("\r\n"),
    `damdast-${selectedMonth}.csv`,
    "text/csv;charset=utf-8",
  );
}
async function pushRegistration(subscription) {
  return network("/api/push/subscribe", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-CSRF-TOKEN": session.csrf,
    },
    body: JSON.stringify({ ...subscription.toJSON(), language: getLanguage(), remindersEnabled: preferences().notificationKinds.includes("reminders"), installmentsEnabled: preferences().notificationKinds.includes("installments") }),
  });
}
let pushPreferenceSync = Promise.resolve();
function updatePushLanguage() {
  pushPreferenceSync = pushPreferenceSync.catch(() => {}).then(syncPushPreferences);
  return pushPreferenceSync;
}
async function syncPushPreferences() {
  if (
    !session.authenticated ||
    !("serviceWorker" in navigator) ||
    !navigator.onLine
  )
    return;
  try {
    const registration = await navigator.serviceWorker.getRegistration(),
      subscription = await registration?.pushManager?.getSubscription();
    if (subscription) await pushRegistration(subscription);
  } catch {}
}
async function enablePush() {
  if (!session.authenticated || !space.startsWith("google:")) {
    notify("Reminders", t("Sign in for background reminders."));
    return;
  }
  if (!("PushManager" in window) || !("serviceWorker" in navigator)) {
    notify("Reminders", t("Push is not supported here."));
    return;
  }
  try {
    if ((await Notification.requestPermission()) !== "granted") {
      toast("Notifications are off.");
      return;
    }
    const response = await network("/api/push/key");
    if (!response.ok) throw Error();
    const { publicKey } = await response.json();
    if (!publicKey) throw Error();
    const normalized = publicKey.replace(/-/g, "+").replace(/_/g, "/"),
      bytes = Uint8Array.from(
        atob(normalized.padEnd(Math.ceil(normalized.length / 4) * 4, "=")),
        (c) => c.charCodeAt(0),
      );
    const registration = await navigator.serviceWorker.ready,
      subscription =
        (await registration.pushManager.getSubscription()) ||
        (await registration.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: bytes,
        }));
    if (!(await pushRegistration(subscription)).ok) throw Error();
    toast("Reminders enabled.");
  } catch {
    toast("Could not enable reminders.", "error");
  }
}
async function removeDevicePush() {
  if (!("serviceWorker" in navigator)) return;
  const registration = await navigator.serviceWorker.getRegistration(),
    subscription = await registration?.pushManager?.getSubscription();
  if (!subscription) return;
  const response = await network("/api/push/unsubscribe", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-CSRF-TOKEN": session.csrf,
    },
    body: JSON.stringify(subscription.toJSON()),
  });
  if (!response.ok) throw Error("Server unavailable.");
  await subscription.unsubscribe();
}
async function migrateGuest() {
  const guest = await loadSpace("guest"),
    source = materialize(guest).filter((r) => !r.deleted);
  if (!source.length) {
    toast("No guest records.");
    return;
  }
  notify(
    "Import local records?",
    `${money(source.length)} · ${t("Existing imports will not be duplicated.")}`,
    [
      {
        label: "Import",
        className: "primary",
        run: async () => {
          await withLock(async () => {
            state = await loadSpace(space);
            const key = `migration:${space}`,
              mapping = JSON.parse(localStorage.getItem(key) || "{}");
            for (const r of source) {
              const matched=r.kind==='learningSection'?materialize(state).find(x=>!x.deleted&&x.kind==='learningSection'&&x.data.name.trim()===r.data.name.trim()):null;
              mapping[r.id] ??= matched?.id || crypto.randomUUID();
            }
            localStorage.setItem(key, JSON.stringify(mapping));
            const existing = new Set(materialize(state).map((r) => r.id));
            for (const r of [
              ...source.filter(
                (r) => r.kind === "learningSection" || r.kind === "account" || r.kind === "category" || r.kind === "project" || r.kind === "habit" || r.kind === "noteLabel" || r.kind === "languageVocabulary" || r.kind === "languageLesson",
              ),
              ...source.filter((r) => r.kind === "monthlyExpense"),
              ...source.filter(
                (r) =>
                  ![
                    "account", "learningSection",
                    "category",
                    "monthlyExpense",
                    "notificationRead",
                    "project",
                    "habit",
                    "noteLabel",
                    "languageVocabulary",
                    "languageLesson",
                  ].includes(r.kind),
              ),
              ...source.filter((r) => r.kind === "notificationRead"),
            ]) {
              if (r.kind === "transaction" && (r.data.installmentId || r.data.lockedAssetId || r.data.assetPositionId)) continue;
              const id = mapping[r.id];
              if (existing.has(id)) continue;
              if(r.kind==='portfolioDay'&&materialize(state).some(x=>!x.deleted&&x.kind==='portfolioDay'&&x.data.date===r.data.date))continue;
              if (
                r.kind === "workbench" &&
                materialize(state).some(
                  (x) => !x.deleted && x.kind === "workbench",
                )
              )
                continue;
              const data = structuredClone(r.data);
              if (data.projectId) data.projectId = mapping[data.projectId] || null;
              if (r.kind === "note" && data.labels) data.labels=data.labels.map(id=>mapping[id]).filter(Boolean);
              if (r.kind === "habitLog") data.habitId = mapping[data.habitId];
              if (r.kind === "languageEssay") data.vocabularyId = mapping[data.vocabularyId];
              if (r.kind === "developmentEntry" && data.resourceId) data.resourceId = mapping[data.resourceId];
              if (r.kind === "locked" && data.release) data.release = {...data.release,transactionId:mapping[data.release.transactionId] || crypto.randomUUID(),accountId:mapping[data.release.accountId]};
              if (r.kind === "installment" && data.payment) data.payment = { ...data.payment, transactionId: mapping[data.payment.transactionId] || crypto.randomUUID(), accountId: mapping[data.payment.accountId], category: data.payment.category.startsWith("custom:") ? "custom:" + mapping[data.payment.category.slice(7)] : data.payment.category };
              if (r.kind === "workbench")
                data.widgets = data.widgets.map((w) => ({
                  ...w,
                  referenceId: w.referenceId
                    ? mapping[w.referenceId] || null
                    : null,
                }));
              if (r.kind === "transaction") {
                data.accountId = mapping[data.accountId];
                if (data.destinationId)
                  data.destinationId = mapping[data.destinationId];
              }
              if(r.kind==="developmentEntry"&&data.area?.startsWith("custom:"))data.area="custom:"+mapping[data.area.slice(7)];
              if (data.category?.startsWith("custom:"))
                data.category = "custom:" + mapping[data.category.slice(7)];
              if (data.recurringExpenseId) {
                if (mapping[data.recurringExpenseId])
                  data.recurringExpenseId = mapping[data.recurringExpenseId];
                else {
                  delete data.recurringExpenseId;
                  delete data.recurringMonth;
                }
              }
              if (r.kind === "monthlyExpense" && data.accountId)
                data.accountId = mapping[data.accountId];
              if (r.kind === "assetPosition" && data.sourceKey) {
                try {
                  const key = JSON.parse(data.sourceKey);
                  if (key[0] === "locked" && mapping[key[1]])
                    data.sourceKey = JSON.stringify([
                      "locked",
                      mapping[key[1]],
                    ]);
                } catch {}
              }
              if (r.kind === "notificationRead") {
                if (!mapping[data.sourceId]) continue;
                data.sourceId = mapping[data.sourceId];
              }
              if (r.kind === "allocationPlan")
                data.rows = data.rows.map((row) => ({
                  ...row,
                  category: row.category.startsWith("custom:")
                    ? "custom:" + mapping[row.category.slice(7)]
                    : row.category,
                }));
              state.pending.push({
                operationId: crypto.randomUUID(),
                id,
                kind: r.kind,
                expectedVersion: 0,
                delete: false,
                data,
              });
            }
            await persist();
          });
          render();
          void sync();
          toast("Queued for sync.");
        },
      },
    ],
  );
}
async function logout() {
  const accountKey = accountSpace(session);
  const hasPending =
    (await loadSpace(accountKey)).pending.length ||
    (connected.session.userId === session.userId &&
      connected.state.pending.length);
  notify(
    "Sign out?",
    t(
      hasPending
        ? "Sync pending changes first."
        : "The local copy will be cleared.",
    ),
    hasPending
      ? [
          {
            label: "Sync",
            run: async () => {
              await sync();
              await connected.sync();
            },
          },
        ]
      : [
          {
            label: "Sign out and clear",
            className: "danger",
            run: async () => {
              if (syncPromise) await syncPromise;
              if (connected.syncPromise) await connected.syncPromise;
              if ((await loadSpace(accountKey)).pending.length || connected.state.pending.length) throw Error("Sync pending changes first.");
              if (session.pushConfigured) await removeDevicePush();
              const response = await network("/auth/logout", {
                method: "POST",
                headers: { "X-CSRF-TOKEN": session.csrf },
              });
              if (!response.ok) throw Error("Server unavailable.");
              await connected.clearLocal();
              await saveSpace(`google:${session.userId}`, emptyState());
              localStorage.removeItem("damedast-last-user");
              channel?.postMessage({ logout: session.userId });
              session = {
                authenticated: false,
                googleConfigured: session.googleConfigured,
                demoEnabled: session.demoEnabled,
              };
              setAccountScope(session);
              navPins = readPins(pinnablePages);
              notesView = localStorage.getItem(scopedStorageKey("damedast-notes-view")) === "list" ? "list" : "grid";
              await changeSpace("guest");
            },
          },
        ],
  );
}
async function changeLanguage(value) {
  setLanguage(value);
  const url = new URL(location.href);
  url.searchParams.delete("lang");
  history.replaceState(null, "", url.pathname + url.search + url.hash);
  render();
  if ($("#editor").open) {
    const values = Object.fromEntries(new FormData($("#editor-form")));
    if (editorKind === "assetPosition") {
      values.lots = collectAssetLots();
      values.imported=importedAssetFromForm(values,editing?.data.imported||editorPreset?.imported);
      values.valuations = parseAssetValuations(values.valuationsText);
      values.sourceKey =
        editing?.data.sourceKey || editorPreset?.sourceKey || null;
    }
    if (editorKind === "reminder") {
      values.pinned = !!values.pinned;
      values.completed = !!values.completed;
    }
    if (editorKind === "habit") values.days = new FormData($("#editor-form")).getAll("habitDays").map(Number);
    if (editorKind === "allocationPlan")
      values.rows = [...document.querySelectorAll("[data-plan-row]")].map(
        (r) => ({
          category: r.querySelector("[data-plan-category]").value,
          basisPoints: 0,
          percentText: r.querySelector("[data-plan-percent]").value,
        }),
      );

    $("#dialog-fields").innerHTML = editorFields(
      editorKind,
      values,
      ofKind("account").map((a) => [
        a.id,
        space === "demo" ? t(a.data.name) : a.data.name,
      ]),
      movementType,
      !!editing,
      selectedMonth,
      categoryOptions(),
    );
    $("#dialog-fields").insertAdjacentHTML("afterbegin", financeTypeField(editorKind, !!editing, values.sourceKey));
    $("#dialog-title").textContent = editing ? t("Edit") : addLabel(editorKind);
    applyMovementType();
    updatePlanTotal();
    formatNumericFields($("#editor"));
    updateAssetPreview();
  }
  void updatePushLanguage();
}
async function onAction(event) {
  if(event.target.closest('[data-payment-all]')) { paymentAll=!paymentAll;paymentPage=1;paymentFilterOpen=false;render();return; }
  const settingsSection=event.target.closest('[data-settings-section]');
  if(settingsSection){
    settingsActiveGroup=settingsSection.dataset.settingsSection;
    const shell=settingsSection.closest('.settings-shell');
    for(const panel of shell.querySelectorAll('[data-setting-group]'))panel.hidden=panel.dataset.settingGroup!==settingsActiveGroup;
    for(const button of shell.querySelectorAll('[data-settings-section]'))button.setAttribute('aria-current',button===settingsSection?'page':'false');
    shell.querySelector('.settings-layout').scrollTop=0;
    return;
  }
  const filterToggle=event.target.closest('[data-payment-filter-toggle]');
  if(filterToggle) {
    paymentFilterOpen=!paymentFilterOpen;
    filterToggle.setAttribute('aria-expanded',String(paymentFilterOpen));
    $("#payment-filter-cards").hidden=!paymentFilterOpen;
    document.querySelector("[data-payment-filter-actions]").hidden=!paymentFilterOpen;
    return;
  }
  const paging = event.target.closest('[data-payment-page]');
  if (paging) { paymentPage = Number(paging.dataset.paymentPage); render(); return; }
  if (event.target.closest('[data-payment-reset]')) { paymentAll=false;paymentFilters = emptyPaymentFilters(); financeFilters.installments='all'; selectedMonth=monthOf(today()); paymentPage = 1; render(); return; }

  const portfolioFilter = event.target.closest("[data-portfolio-filter]");
  if (portfolioFilter) {
    connectedFilter = portfolioFilter.dataset.portfolioFilter;
    render();
    return;
  }
  const portfolioRemove = event.target.closest("[data-connected-remove]");
  if (portfolioRemove) {
    notify(
      "Remove imported source?",
      t(
        "Only the imported copy is removed. Your provider account stays unchanged.",
      ),
      [
        {
          label: "Delete",
          className: "danger",
          run: () => connected.remove(portfolioRemove.dataset.connectedRemove),
        },
      ],
    );
    return;
  }
  const languageButton = event.target.closest("[data-language]");
  if (languageButton) {
    await changeLanguage(languageButton.dataset.language);
    return;
  }
  const typeButton = event.target.closest("[data-movement-type]");
  if (typeButton && ["income", "expense", "transfer"].includes(typeButton.dataset.movementType)) {
    movementType = typeButton.dataset.movementType;
    applyMovementType();
    return;
  }
  if (event.target.closest(".close-dialog")) {
    $("#editor").close();
    return;
  }
  const element = event.target.closest("[data-action]");
  if (!element) {
    const note = event.target.closest("[data-note-open]");
    if (note && !event.target.closest("button, a, input, label, summary"))
      openEditor("note", note.dataset.noteOpen);
    return;
  }
  const { action, id, kind } = element.dataset;
  if (action === "budget-category-remove") {
    const category=ofKind('category').find(r=>r.id===id);
    if(!category)return;
    const key='custom:'+id;
    if(categoryHasTransactions(records(),key)){toast('This category has transactions.');return;}
    if(records().some(r=>r.kind==='monthlyExpense'&&r.data.category===key)){toast('Move records using this category before deleting it.');return;}
    const budgets=ofKind('budget').filter(b=>b.data.category===key), expectedSpace=space;
    notify('Delete this category?',t('Its unused budget will also be deleted.'),[{label:'Delete',className:'danger',run:async()=>{
      if(categoryHasTransactions(records(),key))throw Error('This category has transactions.');
      for(const b of budgets)await commit('budget',null,b.id,true,b.version,expectedSpace);
      await commit('category',null,id,true,category.version,expectedSpace);
      refreshBudgetCategoryOptions();
      toast('Deleted.');
    }}]);
    return;
  }
  if (action === "budget-category-add") { openBudgetCategory(); return; }
  if (action === "edit-budget-plan") {
    const budgets=visibleBudgets(records(),selectedMonth);
    notify("Edit", budgets.map(b=>`<label class="field">${esc(categoryInfo(records(),categories,b.data.category).builtin?t(b.data.category):categoryInfo(records(),categories,b.data.category).name)}<input type="text" inputmode="numeric" data-budget-limit="${b.id}" value="${b.data.limit}" required></label>`).join(''), [{label:"Save",className:"primary",run:async()=>{
      const updates=budgets.map(b=>({record:b,limit:Number(numInput(document.querySelector(`[data-budget-limit="${b.id}"]`).value))}));
      if(updates.some(u=>!Number.isSafeInteger(u.limit)||u.limit<=0||u.limit>1e12))throw Error("Enter a valid amount.");
      for(const {record,limit} of updates)await commit("budget",{...record.data,limit,month:null,calendar:"persian",fixed:true,updatedAt:new Date().toISOString()},record.id,false,record.version);
      toast("Saved.");
    }}]);
    return;
  }
  if (action === "delete-budget-category") {
    const selected=ofKind("budget").find(b=>b.id===id);
    if(!selected)return;
    if(categoryHasTransactions(records(),selected.data.category)){toast("This budget has transactions.");return;}
    // Retire older monthly definitions too, so deleting a limit cannot reveal an older one.
    const budgets=ofKind("budget").filter(b=>b.data.category===selected.data.category).sort((a,b)=>Number(a.id===id)-Number(b.id===id)), expectedSpace=space;
    notify("Delete this budget?",t("Deletion syncs to your other devices."),[{label:"Delete",className:"danger",run:async()=>{
      for(const b of budgets)await commit("budget",null,b.id,true,b.version,expectedSpace);
      toast("Deleted.");
    }}]);
    return;
  }
  if (action === "delete-budget-plan") {
    const budgets=ofKind("budget"), expectedSpace=space;
    if(budgets.some(b=>categoryHasTransactions(records(),b.data.category))){toast("This budget has transactions.");return;}
    notify("Delete all category budgets?",t("Deletion syncs to your other devices."),[{label:"Delete",className:"danger",run:async()=>{
      for(const b of budgets)await commit("budget",null,b.id,true,b.version,expectedSpace);
      toast("Deleted.");
    }}]);
    return;
  }
  if (action === "finance-tab") {
    const select = $("#editor [data-finance-kind]");
    if (!select || select.value === element.dataset.financeTab) return;
    select.value = element.dataset.financeTab;
    select.dispatchEvent(new Event("change", {bubbles:true}));
    $("#editor [role=tab][aria-selected=true]")?.focus({preventScroll:true});
    return;
  }

  if(action==='asset-import-cancel'){assetImportDraft=null;render();return;}
  if(action==='asset-import-save'){
    const draft=assetImportDraft;if(!draft||draft.busy||draft.space!==space)return;
    const sourceKey=connected.key;
    draft.busy=true;render();
    try{
      const snapshots=await selectedAssetSnapshots(draft.snapshots,draft.selected);
      if(space!==draft.space||connected.key!==sourceKey)throw Error('Account changed. Reopen the note.');
      if(!snapshots.length){draft.busy=false;render();return;}
      if(space===accountSpace(session)){await connected.import({format:BUNDLE,snapshots});await storeImportedAssets();}
      else await storeImportedAssets(snapshots);
      if(space===draft.space){assetImportDraft=null;render();toast('Saved.');}
    }
    catch(error){draft.busy=false;if(space===draft.space)render();throw error;}
    return;
  }
  if (action === "dashboard-customize") {
    settingsActiveGroup = "dashboard";
    location.hash = "settings";
    render(); return;
  }
  if (action === "dashboard-move") {
    const direction = Number(element.dataset.direction);
    dashboardLayoutDraft = moveDashboardSection(dashboardLayoutDraft || preferences().dashboardLayout, id, direction);
    render();
    const row = document.querySelector(`[data-dashboard-row="${id}"]`);
    (row?.querySelector(`[data-direction="${direction}"]:not(:disabled)`) || row?.querySelector('[data-action="dashboard-move"]:not(:disabled)'))?.focus({preventScroll:true});
    return;
  }
  if (action === "dashboard-layout-reset") {
    dashboardLayoutDraft = defaultDashboardLayout();
    render(); document.querySelector('[data-action="dashboard-layout-reset"]')?.focus({preventScroll:true}); return;
  }

  if (action === "learning-week-add") { learningWeek.open(developmentDate, element); return; }
  if(action === "learning-section-add"){openLearningSection();return;}
  if (action === "learning-filter") { learningCategory = ["all", "study", "plan",...learningSections(records()).map(r=>"custom:"+r.id)].includes(element.dataset.category) ? element.dataset.category : "all"; render(); return; }
  if (action === "weight-add") {
    const existing = ofKind("weightEntry").find(r => r.data.date === today());
    openEditor("weightEntry", existing?.id); return;
  }
  if (action === "weekly-item-open") {
    const record = records().find(r => r.id === id);
    if (!record) return;
    if (record.kind === developmentKind) {
      developmentDate = record.data.date;
      learningCategory = "all";
      location.hash = record.data.area === "exercise" ? "developmentExercise" : "learning";
      if (record.data.area === "essay") language.openEssay(record.data.date, element);
      else if (record.data.area === "vocabulary") { language.date = record.data.date; location.hash = "languageVocabulary"; }
      else openEditor(developmentKind, id);
    } else if (record.kind === "habit") {
      location.hash = "habits";
      openEditor("habit", id);
    } else {
      location.hash = "tasks";
      planner.dialog(record, element.dataset.source === "noteTask" ? { taskId: element.dataset.taskId } : { occurrence: element.dataset.date });
    }
    return;
  }
  if (action === "development-add") {
    openEditor(developmentKind, null, null, { date: element.dataset.date || context().developmentDate, area: element.dataset.area || "plan", title: "", notes: "", minutes: 0, done: false, resourceId: null }); return;
  }
  if (["development-day", "development-shift", "development-today", "development-month"].includes(action)) {
    const current = context().developmentDate;
    const next = action === "development-day" ? element.dataset.date : action === "development-today" ? today()
      : action === "development-month" ? dateInMonth(shiftMonth(monthOf(current), Number(element.dataset.delta)),1)
      : shiftDay(current, Number(element.dataset.delta));
    developmentDate = next;
    render(); return;
  }
  if (action === "development-toggle") {
    const record = ofKind(developmentKind).find(r => r.id === id);
    if (!record || record.data.date > today()) return;
    element.disabled = true;
    try { await commit(developmentKind, { ...record.data, done: !record.data.done }, id, false, record.version); }
    finally { if (element.isConnected) element.disabled = false; }
    return;
  }
  if (action === "development-resource") {
    const record = ofKind(developmentKind).find(r => r.id === id); if (!record) return;
    if (record.data.area === "essay") language.openEssay(record.data.date, element);
    else if (record.data.area === "vocabulary") { language.date = record.data.date; location.hash = "languageVocabulary"; }
    else { const lesson = ofKind("languageLesson").find(r => r.id === record.data.resourceId); if (lesson) language.openLesson(lesson, true, element); }
    return;
  }
  if (action === "transaction-filters-toggle") { transactionFiltersOpen = !transactionFiltersOpen; render(); return; }
  if (action === "notifications-refresh") { await refreshWorkspace(); return; }
  if (action === "workspace-search") { openWorkspaceSearch(); return; }
  if (action === "workspace-open") {
    $("#workspace-search-input").value = "";
    refreshWorkspaceSearch();
    window.dispatchEvent(new Event("damedast:menu-close"));
    if (element.dataset.page) { location.hash = element.dataset.page; return; }
    const record = records().find(r => r.id === id);
    if (!record) return;
    if (record.kind === "project") { projectId = id; location.hash = "projects"; render(); }
    else if (record.kind === "habit") { location.hash = "habits"; }
    else if (record.kind === "calendarEvent") planner.dialog(record);
    else openEditor(record.kind, id);
    return;
  }
  if (action === "project-open" || action === "projects-back") { projectId = action === "project-open" ? id : null; render(); return; }
  if (action === "habit-toggle") {
    const habit = ofKind("habit").find(r => r.id === id), date = element.dataset.date;
    if (!habit || date > today() || date < habit.data.startDate) return;
    const log = ofKind("habitLog").find(r => r.data.habitId === id && r.data.date === date);
    await commit("habitLog", { habitId: id, date, done: log ? log.data.done === false : true }, log?.id || await habitLogId(id, date), false, log?.version ?? 0);
    return;
  }
  if (action === "clip-inbox") {
    const targetSpace = space, clips = await extensionClips();
    if (space !== targetSpace) return;
    clipInbox = clips;
    notify("Review saved clips", clips.length ? clips.map(clip => `<article class="workspace-row"><div><strong dir="auto">${esc(clip.title)}</strong><p dir="auto">${esc(clip.excerpt.slice(0, 250))}</p></div><button class="primary" data-action="clip-review" data-id="${clip.id}">${t("Review and save")}</button></article>`).join("") : t("No saved clips."));
    return;
  }
  if (action === "clip-review") {
    const clip = clipInbox.find(clip => clip.id === id); if (!clip) return;
    $("#notice").close();
    const existing = records().find(r => r.id === clip.id);
    if (existing) { void acknowledgeClip(clip.id); openEditor(existing.kind, existing.id); }
    else openEditor("bookmark", null, null, { ...clip, clipId: clip.id });
    return;
  }
  if (action === "nav-pin") {
    if (!pinnablePages.includes(element.dataset.page)) return;
    try {
      navPins = togglePin(navPins, element.dataset.page);
      savePins(navPins);
      renderChrome();
    } catch (error) { showError(error); }
    return;
  }
  if (action === "notes-view") {
    notesView = notesView === "grid" ? "list" : "grid";
    try { localStorage.setItem(scopedStorageKey("damedast-notes-view"), notesView); } catch {}
    render();
    $('[data-action="notes-view"]')?.focus();
    return;
  }
  if (action === "dashboard-privacy") {
    dashboardAmountsVisible = !dashboardAmountsVisible;
    render();
    $('[data-action="dashboard-privacy"]')?.focus();
    return;
  }
  if (action === "plan-row-add") {
    event.preventDefault();
    if (document.querySelectorAll("[data-plan-row]").length >= 30)
      throw Error("Use at most 30 categories.");
    $("#plan-editor-rows").insertAdjacentHTML(
      "beforeend",
      planEditorRow(
        { category: categoryOptions()[0][0], basisPoints: 0 },
        categoryOptions(),
      ),
    );
    updatePlanTotal();
    return;
  }
  if (action === "plan-row-remove") {
    event.preventDefault();
    element.closest("[data-plan-row]").remove();
    updatePlanTotal();
    return;
  }
  if (action === "note-pin" || action === "organizer-pin") {
    const r = records().find((r) => r.id === id);
    if (r && ["note", "reminder", "goal"].includes(r.kind)) {
      const data = { ...r.data, pinned: !r.data.pinned };
      if (r.kind === "note") data.updatedOn = today();
      await commit(r.kind, data, id, false, r.version);
    }
    return;
  }
  if(["note-reminder-edit","note-reminder-delete","note-reminder-complete"].includes(action)){
    const record=records().find(r=>r.id===id&&r.kind==="note"&&r.data.status!=="trashed"&&r.data.reminder);
    if(!record)return;notePage.activate(context());
    if(action==="note-reminder-edit")notePage.reminderDialog(id);
    else await notePage.patch([id],d=>({reminder:action==="note-reminder-delete"?null:{...d.reminder,completed:!d.reminder.completed}}));
    return;
  }
  if (action === "task-add") { planner.dialog(null, { kind: "task", startDate: today() }); return; }
  if (action === "task-toggle") {
    const record = records().find(record => record.id === id && record.kind === "calendarEvent" && record.data.kind === "task");
    if (record) await commit(record.kind, toggleTask(record.data, element.dataset.date || today()), id, false, record.version);
    return;
  }
  if (action === "todo-toggle") {
    const r = ofKind("note").find((r) => r.id === id);
    if (r)
      await commit(
        "note",
        {
          ...r.data,
          updatedOn: today(),
          checklist: (r.data.checklist || []).map((item) =>
            item.id === element.dataset.taskId
              ? { ...item, done: !item.done }
              : item,
          ),
        },
        id,
        false,
        r.version,
      );
    return;
  }
  if (action === "reminder-complete") {
    const r = ofKind("reminder").find((r) => r.id === id);
    if (r)
      await commit(
        "reminder",
        { ...r.data, completed: !r.data.completed },
        id,
        false,
        r.version,
      );
    return;
  }
  if (action === "notifications-open") {
    renderNotifications();
    $("#notification-center").showModal();
    return;
  }
  if (action === "notifications-close") {
    $("#notification-center").close();
    return;
  }
  if (action === "notification-read" || action === "notification-open") {
    const n = organizerReport(records(), context().now).notifications.find(
      (n) => notificationKey(n) === element.dataset.key,
    );
    if (n) {
      await markNotificationsRead([n]);
      if (action === "notification-open") {
        $("#notification-center").close();
        location.hash = n.url.split("#")[1];
        const record = records().find(record=>record.id===n.sourceId);
        if (n.checkType === "spending") {
          openEditor("budget", n.budgetId || null, null, { category: n.category, month: n.month, calendar: "persian" });
        } else if (record?.kind === "calendarEvent") {
          planner.dialog(record, { occurrence: n.date });
        } else if (record && ["reminder", "goal", "installment", "monthlyExpense", "developmentEntry", "locked"].includes(record.kind)) {
          openEditor(record.kind, record.id);
        }
      }
    }
    return;
  }
  if (action === "notifications-read-all") {
    await markNotificationsRead(
      enabledNotificationReport(organizerReport(records(), context().now), preferences().notificationKinds).notifications.filter(
        (n) => !n.read,
      ),
    );
    return;
  }
  if (action === "market-category") {
    marketCategory = [
      "all",
      "crypto",
      "metals",
      "fx",
      "funds",
      "stocks",
    ].includes(element.dataset.category)
      ? element.dataset.category
      : "all";
    render();
    return;
  }
  if (action === "recurring-pay") {
    const r = ofKind("monthlyExpense").find((r) => r.id === id);
    if (!r) return;
    const paymentMonth = element.dataset.month || selectedMonth;
    const due = recurringForMonth(records(), paymentMonth).find(
      (x) => x.id === id,
    );
    if (due?.payment) {
      toast("This monthly expense is already recorded.");
      return;
    }
    openEditor("transaction", null, "expense", {
      amount: r.data.amount,
      category: r.data.category,
      accountId: r.data.accountId || ofKind("account")[0]?.id,
      note: r.data.title,
      date: inMonth(today(), paymentMonth) ? today() : due.dueDate,
      recurringExpenseId: id,
      recurringMonth: paymentMonth,
    });
    return;
  }
  if (action === "benchmarks-refresh") {
    await loadBenchmarks();
    return;
  }
  if (action === "benchmark-import") {
    await importBenchmarkPrices();
    return;
  }

  if (action === "connected-legacy") {
    const response = await network("/api/portfolio/legacy");
    if (!response.ok) throw Error("Server unavailable.");
    const snapshot = await response.json();
    await reviewPortfolio({
      format: BUNDLE,
      snapshots: snapshot.records
        .filter((r) => !r.deleted && r.kind === "externalSnapshot")
        .map((r) => r.data),
    });
    return;
  }
  if (action === "connected-read") {
    if (space === "demo") {
      toast("Exit demo to import your data.");
      return;
    }
    await receiveExtension();
    return;
  }
  if (action === "connected-import") {
    if (space === "demo") {
      toast("Exit demo to import your data.");
      return;
    }
    $("#connected-file").click();
    return;
  }
  if (action === "connected-export") {
    download(
      JSON.stringify(
        {
          format: BUNDLE,
          snapshots: space === "demo" ? demoPortfolio() : connected.snapshots,
        },
        null,
        2,
      ),
      "damdast-portfolio.json",
      "application/json",
    );
    return;
  }
  if (action === "connected-refresh") {
    await connected.sync();
    return;
  }
  if (action === "connected-cloud") {
    notify(
      "Reload cloud data?",
      t("Export first. Unsynced portfolio edits will be discarded."),
      [
        {
          label: "Export JSON",
          run: () =>
            download(
              JSON.stringify(
                { format: BUNDLE, snapshots: connected.snapshots },
                null,
                2,
              ),
              "damdast-portfolio-local.json",
              "application/json",
            ),
        },
        { label: "Keep server", run: () => connected.reloadCloud() },
      ],
    );
    return;
  }
  if (action === "asset-add") {
    openEditor("assetPosition");
    return;
  }
  if (action === "asset-edit") {
    const a = assetEntries(
      records(),
      assetSnapshots(),
      marketData,
    ).find((a) => a.key === element.dataset.key);
    if (a)
      openEditor("assetPosition", a.record?.id || null, null, {
        ...a.position,
        quantity: a.source?.quantity || a.quantity,
      });
    return;
  }
  if (action === "asset-select") {
    assetKey = element.dataset.key;
    render();
    document.querySelector("#asset-performance")?.scrollIntoView({behavior:"smooth",block:"start"});
    void loadAssetHistory();
    return;
  }
  if (action === "asset-holdings-tab") {
    if(!['assetPosition','receivable','locked'].includes(element.dataset.tab))return;
    assetHoldingsTab=element.dataset.tab;
    render();
    document.querySelector(`[data-action="asset-holdings-tab"][data-tab="${assetHoldingsTab}"]`)?.focus({preventScroll:true});
    return;
  }
  if (action === "asset-sort") {
    if (!["valueCents","profitCents"].includes(element.dataset.field) || !["asc","desc"].includes(element.dataset.direction)) return;
    assetSort = {field:element.dataset.field,direction:element.dataset.direction};
    const scroll=document.querySelector('.asset-table-scroll')?.scrollLeft || 0;
    render();
    const table=document.querySelector('.asset-table-scroll');
    if(table)table.scrollLeft=scroll;
    document.querySelector(`[data-action="asset-sort"][data-field="${assetSort.field}"][data-direction="${assetSort.direction}"]`)?.focus({preventScroll:true});
    return;
  }
  if (action === "asset-period") {
    assetPeriod = Number(element.dataset.days);
    render();
    void loadAssetHistory();
    return;
  }
  if (action === "asset-lot-add") {
    $("#asset-lots").insertAdjacentHTML("beforeend", assetLotRow());
    formatNumericFields($("#editor"));
    return;
  }
  if (action === "asset-lot-remove") {
    element.closest("[data-asset-lot]").remove();
    updateAssetPreview();
    return;
  }
  if (action === "add") {
    openEditor(kind);
  }
  if (action === "edit") {
    const record = records().find((r) => r.id === id);
    if (record) openEditor(record.kind, id);
  }
  if (action === "delete") {
    const record = records().find((r) => r.id === id);
    if (!record) return;
    if (record.kind === "category") {
      const key = "custom:" + id;
      if (
        records().some(
          (r) =>
            (["transaction", "budget", "monthlyExpense"].includes(r.kind) &&
              r.data.category === key),
        )
      ) {
        toast("Move records using this category before deleting it.");
        return;
      }
    }
    if (
      record.kind === "account" &&
      ofKind("transaction").some(
        (r) => r.data.accountId === id || r.data.destinationId === id,
      )
    ) {
      toast("This account has transactions.");
      return;
    }
    notify("Delete this record?", t(record.kind === "habit" ? "This also deletes the habit history." : "Deletion syncs to your other devices."), [
      {
        label: "Delete",
        className: "danger",
        run: async () => {
          await commit(record.kind, null, id, true, record.version);
          toast("Deleted.");
        },
      },
    ]);
  }
  if (action === "paid") { await installmentPayment(id); return; }
  if (action === "release") {
    openEditor('locked',id);
    const toggle=document.querySelector('[data-locked-release-toggle]');
    if(toggle&&!toggle.disabled){toggle.checked=true;toggleLockedRelease();}
    return;
  }
  if (action === "push") await enablePush();
  if (action === "review-pending")
    notify(
      "Unsynced changes",
      `${t("Export before discarding.")} ${t("This reloads the server version.")}`,
      [
        {
          label: "Export",
          run: () =>
            download(
              JSON.stringify(state.pending, null, 2),
              "damdast-pending.json",
              "application/json",
            ),
        },
        {
          label: "Discard unsynced changes",
          className: "danger",
          run: async () => {
            await withLock(async () => {
              state = await loadSpace(space);
              state.pending = [];
              await persist();
            });
            render();
            void sync();
          },
        },
      ],
    );
  if (action === "market-open") {
    marketSymbol = element.dataset.symbol;
    location.hash = "market";
    void loadHistory();
  }
  if (action === "market-symbol") {
    marketSymbol = element.dataset.symbol;
    void loadHistory();
  }
  if (action === "market-period") {
    marketPeriod = Number(element.dataset.days);
    void loadHistory();
  }
  if (action === "market-request") {
    const owner = { ...session };
    openMarketRequest({ session: owner, login: googleLogin, send: input => network("/api/market/requests", {
      method: "POST", headers: { ...accountHeaders(owner), "Content-Type": "application/json", "X-CSRF-TOKEN": owner.csrf || "" },
      body: JSON.stringify(input),
    }) });
    return;
  }
  if (action === "market-refresh") await loadMarket();
  if (action === "flow-period") {
    flowPeriod = element.dataset.period;
    render();
  }
  if (action === "demo") {
    if (!session.demoEnabled) return;
    await changeSpace("demo");
    if (!records().length || state.demoVersion !== DEMO_VERSION) {
      state = makeDemo();
      await persist();
      render();
    }
  }
  if (action === "reset-demo" && session.demoEnabled && space === "demo")
    notify("Reset sample data?", t("Demo only. Your records stay separate."), [
      {
        label: "Reset demo",
        run: async () => {
          state = makeDemo();
          await persist();
          render();
          toast("Sample data refreshed.");
        },
      },
    ]);
  if (action === "leave-demo")
    await changeSpace(
      session.authenticated ? `google:${session.userId}` : "guest",
    );
  if (action === "google") googleLogin();
  if (action === "password-login") openPasswordForm(false);
  if (action === "password-setup") openPasswordForm(true);
  if (action === "sync") await sync();
  if (action === "csv") exportCsv();
  if (action === "install") install();
  if (["backup", "backup-notes", "backup-finance"].includes(action)) {
    const section = action === "backup-notes" ? "notes" : action === "backup-finance" ? "finance" : "all";
    toast("Preparing backup…");
    const backup = await createBackup({
      records: records(),
      section,
      scope: space,
      request: network,
      prefs: { ...preferences(), language: getLanguage(), theme: getTheme(), digits:getDigitStyle() },
    });
    download(
      JSON.stringify(backup, null, 2),
      `damdast-${section === "all" ? "full" : section}-backup.json`,
      "application/json",
    );
  }
  if (action === "workspace-google") {
    localStorage.removeItem(scopedStorageKey("damdast-active-local-workspace"));
    await changeSpace(`google:${session.userId}`);
  }
  if (action === "restore-backup")
    document.querySelector("#backup-import").click();
  if (action === "migrate-guest") await migrateGuest();
  if (action === "logout") await logout();
}
document.addEventListener(
  "click",
  (event) => void onAction(event).catch(showError),
);
document.addEventListener("keydown", event => {
  const tab = event.target.closest?.("[data-finance-tab]");
  if (!tab || !["ArrowLeft","ArrowRight","Home","End"].includes(event.key)) return;
  const tabs = [...tab.parentElement.querySelectorAll("[data-finance-tab]")];
  const index = tabs.indexOf(tab);
  const direction = getLanguage()==="fa" ? -1 : 1;
  const step = event.key==="ArrowRight" ? direction : -direction;
  const next = event.key==="Home" ? 0 : event.key==="End" ? tabs.length-1 : (index+step+tabs.length)%tabs.length;
  event.preventDefault();
  tabs[next].click();
});
document.addEventListener("submit", submitAccountPassword);
document.addEventListener("submit", event => {
  if (event.target.id !== "transaction-filters") return;
  event.preventDefault();
  try {
    transactionFilters = normalizeTransactionFilters(Object.fromEntries(new FormData(event.target)));
    render();
  } catch (error) { showError(error); }
});
document.addEventListener("reset", event => {
  if (event.target.id !== "transaction-filters") return;
  event.preventDefault(); transactionFilters = { sort: transactionFilters.sort }; render();
});
document.addEventListener("submit", event => {
  if (!event.target.matches("[data-weight-log-form]")) return;
  event.preventDefault();
  void submitWeightLog(event.target);
});
document.addEventListener("submit", event => {
  if (!event.target.matches("[data-theme-form]")) return;
  event.preventDefault();
  const selected = new FormData(event.target).get("themeChoice");
  if (!isTheme(selected)) return;
  setTheme(selected);
  themeDraft = null;
  toast("Saved.");
});
document.addEventListener("submit", event => {
  if (!event.target.matches("[data-dashboard-layout-form]")) return;
  event.preventDefault();
  try {
    savePreferences({ dashboardLayout: dashboardLayoutDraft || preferences().dashboardLayout });
    dashboardLayoutDraft = null;
    render(); document.querySelector('[data-dashboard-layout-form] [type="submit"]')?.focus({preventScroll:true});
    toast("Saved.");
  } catch (error) { showError(error); }
});
$("#editor-form").addEventListener("submit", submitEditor);
$("#editor-form").addEventListener(
  "invalid",
  (event) => {
    event.target.setCustomValidity(
      t(
        event.target.validity.valueMissing
          ? "Complete this field."
          : "Check this value.",
      ),
    );
  },
  true,
);
$("#editor-form").addEventListener("input", (event) => {
  event.target.setCustomValidity?.("");
});
$("#cancel-button").onclick = () => $("#editor").close();
$("#google-button").onclick = googleLogin;
$("#sync-button").onclick = () => void refreshWorkspace();
$("#theme-button").onclick = () => {
  settingsActiveGroup = "appearance";
  location.hash = "settings";
  render();
};

document.addEventListener("change", (event) => {
  if(event.target.matches('[data-import-row],[data-import-all]')){
    const draft=assetImportDraft;if(!draft||draft.space!==space||draft.busy)return;
    if(event.target.hasAttribute('data-import-all')){draft.selected=new Set(event.target.checked?draft.snapshots.flatMap((s,index)=>s.items.map((_,i)=>`${index}:${i}`)):[]);document.querySelectorAll('[data-import-row]').forEach(input=>input.checked=event.target.checked);}
    else if(event.target.checked)draft.selected.add(event.target.dataset.importRow);else draft.selected.delete(event.target.dataset.importRow);
    const count=draft.selected.size,total=draft.snapshots.reduce((n,s)=>n+s.items.length,0),all=document.querySelector('[data-import-all]');
    document.querySelector('[data-import-count]').textContent=`${localizedNumber(count)} / ${localizedNumber(total)}`;all.checked=count===total;all.indeterminate=count>0&&count<total;document.querySelector('[data-action="asset-import-save"]').disabled=!count;return;
  }

  if(event.target.matches('[data-locked-release-toggle]')){toggleLockedRelease();return;}
  if(event.target.matches('[data-locked-value-toggle]')){toggleLockedValue();return;}
  if(event.target.matches("[data-asset-chart]")){assetKey=event.target.value;render();void loadAssetHistory();return;}
  if (editorKind === "monthlyExpense" && event.target.matches('#editor [name="dueDate"]')) fixedDateTouched = true;
  if (event.target.matches('[name="recurrence"]') && editorKind === 'monthlyExpense') {
    document.querySelector('[data-fixed-repeat-count]').hidden = event.target.value === 'once'; return;
  }

  if (event.target.matches("[data-finance-filter]")) {
    if (page in financeFilters && ["all", ...financeGroups[page].map(([kind]) => kind)].includes(event.target.value)) {
      const form = document.querySelector('[data-payment-filters]');
      try {
        if (form) paymentFilters = normalizePaymentFilters(Object.fromEntries(new FormData(form)));
        financeFilters[page] = event.target.value; paymentPage = 1; render();
      } catch (error) { showError(error); event.target.value = financeFilters[page]; }
    }
    return;
  }
  if (event.target.matches("[data-finance-kind]")) {
    const next = event.target.value, previous = editorKind;
    if (!financeGroup(previous) || financeGroup(next) !== financeGroup(previous) || (editing && financeGroup(previous) !== 'assets')) return;
    try {
    const original = editing, draft = Object.fromEntries(new FormData($("#editor-form")));
    for (const key of ['amount','returned']) if (key in draft) draft[key] = Number(numInput(draft[key]));

    let value = null;
    if (previous === 'assetPosition') {
      draft.lots = collectAssetLots(); draft.valuations = structuredClone(original?.data.valuations || editorPreset?.valuations || []);
      draft.imported=importedAssetFromForm(draft,original?.data.imported||editorPreset?.imported);
      draft.sourceKey = original?.data.sourceKey || editorPreset?.sourceKey || null;
      draft.marketSymbol = draft.marketSymbol || null;
      draft.allocationCategory = draft.allocationCategory || null;
      value = draft.currentValue?.trim() ? normalizeDecimal(draft.currentValue,2) : assetValueText(assetEntries(records(),assetSnapshots(),marketData).find(a => a.key === original?.id || a.key === draft.sourceKey));
      if (value !== null && draft.currentValue?.trim()&&!draft.imported) draft.valuations = [...draft.valuations.filter(v=>v.date!==today()), {date:today(),valueToman:value}];
    }
    if(previous==='locked' && draft.variableValue){
      draft.valuation=collectAssetPositionForm({name:draft.name,allocationCategory:draft.allocationCategory,marketSymbol:draft.marketSymbol,currentValue:draft.currentValue,valuationsText:draft.valuationsText,importedQuantity:draft.importedQuantity,importedLocked:draft.importedLocked},original?.data.valuation || editorPreset?.valuation);
      delete draft.variableValue;
    }
    financeDrafts.set(previous,draft);
    const drafts = new Map(financeDrafts);
    const archive = {...original?.data.assetTypeData, ...editorPreset?.assetTypeData};
    for (const [kind,data] of drafts) { if (assetKinds.includes(kind)) { const copy = {...data}; delete copy.assetTypeData; delete copy.valuationsText; delete copy.currentValue; delete copy.importedQuantity; delete copy.importedLocked; for (const key of Object.keys(copy)) if (key.startsWith('lot-date-')) delete copy[key]; archive[kind] = copy; } }
    const preset = drafts.get(next) || (financeGroup(next)==='assets' ? assetTypePreset({kind:previous,data:{...draft,assetTypeData:archive}},next,value)
      : {amount:draft.amount,title:draft.title});
    if (financeGroup(next)==='assets') preset.assetTypeData = archive;
    openEditor(next,null,null,preset);
    editing = original;
    if (original) $("#dialog-title").textContent = `${t('Edit')} · ${t('Assets')}`;
    for (const [kind,values] of drafts) financeDrafts.set(kind,values);
    } catch (error) { event.target.value = previous; showError(error); }
    return;
  }
  if (event.target.matches("[data-dashboard-visible]")) {
    const id = event.target.dataset.dashboardVisible;
    dashboardLayoutDraft = toggleDashboardSection(dashboardLayoutDraft || preferences().dashboardLayout, id, event.target.checked);
    render(); document.querySelector(`[data-dashboard-visible="${id}"]`)?.focus({preventScroll:true}); return;
  }
  if (event.target.name === "development-day") {
    developmentDate = event.target.value;
    render(); return;
  }
  if (editorKind === developmentKind && event.target.closest("#editor")) {
    const root = $("#dialog-fields"); toggleDevelopmentFields(root);
    if (event.target.name === "date" && root.dataset.wordsDirty !== "true")
      root.querySelector('[name="developmentWords"]').value = dailyVocabulary(records(), event.target.value).data.words.map(w => `${w.term} | ${w.meaning} | ${w.example}`).join("\n");
    if (event.target.name === "developmentFile" && !root.querySelector('[name="title"]').value)
      root.querySelector('[name="title"]').value = event.target.files[0]?.name.replace(/\.(md|markdown)$/i, "") || "";
  }


  if(event.target.name==='allocationCategory') {
    event.target.dataset.categoryExplicit=event.target.value?'true':'false';
    filterAssetMarketOptions(event.target.closest("form"));
    updateAssetPreview();
  }
  if (event.target.name === "marketSymbol") {
    const instrument = marketInstruments.find(
        (i) => i.symbol === event.target.value,
      ),
      name = $("[name=name]");
    if (instrument && name && (!name.value || name.dataset.autoName === "1")) {
      name.value = getLanguage() === "fa" ? instrument.nameFa : instrument.name;
      name.dataset.autoName = "1";
    }
    const category=$('[name=allocationCategory]');
    if(category && category.dataset.categoryExplicit!=='true')category.value=assetCategory({marketSymbol:event.target.value}) || '';
    updateAssetPreview();
  }
  if (
    event.target.matches(
      "[data-solar-year],[data-solar-month],[data-solar-day]",
    )
  ) {
    const result = updateCalendarControl(event.target);
    if (result?.reporting) {
      selectedMonth = result.value;
      render();
    }
    return;
  }
  if (event.target.matches("[data-recurring-end]")) {
    $("#recurring-end-field").hidden = !event.target.checked;
    return;
  }
  if (event.target.id === "benchmark-cap") {
    benchmarkCap = Number(numInput(event.target.value));
    render();
    return;
  }
  if (event.target.id === "benchmark-fund-min") {
    benchmarkFundMin = Number(numInput(event.target.value));
    render();
    return;
  }

  if (event.target.id === "connected-file" && event.target.files[0]) {
    const file = event.target.files[0];
    event.target.value = "";
    void (async () => {
      if (file.size > 2500000) throw Error("Portfolio file is too large.");
      await reviewPortfolio(JSON.parse(await file.text()));
    })().catch((error) => notify("Import failed.", esc(t(error.message))));
    return;
  }
  if (event.target.matches(".native-picker-input")) {
    event.target
      .closest(".native-picker-field")
      .querySelector(".native-picker-caption").textContent = pickerCaption(
      event.target.type,
      event.target.value,
    );
  }
  if (event.target.id === "month-picker" && event.target.value) {
    selectedMonth = event.target.value;
    render();
  }
  if (event.target.id === "type-filter") {
    typeFilter = event.target.value;
    render();
  }
  if (event.target.matches("[data-companion-key]")) {
    void platform.updateWorkspaceMenu(event.target.dataset.companionKey, event.target.checked).then(ok => { if (!ok) render(); });
    return;
  }
  if(event.target.matches("[data-note-preference]")){
    saveNoteSettings(space,{[event.target.dataset.notePreference]:event.target.type === "checkbox" ? event.target.checked : event.target.value});
    notePage.reloadSettings();render();
  }
  if(event.target.id==="digit-style-setting"){setDigitStyle(event.target.value);savePreferences({digits:event.target.value});render();formatNumericFields();return;}
  if (event.target.id === "language-setting")
    void changeLanguage(event.target.value);
  if (event.target.matches("[data-glass-transparency]")) {
    const value = event.target.checked ? "reduced" : "glass";
    document.documentElement.dataset.transparency = value;
    try { localStorage.setItem("damdast-transparency", value); } catch {}
  }
  if (event.target.name === "themeChoice") themeDraft = event.target.value;
});
document.addEventListener(
  "toggle",
  (event) => {
    const group = event.target;
    if (group.matches?.("[data-nav-group]") && group.isConnected) {
      navGroupsOpen[group.dataset.navGroup] = group.open;

    }
  },
  true,
);
document.addEventListener("input", (event) => { if (event.target.name === "developmentWords") $("#dialog-fields").dataset.wordsDirty = "true"; });
document.addEventListener("input", (event) => {
  if (editorKind === "assetPosition" && event.target.name === "name")
    event.target.dataset.autoName = "0";
  if (event.target.closest?.("[data-asset-lot]")) updateAssetPreview();
  if (event.target.id === "market-search") {
    const cursor = event.target.selectionStart;
    marketSearch = event.target.value;
    render();
    $("#market-search").focus();
    $("#market-search").setSelectionRange(cursor, cursor);
    return;
  }
  if (event.target.matches("[data-plan-percent]")) {
    updatePlanTotal();
    return;
  }
  if (event.target.id === "search") {
    const cursor = event.target.selectionStart;
    filter = event.target.value;
    render();
    $("#search").focus();
    $("#search").setSelectionRange(cursor, cursor);
  }
});
window.addEventListener("hashchange", () => {
  render();
  if (page === "workbench") window.scrollTo(0, 0);
  if (page === "assets") void loadAssetHistory();
  if (page === "market" && !marketHistory.length && !marketHistoryLoading)
    void loadHistory();
});
window.addEventListener("beforeinstallprompt", (event) => {
  event.preventDefault();
  installPrompt = event;
});
window.addEventListener("online", () => {
  updateStatus();
  void sync();
  if (marketIsVisible()) void loadMarket();
});
window.addEventListener("damedast:session-changed", reloadAccount);
window.addEventListener("offline", () => {
  updateStatus();
  if (marketData) marketData = { ...marketData, stale: true };
  renderIfMarketVisible();
});
window.addEventListener("storage", (event) => {
  if (event.key === "damdast-language") {
    setLanguage(event.newValue);
    render();
  }
  if(event.key==="damdast-digits"){setDigitStyle(event.newValue);render();formatNumericFields();}
  if (event.key === "damdast-transparency") {
    document.documentElement.dataset.transparency = event.newValue === "reduced" ? "reduced" : "glass";
  }
  if (event.key === "damdast-theme") {
    setTheme(event.newValue);
  }
});
channel?.addEventListener("message", async (event) => {
  if (ready && ((event.data.logout && accountSpace(session) === `google:${event.data.logout}`) ||
      (event.data.accountChanged && event.data.accountChanged !== accountSpace(session)))) {
    reloadAccount(); return;
  }
  if (ready && event.data.space === space && !syncPromise) {
    state = await loadSpace(space);
    render();
  }
});
document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "visible" && ready) {
    void sync();
    if (
      marketIsVisible() &&
      Date.now() - lastMarketRead > 300000
    )
      void loadMarket();
  }
});
setInterval(() => {
  if (ready && document.visibilityState === "visible") void sync();
  if (ready && document.visibilityState === "visible" && space !== "demo")
    void connected.sync();
}, 30000);
setInterval(() => {
  if (
    ready &&
    document.visibilityState === "visible" &&
    marketIsVisible()
  )
    void loadMarket();
}, 300000);
let accountReloading = false;
function reloadAccount() {
  if (accountReloading) return;
  accountReloading = true; ready = false;
  document.querySelectorAll("dialog[open]").forEach(dialog => dialog.close());
  $("#view").replaceChildren();
  profileMenu.toggle(false);
  location.reload();
}
async function boot() {
  applyPreferences();
  try {
    try {
      const cached = JSON.parse(
        localStorage.getItem("damdast-market") || "null",
      );
      if (isValidMarket(cached)) marketData = { ...cached, stale: true };
    } catch {}
    try {
      const response = await network("/api/session", { cache: "no-store" });
      if (!response.ok) throw Error();
      session = await response.json();
    } catch {
      // A cached identifier is not a verified session on a shared browser.
      session = { authenticated:false, googleConfigured:false, demoEnabled:false };
    }
    setAccountScope(session);
    localStorage.removeItem("damedast-last-user");
    localStorage.removeItem("damdast-portfolio-user");
    navPins = readPins(pinnablePages);
    notesView = localStorage.getItem(scopedStorageKey("damedast-notes-view")) === "list" ? "list" : "grid";
    space = initialSpace(session, localStorage.getItem(scopedStorageKey("damdast-active-local-workspace")), restoredWorkspaces(), new URLSearchParams(location.search).has("demo"));
    if (space !== "demo" && new URLSearchParams(location.search).has("demo")) {
      const url = new URL(location.href); url.searchParams.delete("demo"); history.replaceState(null,"",url.pathname+url.search+url.hash);
    }
    channel?.postMessage({ accountChanged:accountSpace(session) });
    state = await loadSpace(space);
    if (
      space === "demo" &&
      (!materialize(state).length || state.demoVersion !== DEMO_VERSION)
    ) {
      state = makeDemo();
      await persist();
    }
    try {
      const cached = await loadSpace("public:benchmarks");
      if (cached?.series) benchmarkData = cached;
    } catch {}
    await platform.loadCatalog();
    ready = true;
    render();
    void connected.initialize(session).catch(() => {});
    if ("serviceWorker" in navigator)
      navigator.serviceWorker.register("/sw.js").then(() => syncNotificationPreferences()).catch(() => {});
    void sync();
    if (page === "market") void loadHistory();
    if (page === "assets") void loadAssetHistory();
    if (new URLSearchParams(location.search).get("authError")) {
      notify(
        "Sign-in failed.",
        t(
          ({ "not-configured": "Google sign-in is temporarily unavailable. Please try again later.",
            correlation: "Google sign-in could not verify its browser cookie. Use the same localhost address throughout sign-in, allow cookies, and try again.",
            denied: "Google sign-in was cancelled or this account is not an OAuth test user.",
            credentials: "Google rejected the client credentials. Check the Web application client in Google Cloud and restart the app.",
            google: "Google sign-in failed. Please try again."
          })[new URLSearchParams(location.search).get("authError")] || "Try signing in again.",
        ),
      );
      history.replaceState(null, "", location.pathname + location.hash);
    }
  } catch {
    $("#view").innerHTML =
      `<section class="panel empty"><h1>${t("Browser storage unavailable.")}</h1><p>${t("Allow local storage and reopen the app.")}</p></section>`;
  }
}
void boot();

async function receiveExtension() {
  if(extensionReceiving)return;
  if(space==='demo')throw Error('Exit demo to import your data.');
  const expectedSpace=space;extensionReceiving=true;
  try{
    const nonce=crypto.randomUUID();
    const result=await new Promise((resolve,reject)=>{
      const timeout=setTimeout(()=>{window.removeEventListener('message',listener);reject(Error('Connect the extension to this app URL, then reload this page.'));},6000);
      const listener=event=>{
        if(event.source!==window||event.origin!==location.origin||event.data?.nonce!==nonce||event.data?.type!=='damdast:result')return;
        clearTimeout(timeout);window.removeEventListener('message',listener);event.data.ok?resolve(event.data.bundle):reject(Error('Extension connection failed.'));
      };
      window.addEventListener('message',listener);window.postMessage({type:'damdast:read',nonce},location.origin);
    });
    if(space!==expectedSpace)throw Error('Account changed. Reopen the note.');
    await reviewPortfolio(result);
  }finally{extensionReceiving=false;}
}
async function reviewPortfolio(input) {
  if(space==='demo')throw Error('Exit demo to import your data.');
  const snapshots=normalizeBundle(input).filter(s=>s.category==='assets'&&s.items.length);
  if(!snapshots.length)throw Error('No asset rows were received.');
  const selected=new Set(snapshots.flatMap((s,index)=>s.items.map((_,i)=>`${index}:${i}`)));
  assetImportDraft={space,snapshots,selected,open:true,busy:false};
  if(page!=='assets')location.hash='assets';render();
  requestAnimationFrame(()=>{document.getElementById('asset-import-picker')?.scrollIntoView({block:'nearest',behavior:'smooth'});document.querySelector('#asset-import-picker > summary')?.focus({preventScroll:true});});
}

function percentBasis(value) {
  const text = String(value)
    .replace(/[۰-۹]/g, (c) => String(c.charCodeAt(0) - 1776))
    .replace(/[٠-٩]/g, (c) => String(c.charCodeAt(0) - 1632))
    .replace("٫", ".")
    .trim();
  if (!/^\d{1,3}(?:\.\d{1,2})?$/.test(text))
    throw Error("Use up to 2 decimal places for percentages.");
  const [whole, fraction = ""] = text.split(".");
  return Number(whole) * 100 + Number(fraction.padEnd(2, "0"));
}
function collectPlanRows() {
  return [...document.querySelectorAll("[data-plan-row]")].map((row) => ({
    category: row.querySelector("[data-plan-category]").value,
    basisPoints: percentBasis(row.querySelector("[data-plan-percent]").value),
  }));
}
function updatePlanTotal() {
  const target = $("#plan-percent-total");
  if (!target) return;
  try {
    const sum = collectPlanRows().reduce((s, r) => s + r.basisPoints, 0);
    target.textContent = localizedNumber(sum / 100, 2) + "%";
    target.classList.toggle("negative", sum > 10000);
  } catch {
    target.textContent = t("Check percentages.");
  }
}
async function loadBenchmarks() {
  if (benchmarkLoading) return;
  benchmarkLoading = true;
  benchmarkError = "";
  try {
    const r = await network("/api/benchmarks");
    if (!r.ok) throw Error();
    const value = await r.json();
    if (!value || !value.series) throw Error();
    benchmarkData = value;
    try {
      await saveSpace("public:benchmarks", value);
    } catch {}
  } catch {
    benchmarkError = "Price history is unavailable. You can import CSV.";
  } finally {
    benchmarkLoading = false;
    }
}
async function importBenchmarkPrices() {
  if (!$("#benchmark-adjusted").checked)
    throw Error("Confirm that these are comparable adjusted unit prices.");
  const imports = parseBenchmarkCsv(
    $("#benchmark-csv").value,
    $("#benchmark-symbol").value,
    $("#benchmark-unit").value,
    $("#benchmark-source").value,
  );
  notify(
    "Import price history?",
    imports
      .map(
        (s) =>
          `<p>${esc(s.symbol)} · ${money(s.points.length)} ${t("Rows")} · ${esc(s.source)}</p>`,
      )
      .join(""),
    [
      {
        label: "Import captures",
        className: "primary",
        run: async () => {
          await withLock(async () => {
            state = await loadSpace(space);
            for (const data of imports) {
              const old = materialize(state).find(
                (r) =>
                  !r.deleted &&
                  r.kind === "benchmarkSeries" &&
                  r.data.symbol === data.symbol &&
                  r.data.year === data.year,
              );
              const merged = new Map(
                (old?.data.points || []).map((p) => [p.date, p]),
              );
              for (const p of data.points) merged.set(p.date, p);
              state.pending.push({
                operationId: crypto.randomUUID(),
                id: old?.id || crypto.randomUUID(),
                kind: "benchmarkSeries",
                expectedVersion: old?.version || 0,
                delete: false,
                data: {
                  ...data,
                  points: [...merged.values()].sort((a, b) =>
                    a.date.localeCompare(b.date),
                  ),
                },
              });
            }
            await persist();
          });
          render();
          if (space.startsWith("google:")) void sync();
        },
      },
    ],
  );
}

let lastNotificationPreferences = "";
async function syncNotificationPreferences() {
  if (!("serviceWorker" in navigator)) return;
  const kinds = preferences().notificationKinds;
  const key = JSON.stringify([accountSpace(session), kinds]);
  if (key === lastNotificationPreferences) return;
  try {
    const registration = await navigator.serviceWorker.ready;
    registration.active?.postMessage({ type: "notification-preferences", kinds });
    if (registration.active) lastNotificationPreferences = key;
  } catch {}
}
function updateNotificationBell() {
  if (!state) return;
  const report = enabledNotificationReport(organizerReport(
      records(),
      new Date(Date.now() + serverClockSkew),
    ), preferences().notificationKinds),
    button = $("#notifications-button");
  if (!button) return;
  button.classList.toggle("has-unread", report.unread > 0);
  button.setAttribute(
    "aria-label",
    t("Notifications") +
      (report.unread ? " · " + localizedNumber(report.unread) : ""),
  );
  button.innerHTML =
    icon("bell") +
    (report.unread
      ? `<span class="notification-count">${report.unread > 99 ? "99+" : localizedNumber(report.unread)}</span>`
      : "");
  const dialog = $("#notification-center");
  if (dialog?.open || (dialog && !dialog.innerHTML)) renderNotifications();
}
function renderNotifications() {
  const dialog = $("#notification-center"), html = notificationsMarkup(context());
  if (html === notificationsHtml && dialog.innerHTML) return;
  const scroll = dialog.querySelector(".notification-list")?.scrollTop || 0;
  const focused = dialog.contains(document.activeElement) ? { action: document.activeElement.dataset.action, key: document.activeElement.dataset.key } : null;
  dialog.innerHTML = html; notificationsHtml = html;
  const list = dialog.querySelector(".notification-list");
  if (list) list.scrollTop = scroll;
  if (focused) {
    const buttons = [...dialog.querySelectorAll("button")];
    (buttons.find(button=>button.dataset.action===focused.action && button.dataset.key===focused.key) ||
      buttons.find(button=>button.dataset.action===focused.action && !button.disabled) ||
      dialog.querySelector('[data-action="notifications-close"]'))?.focus({preventScroll:true});
  }
}
async function markNotificationsRead(notifications) {
  await withLock(async () => {
    state = await loadSpace(space);
    const known = new Set(
      materialize(state)
        .filter((r) => !r.deleted && r.kind === "notificationRead")
        .map((r) => notificationKey(r.data)),
    );
    for (const n of notifications) {
      const key = notificationKey(n);
      if (known.has(key)) continue;
      known.add(key);
      state.pending.push({
        operationId: crypto.randomUUID(),
        id: crypto.randomUUID(),
        kind: "notificationRead",
        expectedVersion: 0,
        delete: false,
        data: {
          sourceId: n.sourceId,
          occurrence: n.occurrence,
          itemKey: n.itemKey || null,
        },
      });
    }
    await persist();
  });
  render();
  if (space.startsWith("google:")) void sync();
}
setInterval(() => {
  if (ready && document.visibilityState === "visible") updateNotificationBell();
}, 15000);

function financeSyncBatch(pending) {
  const result = [];
  let size = 20;
  for (const change of pending.slice(0, 100)) {
    const bytes = new TextEncoder().encode(JSON.stringify(change)).length;
    if (bytes > 800000) throw Error("Drawing note is too large.");
    if (size + bytes > 1000000) break;
    result.push(change);
    size += bytes + 1;
  }
  return result;
}
function collectAssetLots() {
  return [...document.querySelectorAll("[data-asset-lot]")].map((row) => ({
    id: row.dataset.lotId,
    quantity: normalizeDecimal(row.querySelector("[data-lot-quantity]").value),
    costToman: row.querySelector("[data-lot-cost]").value.trim()
      ? normalizeDecimal(row.querySelector("[data-lot-cost]").value, 2)
      : null,
    boughtOn: row.querySelector("input[type=hidden]").value,
  }));
}
function collectAssetPositionForm(values,previous) {
  const data={...values,name:values.name.trim(),sourceKey:previous?.sourceKey || null,marketSymbol:values.marketSymbol || null,allocationCategory:values.allocationCategory || null,lots:collectAssetLots(),valuations:values.valuationsText === undefined ? structuredClone(previous?.valuations || []) : parseAssetValuations(values.valuationsText)};
  if(previous?.imported)data.imported=importedAssetFromForm(values,previous.imported);
  else if(values.currentValue?.trim())data.valuations=[...data.valuations.filter(v=>v.date!==today()),{date:today(),valueToman:normalizeDecimal(values.currentValue,2)}];
  for(const key of Object.keys(data))if(['currentValue','valuationsText','importedQuantity','importedLocked'].includes(key)||key.startsWith('lot-date-'))delete data[key];
  return data;
}
function parseAssetValuations(text) {
  return String(text || "")
    .split(/\r?\n/)
    .map((x) => x.trim())
    .filter(Boolean)
    .map((line) => {
      const [raw, ...amount] = line.split(",");
      let date = plainNumeric(raw).replaceAll("/", "-");
      if (/^1[34]\d\d-/.test(date)) {
        const [y, m, d] = date.split("-").map(Number);
        date = fromJalali(y, m, d);
      }
      if (!validIso(date)) throw Error("Enter a valid asset valuation.");
      return { date, valueToman: normalizeDecimal(amount.join(","), 2) };
    });
}
async function savePortfolioDays(points,expectedSpace) {
  await withLock(async()=>{
    if(space!==expectedSpace)return;
    const next=await loadSpace(expectedSpace);
    if(space!==expectedSpace)return;
    const changes=await portfolioDayChanges(materialize(next),points,new Date(Date.now()+serverClockSkew));
    if(!changes.length)return;
    next.pending.push(...changes);
    await saveSpace(expectedSpace,next);state=next;channel?.postMessage({space:expectedSpace});
  });
  if(space===expectedSpace&&space.startsWith('google:'))void sync();
}
async function loadAssetHistory() {
  const generation=++assetGeneration,owner={...session},sourceSpace=space,period=assetPeriod,now=new Date(Date.now()+serverClockSkew);
  const positions=assetEntries(records(),assetSnapshots(),marketData,now);
  const missing=missingPortfolioDates(records(),positions,period,now);
  const fetchPeriod=period===1||!missing.length?1:period;
  const symbols=portfolioHistorySymbols(positions);
  assetCurves={};assetHistoryLoading=symbols.length>0;render();
  const curves={};
  try {
    for(let offset=0;offset<symbols.length;offset+=4){
      const batch=await Promise.all(symbols.slice(offset,offset+4).map(symbol=>loadAssetCurve(symbol,fetchPeriod,owner)));
      if(generation!==assetGeneration||sourceSpace!==space)return;
      Object.assign(curves,Object.fromEntries(batch));
    }
    if(generation!==assetGeneration||sourceSpace!==space)return;
    const current=assetEntries(records(),assetSnapshots(),marketData,now),today=tehranParts(now).date;
    const savedDates=new Set(records().filter(r=>r.kind==='portfolioDay'&&r.data.date<today).map(r=>r.data.date));
    const points=missing.length?portfolioValueHistory(current,curves,period,now,savedDates):[];
    const live=currentPortfolioPoint(current,now);if(live)points.push(live);
    await savePortfolioDays(points,sourceSpace);
    if(generation===assetGeneration&&sourceSpace===space)assetCurves=curves;
  } catch(error){console.warn('Portfolio history could not be saved.',error);}
  finally {
    if(generation===assetGeneration&&sourceSpace===space){assetHistoryLoading=false;if(page==='assets')render();}
  }
}
async function loadAssetCurve(symbol,period,owner) {
  try {
    const response=await network('/api/market/history?symbol='+encodeURIComponent(symbol)+'&days='+period,{headers:accountHeaders(owner)});
    if(!response.ok)return [symbol,[]];
    const points=await response.json();
    return [symbol,Array.isArray(points)?points:[]];
  } catch { return [symbol,[]]; }
}

installNumericFormatting();

function updateAssetPreview() {
  const target = $("#asset-live-preview");
  if (!target) return;
  const symbol = $("[name=marketSymbol]")?.value,
    instrument = marketInstruments.find((i) => i.symbol === symbol),
    quote = marketData?.quotes?.find((q) => q.symbol === symbol),
    fx = marketData?.quotes?.find((q) => q.symbol === "USD");
  document
    .querySelectorAll("[data-quantity-unit]")
    .forEach(
      (el) =>
        (el.textContent = instrument
          ? "· " + t(instrument.unit.split("/").at(-1).trim())
          : ""),
    );
  let quantity = 0n;
  try {
    for (const field of document.querySelector('[name=importedQuantity]')?[document.querySelector('[name=importedQuantity]')]:document.querySelectorAll("[data-lot-quantity]"))
      quantity += decimalUnits(
        plainNumeric(field.value).replace(/\.$/, "") || "0",
      );
  } catch {}
  if (!instrument || !quote || (instrument.unit.startsWith("USD") && !fx)) {
    target.textContent = "";
    return;
  }
  const fxPrice = instrument.unit.startsWith("USD") ? fx.price : null,
    price = marketValueCents("1", quote.price, fxPrice),
    value = marketValueCents(decimalText(quantity), quote.price, fxPrice),
    formatted = (cents) =>
      cents === null
        ? "—"
        : groupedNumeric(assetWholeToman(cents), getLanguage());
  target.innerHTML = `${t("Unit price")}: <bdi dir="ltr">${formatted(price)}</bdi> ${t("toman")} / ${t(instrument.unit.split("/").at(-1).trim())}<br>${t("Estimated asset value")}: <bdi dir="ltr">${formatted(value)}</bdi> ${t("toman")}`;
}

document
  .querySelector("#backup-import")
  .addEventListener("change", async (event) => {
    const input = event.target,
      file = input.files?.[0];
    if (!file) return;
    try {
      const backup = await readBackupFile(file);
      notify(
        "Restore a backup copy",
        `${money(backup.records.length)} ${t("records")} · ${money(backup.whiteboards?.length || 0)} ${t("canvases")} · ${t("The backup opens as a local data copy. Your current records are preserved.")}`,
        [
          {
            label: "Restore",
            className: "primary",
            run: async () => {
              const restored = await restoreBackup(backup, space);
              await saveSpace(restored.scope, {
                snapshot: { revision: 0, records: restored.records },
                pending: [],
              });
              rememberRestoredWorkspace(
                restored.scope,
                t(backup.section === "notes" ? "Notes backup" : backup.section === "finance" ? "Financial backup" : "Backup copy") +
                  " · " +
                  new Date().toLocaleDateString(
                    numberLocale(getLanguage() === "fa" ? "fa-IR" : "en-US-u-ca-persian"),
                  ),
              );
              if (backup.preferences) {
                if(backup.preferences.digits)setDigitStyle(backup.preferences.digits);
                savePreferences(backup.preferences);
                if (["en", "fa"].includes(backup.preferences.language))
                  setLanguage(backup.preferences.language);
                if (
                  isTheme(backup.preferences.theme)
                )
                  setTheme(backup.preferences.theme);
              }
              await changeSpace(restored.scope);
              location.hash = "settings";
              toast("Backup data copy opened.");
            },
          },
        ],
      );
    } catch (error) {
      showError(error);
    } finally {
      input.value = "";
    }
  });
document.addEventListener("change", async (event) => {
  const el = event.target;
  if(el.matches('[data-weekly-agenda-item]')){
    const hidden=new Set(preferences().weeklyAgendaHidden);
    if(el.checked)hidden.delete(el.dataset.weeklyAgendaItem);else hidden.add(el.dataset.weeklyAgendaItem);
    savePreferences({weeklyAgendaHidden:[...hidden]});
    return;
  }
  if (el.matches("[data-notification-kind]")) {
    const kinds = new Set(preferences().notificationKinds);
    if (el.checked) kinds.add(el.dataset.notificationKind); else kinds.delete(el.dataset.notificationKind);
    try {
      savePreferences({ notificationKinds: [...kinds] });
      render();
      void syncNotificationPreferences(); void updatePushLanguage();
      document.querySelector(`[data-notification-kind="${el.dataset.notificationKind}"]`)?.focus({preventScroll:true});
    } catch (error) { showError(error); }
    return;
  }
  if (el.matches("[data-preference]")) {
    const key = el.dataset.preference;
    savePreferences({
      [key]:
        ["holidays", "workbenchEditing"].includes(key)
          ? el.checked
          : key === "weekStart"
            ? Number(el.value)
            : el.value,
    });
    render();
  }
  if (el.matches("#workspace-setting")) {
    if (el.value === "google")
      localStorage.removeItem(scopedStorageKey("damdast-active-local-workspace"));
    else localStorage.setItem(scopedStorageKey("damdast-active-local-workspace"), el.value);
    await changeSpace(
      el.value === "google" ? `google:${session.userId}` : el.value,
    );
  }
});
window.addEventListener("resize", () => {
  if(ready)synchronizePageToolbar(page,t(sections[page][0]));
  if (ready && page === "workbench" && !desk.isInteracting) render();
});
document.addEventListener("click", (event) => {
  for (const detail of document.querySelectorAll(".setting-info[open]"))
    if (!detail.contains(event.target)) detail.open = false;
});

function workspacePages() {
  const available = platform.current?.definition.pages;
  return Object.entries(sections).filter(([id]) => available ? available.includes(id) : resolveFinanceRoute(id) === id)
    .map(([id, [label]]) => ({ id, title: t(label) }));
}
function refreshWorkspaceSearch() {
  if (!state) return;
  const query = $("#workspace-search-input").value;
  const searching = !!query.trim();
  $("#workspace-search-results").hidden = !searching;
  $("#navigation").hidden = searching;
  $("#workspace-label").hidden = searching;
  const c = context();
  c.records = platform.scopedRecords(c.records);
  $("#workspace-search-results").innerHTML = searching ? searchResults(c, query, workspacePages()) : "";
}
function openWorkspaceSearch() {
  window.dispatchEvent(new Event("damedast:menu-open"));
  refreshWorkspaceSearch();
  $("#workspace-search-input").focus();
}
$("#workspace-search-input").addEventListener("input", refreshWorkspaceSearch);
document.addEventListener("keydown", event => {
  if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") { event.preventDefault(); openWorkspaceSearch(); }
  if (event.key === "ArrowDown" && event.target.id === "workspace-search-input") { event.preventDefault(); $("#workspace-search-results button")?.focus(); }
  if (event.key === "Enter" && event.target.id === "workspace-search-input") { event.preventDefault(); $("#workspace-search-results button")?.click(); }
});
async function installmentPayment(id) {
  const record = ofKind("installment").find(r => r.id === id); if (!record) return;
  if (record.data.paid) {
    notify("Reverse payment?", t(record.data.payment ? "The linked expense will be removed and the account balance restored." : "This historical paid flag has no linked transaction."), [{ label: "Mark unpaid", className: "primary", run: () => commit("installment", { ...record.data, paid: false, payment: null }, id, false, record.version) }]);
    return;
  }
  const accounts = ofKind("account"); if (!accounts.length) { toast("Create an account first.", "info"); openEditor("account"); return; }
  const scope = space, dialog = $("#payment-dialog");
  dialog.innerHTML = `<form><div class="dialog-heading"><h2>${t("Record payment")}</h2><button type="button" class="icon-button" data-payment-close aria-label="${t("Close")}">${closeIcon}</button></div><p dir="auto">${esc(record.data.title)} · ${money(record.data.amount)} ${t("toman")}</p><label class="field">${t("Account")}<select name="accountId" required><option value="">${t("Choose account")}</option>${accounts.map(r => `<option value="${r.id}">${esc(r.data.name)}</option>`).join("")}</select></label><label class="field">${t("Category")}<select name="category">${categoryOptions().map(([value, label]) => `<option value="${esc(value)}" ${value === "Other" ? "selected" : ""}>${esc(label)}</option>`).join("")}</select></label>${dateControl("Payment date", "paymentDate", today(), true)}<p class="small-note">${t("This settles the installment and records one account expense.")}</p><p class="form-error" role="alert"></p><div class="dialog-actions"><button type="button" class="secondary" data-payment-close>${t("Cancel")}</button><button type="submit" class="primary">${t("Mark paid")}</button></div></form>`;
  dialog.querySelectorAll("[data-payment-close]").forEach(button => button.onclick = () => dialog.close());
  const transactionId = crypto.randomUUID();
  dialog.querySelector("form").onsubmit = async event => {
    event.preventDefault(); const form = event.target, button = form.querySelector('[type="submit"]'); button.disabled = true;
    try {
      if (scope !== space) throw Error("This record changed. Reopen the form.");
      const values = Object.fromEntries(new FormData(form));
      await commit("installment", { ...record.data, paid: true, payment: { transactionId, accountId: values.accountId, category: values.category, date: values.paymentDate } }, id, false, record.version);
      dialog.close(); toast("Saved.");
    } catch (error) { showError(error); button.disabled = false; }
  };
  dialog.showModal();
}

window.addEventListener("online", () => void updatePushLanguage());

document.addEventListener('submit', event => {
  if (!event.target.matches('[data-payment-filters]')) return;
  event.preventDefault();
  try {
    const values=Object.fromEntries(new FormData(event.target));
    const filters=normalizePaymentFilters({from:values.from,to:values.to,minAmount:values.minAmount,maxAmount:values.maxAmount});
    if(!validMonth(values.filterMonth))throw Error("Choose a date.");
    if(!["all","installment","monthlyExpense"].includes(values.filterType))throw Error("Invalid record type.");
    paymentAll=false;paymentFilters=filters;
    selectedMonth=values.filterMonth;
    financeFilters.installments=values.filterType;
    paymentPage = 1; render();
  } catch (error) {
    event.target.querySelector("[data-payment-filter-error]").textContent=message(error.message);
  }
});

document.addEventListener('toggle',event=>{if(event.target.id==='asset-import-picker'&&assetImportDraft)assetImportDraft.open=event.target.open;},true);
document.addEventListener('keydown',event=>{const picker=document.getElementById('asset-import-picker');if(event.key==='Escape'&&picker?.open){picker.open=false;picker.querySelector('summary').focus();}});



