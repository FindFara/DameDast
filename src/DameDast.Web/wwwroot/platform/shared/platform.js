import { refreshCompanionDefaults } from "./companion-defaults.js";
import { workspaceIcon } from "./workspace-icons.js";
import { DeskController } from "../damedast/controller.js";
import { priceRowsMarkup } from "../damedast/components/prices.js";
import { Routines } from "../sarosamoon/routines.js";
import { escapeHtml as esc, today } from "../../finance.js";
import { t } from "../../i18n.js";
import { deskWidgets, refreshDeskClocks, shiftDeskCalendar } from "../damedast/widgets.js";
import { financeWidgets } from "../dastpor/widgets.js";
import { ModuleNavigation } from "./module-navigation.js";
import { hasModuleNavigation, usesModuleNavigation } from "./module-config.js";
import { SarosamoonDashboard } from "../sarosamoon/dashboard.js";
import { DastporDashboard } from "../dastpor/dashboard.js";
import { productivityWidgets } from "../sarosamoon/widgets.js";
import { flashcardsPage, languageWidgets, reviewQueue } from "../sarzaboon/widgets.js";
import { bindAccountAvatars } from "../../profile-menu.js";
import { openApplications, switcherMarkup, workspaceMenu, workspaceDock, openAccountPopover, moduleHomeHref } from "./application-switcher.js";
import { activeCatalog, accepts, firstPosition, instantiate, fitLayout, mergeLayoutProjection, individualBookmarks, maximumColumns, maximumWidgets, transferTranslators } from "./layout.js";
import { bilingual, platformText, productDescription, productName } from "./text.js";
import { WorkspaceGrid } from "./workspace.js";
import { layoutScale } from "./ui-scale.js";
import { action } from "./widgets.js";

import { moduleIcon } from "./module-icons.js";

const prefix = "/api/platform";
const catalogKey = "damedast:application-catalog";
const renderers = { damedast: deskWidgets, dastpor: financeWidgets, sarosamoon: productivityWidgets, sarzaboon: languageWidgets };
const kinds = {
  damedast: new Set(["bookmark", "workbench", "workoutProgram", "weightEntry", "weightGoal"]),
  sarosamoon: new Set(["task", "note", "noteLabel", "habit", "habitLog", "project", "calendarEvent", "reminder", "personalGoal", "notificationRead"]),
  sarzaboon: new Set(["languageVocabulary", "languageEssay", "languageLesson", "languageReview", "languageGoal", "developmentEntry", "learningSection"])
};
const pageTitles = {
  routines: "RoozBeRooz", flashcards: "Flashcards", languageProgress: "Learning progress", savings: "Savings goals",
  workbench: "Tools", goals: "Goals", habits: "Habits"
};
const legacyPages = {
  overview: "dastpor", goals: "dastpor", connected: "dastpor", monthlyPlan: "dastpor",
  monthlyExpenses: "dastpor", suggestions: "dastpor", locked: "dastpor", receivables: "dastpor",
  weeklyPlan: "sarzaboon", developmentStudy: "sarzaboon", developmentExercise: "damedast",
  workoutPrograms: "damedast", workoutTimer: "damedast", weightPlan: "damedast"
};

const read = (key, fallback) => {
  try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; }
};
const write = (key, value) => {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch {}
};

// Preserve stable IDs and reuse positions from the local legacy board when they fit the new grid.
function importGuestLayout(app, records) {
  if(["dastpor","sarosamoon","sarzaboon"].includes(app.definition.key))return instantiate(app.defaults);
  const keys = { stopwatch: "damedast.stopwatch", googleServices: "damedast.tools", markets: "damedast.prices", clock: "damedast.clock", plainCalendar: "damedast.calendar",
    summary: "dastpor.net-worth", accounts: "dastpor.accounts", installments: "dastpor.installments",
    assets: "dastpor.investments", allocation: "dastpor.budget", goals: "dastpor.savings-goals",
    notes: "sarosamoon.notes", tasks: "sarosamoon.tasks", reminders: "sarosamoon.reminders" };
  const old = records.find(row => row.kind === "workbench")?.data;
  if (!old?.widgets?.length) return instantiate(app.defaults);
  const items = [];
  const scale = old.columns > 12 ? 2 : 1;
  for (const widget of old.widgets.slice().sort((a, b) => a.y - b.y || a.x - b.x)) {
    const definition = app.widgets.find(type => type.key === keys[widget.type]);
    if (!definition || items.some(item => item.id === widget.id)) continue;
    const clamp = (value, min, max) => Math.min(max, Math.max(min, Math.floor(value / scale)));
    const width = clamp(widget.width, definition.minimumSize.width, definition.maximumSize.width);
    const height = clamp(widget.height, definition.minimumSize.height, definition.maximumSize.height);
    const configuration = widget.title ? { title: String(widget.title).slice(0, 80) } : null;
    const candidate = { id: widget.id, widgetKey: definition.key, width, height, configuration,
      positionX: clamp(widget.x, 0, 12 - width), positionY: clamp(widget.y, 0, 256 - height) };
    const placement = accepts(items, candidate, definition) ? candidate : firstPosition(items, definition, widget.id);
    items.push({ ...(placement || {...candidate,positionX:-1,positionY:-1}), configuration });
    if (items.length >= maximumWidgets) break;
  }
  return items.length ? items : instantiate(app.defaults);
}

export class ProductPlatform {
  constructor(callbacks) {
    callbacks={...callbacks,icon:workspaceIcon};
    this.callbacks = callbacks;
    this.catalog = activeCatalog(read(catalogKey, []));
    this.workspaces = new Map();
    this.waiting = new Set();
    this.failed = new Set();
    this.flashIndex = 0;
    this.routines = new Routines(this);
    this.revealed = false;
    this.grid = new WorkspaceGrid({
      bookmarks: () => this.desk?.current?.records?.filter(record=>record.kind==="bookmark" && !record.deleted) || [],
      icon: callbacks.icon, error: callbacks.error, render: callbacks.render, scope: callbacks.scope,
      save: (items, projection) => this.replace(items, projection), reset: () => this.replace(null)
    });
    this.shell = document.querySelector("#platform-shell");
    this.dialog = document.querySelector("#platform-dialog");
    this.desk = new DeskController(this);
    this.dastpor = new DastporDashboard(callbacks);
    this.sarosamoon = new SarosamoonDashboard();
    this.moduleNavigation = new ModuleNavigation(callbacks);
    const syncViewport = () => {
      const viewport = window.visualViewport;
      const scale = layoutScale(document.body);
      document.documentElement.style.setProperty("--workspace-viewport-height", (Math.round(viewport?.height || window.innerHeight) / scale) + "px");
      document.documentElement.style.setProperty("--workspace-viewport-top", (Math.max(0, Math.round(viewport?.offsetTop || 0)) / scale) + "px");
    };
    syncViewport();
    window.visualViewport?.addEventListener("resize", syncViewport, { passive: true });
    window.visualViewport?.addEventListener("scroll", syncViewport, { passive: true });
    window.addEventListener("resize", syncViewport, { passive: true });
    this.shell.addEventListener("pointerdown",event=>{
      this.profileWasOpen=!!event.target.closest('[data-platform="profile"]') && !!document.querySelector("#workspace-account-menu:popover-open");
    });
    this.shell.addEventListener("click", event => this.handle(event));
    document.querySelector("#navigation").addEventListener("click", event => this.handle(event));
    document.querySelector("#mobile-navigation").addEventListener("click", event => this.handle(event));
    this.shell.addEventListener("click", event => {
      if (event.target.closest("[data-platform]")) this.shell.querySelector(".application-switcher")?.removeAttribute("open");
    });
    setInterval(() => { if (!document.hidden) refreshDeskClocks(document); }, 1000);
    setInterval(() => { this.desk.weather.refresh(document); }, 10000);
    document.addEventListener("visibilitychange", () => { if (!document.hidden) refreshDeskClocks(document); });
  }

  get scope() { return this.callbacks.scope(); }
  get authenticated() { return this.callbacks.session().authenticated && this.scope === `google:${this.callbacks.session().userId}`; }
  get accessKey() { return `damedast:application-access:${this.scope}`; }
  get workspaceMenuKey() { return `damedast:companion-menu:${this.scope}`; }
  selectedWorkspaces() {
    const saved = read(this.workspaceMenuKey, null);
    if (Array.isArray(saved)) return saved;
    const previous = this.apps().filter(({ definition, enabled }) => enabled &&
      definition.key !== "damedast").map(({ definition }) => definition.key);
    write(this.workspaceMenuKey, previous);
    return previous;
  }

  localKey(product) { return `damedast:workspace:${this.scope}:${product}`; }

  async loadCatalog() {
    try {
      if (!navigator.onLine) return;
      const accountScope = this.scope;
      const response = await this.request("/applications");
      if (this.scope !== accountScope) return;
      this.catalog = activeCatalog(response.map(({ definition, widgets, defaults }) => ({ definition, widgets, defaults })));
      write(catalogKey, this.catalog);
      if (this.authenticated) write(this.accessKey, response.filter(app => !app.enabled).map(app => app.definition.key));
    } catch { /* The locally cached registry works offline. */ }
  }

  apps() {
    const disabled = read(this.accessKey, []);
    return this.catalog.map(app => {
      const { definition } = app;
      const visibleDefinition = definition.key === "dastpor" && definition.pages.includes("suggestions")
        ? { ...definition, pages: definition.pages.filter(page => page !== "suggestions") }
        : definition;
      return { ...app, definition: visibleDefinition, enabled: !disabled.includes(definition.key) };
    });
  }

  route(hash) {
    if (!this.catalog.length) return null;
    if (["bookmarks","workbench"].includes(hash)) { history.replaceState(null,"","/"); hash = "workspace"; }
    const pathname = location.pathname.replace(/\/$/, "") || "/";
    const direct = this.apps().find(app => app.definition.route === pathname);
    if (!direct) return null;
    if (hash === "settings" && direct.definition.key === "damedast") {
      this.openSettingsOnRender = true;
      history.replaceState(null,"",location.pathname+location.search);
      hash = "workspace";
    }
    let app = direct;
    const modulePage = hasModuleNavigation(direct.definition.key) &&
      (["overview", "savings", "profile", "financeProfile", "financeSettings", "moduleProfile", "moduleSettings"].includes(hash) || hash.startsWith("settings/"));
    if (hash && !["workspace", "settings", "home"].includes(hash) && !direct.definition.pages.includes(hash) && !modulePage) {
      const owner = hash.startsWith("note/") || hash.startsWith("note-") ? "sarosamoon" : legacyPages[hash];
      app = this.apps().find(candidate => owner ? candidate.definition.key === owner : candidate.definition.pages.includes(hash)) || direct;
    }
    const route = app.definition.route;
    if (route !== pathname) history.replaceState(null, "", route + location.search + location.hash);
    if (this.current?.definition.key !== app.definition.key) this.grid.editing = false;
    this.current = app;
    return app;
  }

  isRecordEnabled(kind) {
    if (!this.catalog.length) return true;
    const owner = Object.entries(kinds).find(([, allowed]) => allowed.has(kind))?.[0] || "dastpor";
    return this.apps().some(app => app.enabled && app.definition.key === owner);
  }

  scopedRecords(records) {
    const key = this.current?.definition.key;
    if (!key) return records;
    const allowed = kinds[key];
    return records.filter(item => allowed ? allowed.has(item.kind) : !Object.values(kinds).some(set => set.has(item.kind)));
  }

  renderUnavailable(root) {
    this.shell.hidden = true;
    delete document.body.dataset.platformPage;
    delete document.body.dataset.moduleNavigation;
    delete document.body.dataset.workspaceProduct;
    document.body.dataset.product = "damedast";
    root.innerHTML = `<section class="platform-card platform-empty"><p>${bilingual("The applications could not be loaded.", "بارگیری فهرست محصولات انجام نشد.")}</p><button class="platform-button" data-platform="catalog-retry">${bilingual("Try again", "تلاش دوباره")}</button></section>`;
  }

  renderHeader(page, sections) {
    if (!this.current) return;
    const { definition } = this.current;
    if (definition.key !== "dastpor" || page !== "moduleHome") this.dastpor.deactivate();
    if (definition.key !== "sarosamoon" || page !== "moduleHome") this.sarosamoon.deactivate();
    const isModule = definition.key !== "damedast";
    if (usesModuleNavigation(definition.key, page) && this.current.enabled) {
      this.renderModuleHeader(page);
      return;
    }
    delete document.body.dataset.moduleNavigation;
    const showingModuleHome = page === "moduleHome";
    const navigation = [...(isModule ? ["moduleHome"] : []), "workspace", ...definition.pages.filter(name=>!["bookmarks","workbench","settings"].includes(name))];
    const pageName = name => name === "moduleHome" || name === "workspace" && !isModule ? bilingual("Home", "خانه") :
      name === "workspace" ? bilingual("Workspace", "میز کار") :
      pageTitles[name] ? (name === "workbench" ? bilingual("Tools", "ابزارها") : platformText(pageTitles[name])) :
      name === "languageLessons" ? platformText("Grammar") :
      name === "assets" ? platformText("Investments") : t(sections[name]?.[0] || name);
    const active = name => name === page ? 'aria-current="page"' : "";
    const navMarkup = pages => pages.map(name =>
      `<a href="${name === "moduleHome" ? moduleHomeHref(definition) : definition.route + (name === "workspace" && !isModule ? "" : `#${name}`)}" ${active(name)}>${this.callbacks.icon(name === "workspace" || name === "moduleHome" ? "overview" : name)}<span>${esc(pageName(name))}</span></a>`).join("");
    const showingWorkspace = page === "workspace";
    const apps = this.apps();
    const menuMarkup = workspaceMenu(apps, this.selectedWorkspaces(), definition.key, page, this.callbacks.icon);
    document.body.dataset.product = showingWorkspace ? "damedast" : definition.key;
    if (showingWorkspace) document.body.dataset.workspaceProduct = definition.key;
    else delete document.body.dataset.workspaceProduct;
    document.body.dataset.platformPage = page;
    document.body.dataset.workspaceEditing = String(showingWorkspace && this.grid.editing === true);
    document.querySelector(".brand").href = showingWorkspace ? "/" : isModule ? moduleHomeHref(definition) : definition.route;
    this.shell.hidden = false;
    const accountMenu=document.getElementById("workspace-account-menu");
    if(accountMenu?.matches(":popover-open"))accountMenu.hidePopover();
    this.shell.innerHTML = showingWorkspace
      ? `<aside class="workspace-dock-shell">${workspaceDock(apps, definition.key, this.callbacks.icon, this.callbacks.session(), this.selectedWorkspaces())}</aside>`
      : `<div class="product-topbar"><div class="product-brand">
        <a class="product-mark" href="${isModule ? moduleHomeHref(definition) : definition.route}" aria-label="${esc(productName(definition))}">${moduleIcon(definition.key, this.callbacks.icon, definition.icon)}</a>
        <div><h1>${esc(productName(definition))}</h1><p>${esc(productDescription(definition))}</p></div>
      </div><div class="workspace-top-actions">${switcherMarkup(menuMarkup, this.callbacks.icon)}</div></div>
      ${this.current.enabled && !showingModuleHome ? `<nav class="product-tabs" aria-label="${t("Menu")}">${navMarkup(navigation)}</nav>` : ""}`;
    bindAccountAvatars(this.shell);
    const menu = document.querySelector("#navigation");
    const mobile = document.querySelector("#mobile-navigation");
    menu.innerHTML = showingWorkspace ? "" : `<div class="product-side-links">${this.current.enabled ? navMarkup(navigation) : ""}<a href="#settings">${this.callbacks.icon("settings")}${t("Settings")}</a><a href="/intro">${t("About DameDast")}</a></div>`;
    mobile.innerHTML = showingWorkspace ? "" : `${this.current.enabled ? navMarkup(navigation.slice(0, isModule ? 5 : 4)) : ""}<a href="#settings" ${active("settings")}>${this.callbacks.icon("settings")}<span>${t("More")}</span></a>`;
  }

  renderModuleHeader(page) {
    const key = this.current.definition.key;
    delete document.body.dataset.workspaceProduct;
    document.body.dataset.product = key;
    document.body.dataset.moduleNavigation = key;
    document.body.dataset.platformPage = page;
    document.body.dataset.workspaceEditing = String(page === "workspace" && this.grid.editing === true);
    document.querySelector(".brand").href = this.current.definition.route;
    const accountMenu = document.getElementById("workspace-account-menu");
    if (accountMenu?.matches(":popover-open")) accountMenu.hidePopover();
    this.shell.hidden = false;
    const markup = this.moduleNavigation.markup(key, null, key === "dastpor" ? this.dastpor.quickMenu() : "");
    if (!this.shell.querySelector(".module-sidebar") || this.moduleNavigationMarkup !== markup) {
      this.shell.innerHTML = markup;
      this.moduleNavigationMarkup = markup;
      bindAccountAvatars(this.shell);
    }
    this.moduleNavigation.updateNavigation(this.shell, page, location.hash.split("/")[1] || "account");
    document.querySelector("#navigation").replaceChildren();
    document.querySelector("#mobile-navigation").replaceChildren();
  }

  renderModuleHome(root, sections) {
    const { definition } = this.current;
    const route = esc(definition.route);
    const tiles = definition.pages.map(name => {
      const label = pageTitles[name] ? platformText(pageTitles[name]) : name === "languageLessons" ? platformText("Grammar") : t(sections[name]?.[0] || name);
      return `<a class="dastpor-home-tile module-home-tile" href="${route}#${esc(name)}">${this.callbacks.icon(name)}<span>${esc(label)}</span></a>`;
    }).join("");
    root.innerHTML = `<section class="dastpor-home" aria-label="${esc(productName(definition))}"><nav class="dastpor-home-grid" aria-label="${bilingual("Companion sections", "بخش‌های هم‌دست")}">${tiles}</nav><div class="dastpor-home-actions"><a class="platform-button" href="${route}#workspace">${bilingual("Widget workspace", "میز کار ویجت‌ها")}</a><a class="platform-button" href="/">${bilingual("Back to DemDast", "بازگشت به دم‌دست")}</a></div></section>`;
  }

  renderWorkspace(root, context) {
    const app = this.current;
    const key = app.definition.key;
    if (!app.enabled) {
      root.innerHTML = `<section class="platform-card platform-empty"><h2>${esc(productName(app.definition))}</h2><p>${bilingual("This application is inactive.", "این محصول غیرفعال است.")}</p><button class="platform-button platform-action" data-platform="activate">${bilingual("Activate application", "فعال‌کردن محصول")}</button></section>`;
      return;
    }
    const localKey = this.localKey(key);
    const layout = this.workspaces.get(localKey);
    if (!layout && !this.failed.has(localKey)) void this.loadWorkspace(app, localKey, context.records);
    if (!layout && this.failed.has(localKey)) {
      root.innerHTML = `<section class="platform-card platform-empty"><p>${bilingual("The workspace could not be loaded.", "بارگیری میز کار انجام نشد.")}</p><button class="platform-button" data-platform="retry">${bilingual("Try again", "تلاش دوباره")}</button></section>`;
      return;
    }
    const c = { ...context, today: today(), records: this.scopedRecords(context.records), routineWidgets: key => this.routines.widget(key) };
    const controls = key === "dastpor" ? action(c.amountsVisible ? bilingual("Hide amounts", "پنهان‌کردن مبالغ") : bilingual("Show amounts", "نمایش مبالغ"), "privacy") : "";
    this.grid.previewReady = node => { if (key === "damedast") refreshDeskClocks(node); };
    this.grid.measure(root,layout);
    root.innerHTML = this.grid.markup(layout, app.widgets, (widget, item) => renderers[key](widget.slice(key.length + 1), { ...this.desk.context(c, item), widgetPreview:item.preview===true }), controls);
    this.grid.attach(root, layout, app.widgets);
    this.desk.attach(root, c);
    if (key === "damedast") refreshDeskClocks(root);
    if (this.openSettingsOnRender) {
      this.openSettingsOnRender = false;
      queueMicrotask(()=>this.callbacks.openSettings());
    }
  }

  refreshMarket(root, context) {
    if (this.current?.definition.key !== "damedast") return;
    const c = { ...context, today: today(), records: this.scopedRecords(context.records) };
    const layout = this.workspaces.get(this.localKey("damedast"));
    for (const card of root.querySelectorAll('[data-widget-type="damedast.prices"]')) {
      const item = layout?.widgets.find(item => item.id === card.dataset.instance);
      const rows = card.querySelector(".prices-groups");
      if (item && rows) rows.innerHTML = priceRowsMarkup(this.desk.context(c, item));
    }
  }

  renderLearning(root, context, page) {
    const c = { ...context, today: today(), records: this.scopedRecords(context.records) };
    this.reviewCard = reviewQueue(c)[this.flashIndex] || reviewQueue(c)[0];
    root.innerHTML = page === "flashcards"
      ? flashcardsPage(this.reviewCard, reviewQueue(c).length, this.revealed)
      : `<section class="platform-card"><h2>${platformText("Learning progress")}</h2>${languageWidgets("learning-progress", c)}${languageWidgets("study-calendar", c)}</section>`;
  }

  async migrateTranslators(layout,owner) {
    if(!layout.widgets.some(item=>item.widgetKey==="damedast.translator"))return layout;
    const language=this.apps().find(app=>app.definition.key==="sarzaboon" && app.enabled),
      definition=language?.widgets.find(item=>item.key==="sarzaboon.translator");
    if(!definition)return layout;
    const targetKey=this.localKey("sarzaboon");
    let target=this.authenticated ? await this.request("/sarzaboon/workspace") :
      this.workspaces.get(targetKey) || read(targetKey,null) || {id:crypto.randomUUID(),revision:0,widgets:instantiate(language.defaults)};
    if(owner!==this.scope)return layout;
    const transfer=transferTranslators(layout.widgets,target.widgets,definition);
    if(!transfer.moved.length)return layout;
    if(JSON.stringify(transfer.target)!==JSON.stringify(target.widgets)){
      target=this.authenticated ? await this.request("/sarzaboon/workspace","PUT",{revision:target.revision,widgets:transfer.target}) :
        {...target,revision:target.revision+1,widgets:transfer.target};
    }
    if(owner!==this.scope)return layout;
    this.workspaces.set(targetKey,target);write(targetKey,target);
    // Copy first; removing from the source can be retried safely after a conflict.
    return this.authenticated ? await this.request("/damedast/workspace","PUT",{revision:layout.revision,widgets:transfer.source}) :
      {...layout,revision:layout.revision+1,widgets:transfer.source};
  }

  async loadWorkspace(app, localKey, records) {
    if (this.waiting.has(localKey)) return;
    this.waiting.add(localKey);
    const scope = this.scope;
    await Promise.resolve();
    try {
      const cached = read(localKey, null);
      let layout = this.authenticated ? await this.request(`/${app.definition.key}/workspace`) : cached || {
        id: crypto.randomUUID(), revision: 0, widgets: importGuestLayout(app, records)
      };
      if (scope !== this.scope) return;
      const companionPreset=refreshCompanionDefaults(layout,app);
      if(companionPreset!==layout){
        if(!read(localKey+":before-companion-defaults-v2",null))write(localKey+":before-companion-defaults-v2",layout);
        layout=this.authenticated ? await this.request(`/${app.definition.key}/workspace`,"PUT",{revision:layout.revision,widgets:companionPreset.widgets}) : companionPreset;
        if(scope!==this.scope)return;
      }
      if(app.definition.key==="damedast"){
        try { layout=await this.migrateTranslators(layout,scope); } catch { /* Keep the source if a transfer cannot complete. */ }
        if(scope!==this.scope)return;
      }
      const source=app.definition.key==="damedast" && app.widgets.some(type=>type.key==="damedast.bookmark")
        ? individualBookmarks(layout.widgets,records) : layout.widgets;
      const fitted=fitLayout(source,app.widgets,maximumColumns);
      if(JSON.stringify(fitted)!==JSON.stringify(layout.widgets) && !read(localKey+":before-fixed-grid",null)) write(localKey+":before-fixed-grid",layout);
      layout={...layout,widgets:fitted};
      this.workspaces.set(localKey, layout);
      write(localKey, layout);
    } catch {
      const cached = read(localKey, null);
      if (cached) {
        const layout={...cached,widgets:fitLayout(cached.widgets,app.widgets,maximumColumns)};
        this.workspaces.set(localKey,layout);
        write(localKey,layout);
      }
      else this.failed.add(localKey);
    } finally {
      this.waiting.delete(localKey);
      if (scope === this.scope) this.callbacks.render();
    }
  }

  async replace(items, projection) {
    if (this.saving) return;
    const app = this.current;
    const key = this.localKey(app.definition.key);
    const current = this.workspaces.get(key);
    if (!current) return;
    if(items && projection && app.definition.key==="damedast")items=mergeLayoutProjection(current.widgets,projection,items,app.widgets);
    this.saving = true;
    try {
      const path = `/${app.definition.key}/workspace`;
      const layout = this.authenticated
        ? await this.request(items === null ? `${path}/reset` : path, items === null ? "POST" : "PUT",
          items === null ? { revision: current.revision } : { revision: current.revision, widgets: items })
        : { ...current, revision: current.revision + 1, widgets: items || instantiate(app.defaults) };
      layout.widgets=fitLayout(layout.widgets,app.widgets,maximumColumns);
      this.workspaces.set(key, layout);
      write(key, layout);
      this.callbacks.render();
    } finally { this.saving = false; }
  }

  async changeApplication(product, enabled) {
    try {
      if (this.authenticated) await this.request(`/applications/${product}`, "PUT", { enabled });
      const disabled = new Set(read(this.accessKey, []));
      if (enabled) disabled.delete(product);
      else disabled.add(product);
      write(this.accessKey, [...disabled]);
      this.callbacks.render();
      if (this.authenticated) void this.callbacks.sync();
      return true;
    } catch (error) { this.callbacks.error(error); return false; }
  }

  async updateWorkspaceMenu(key, added) {
    const selected = new Set(this.selectedWorkspaces());
    const product = this.apps().find(({ definition }) => definition.key === key);
    if (!product || key === "damedast") return false;
    if (added && !product.enabled && !await this.changeApplication(key, true)) return false;
    if (added) selected.add(key);
    else selected.delete(key);
    write(this.workspaceMenuKey, [...selected]);
    this.callbacks.render();
    return true;
  }

  handle(event) {
    if (document.body.dataset.moduleNavigation) this.moduleNavigation.handle(event);
    if (this.current?.definition.key === "dastpor") this.dastpor.handle(event);
    if (this.desk.handle(event)) return;
    const calendarControl = event.target.closest("[data-desk-month]");
    if (calendarControl) { shiftDeskCalendar(calendarControl); return; }
    const platform = event.target.closest("[data-platform]")?.dataset.platform;
    if (platform === "open-modules") openApplications(this.dialog, this.apps(), this.selectedWorkspaces(), this.callbacks.icon, (key, added) => this.updateWorkspaceMenu(key, added), { anchor: event.target.closest("[data-platform]"), current: this.current?.definition.key });
    if (platform === "applications") openApplications(this.dialog, this.apps(), this.selectedWorkspaces(), this.callbacks.icon, (key, added) => this.updateWorkspaceMenu(key, added), { anchor: event.target.closest("[data-platform]"), current: this.current?.definition.key, settings: () => this.callbacks.openSettings("account"), sync: () => this.callbacks.sync(), error: this.callbacks.error });
    if (platform === "profile") {
      const anchor=event.target.closest("[data-platform]");
      if(event.detail && this.profileWasOpen){this.profileWasOpen=false;document.querySelector("#workspace-account-menu:popover-open")?.hidePopover();return;}
      this.profileWasOpen=false;
      openAccountPopover(anchor,this.callbacks.session(),this.callbacks.icon,{
        amountsVisible:this.callbacks.amountsVisible(),
        select:action=>{
          if(action==="privacy")this.callbacks.action("privacy");
          else if(action==="sync")void this.callbacks.sync().catch(this.callbacks.error);
          else if(action==="widgets"){
            const layout=this.current && this.workspaces.get(this.localKey(this.current.definition.key));
            if(layout && this.current.enabled)this.grid.addDialog(layout,this.current.widgets);
          }else this.callbacks.openSettings(action==="account"?"account":"appearance");
        }
      });
    }
    if (platform === "settings") this.callbacks.openSettings(event.target.closest("[data-settings-group]")?.dataset.settingsGroup);
    if (platform === "sync") void this.callbacks.sync().catch(this.callbacks.error);
    if (platform === "edit-layout") { this.grid.editing = !this.grid.editing; this.callbacks.render(); }
    if (platform === "add-widget") {
      const layout = this.current && this.workspaces.get(this.localKey(this.current.definition.key));
      if (layout && this.current.enabled) this.grid.addDialog(layout, this.current.widgets);
    }
    if (platform === "activate") void this.changeApplication(this.current.definition.key, true);
    if (platform === "catalog-retry") void this.loadCatalog().then(this.callbacks.render);
    if (platform === "retry") { this.failed.delete(this.localKey(this.current.definition.key)); this.callbacks.render(); }
    const action = event.target.closest("[data-product-action]")?.dataset.productAction;
    if (action?.startsWith("routine-")) this.routines.handle(action);
    else if (action === "flash-reveal") { this.revealed = true; this.callbacks.render(); }
    else if (action === "flash-next") { this.revealed = false; this.flashIndex++; this.callbacks.render(); }
    else if (["flash-again", "flash-know"].includes(action) && this.reviewCard) {
      this.revealed = false;
      void this.callbacks.review(this.reviewCard, action === "flash-know").catch(this.callbacks.error);
    }
    else if (action) this.callbacks.action(action);
  }

  async request(path, method = "GET", data = null) {
    const session = this.callbacks.session();
    const response = await this.callbacks.network(prefix + path, { method, signal: path === "/applications" ? AbortSignal.timeout(6000) : undefined, headers: method === "GET" ? {} :
      { "Content-Type": "application/json", "X-CSRF-TOKEN": session.csrf || "" }, body: data ? JSON.stringify(data) : undefined });
    if (!response.ok) {
      if (response.status === 409 && path.includes("workspace")) {
        this.workspaces.delete(this.localKey(this.current.definition.key));
        this.callbacks.render();
      }
      const error = await response.json().catch(() => null);
      throw new Error(error?.error || bilingual("The request failed. Try again.", "درخواست ناموفق بود. دوباره تلاش کنید."));
    }
    return response.status === 204 ? null : response.json();
  }
}





