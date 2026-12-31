const CACHE = "damedast-shell-v298";
// Large finance artwork is cached only when requested, not during shell installation.
const FINANCE_ICONS = new Set(["accounts-hd.svg", "transactions.svg", "Agsat.svg", "Hadaf.svg", "Bodje.svg", "Sarmaye-gozari.svg", "Bazar.svg", "analytics-hd.svg"].map(file => `/DastPor/icons/${file}`));
const SHELL = [
  "/platform/shared/responsive-scale.css",
  "/platform/shared/ui-scale.js",
  "/platform/shared/companion-workspace.css",
  "/platform/shared/companion-ui.js",
  "/platform/shared/companion-presets.js",
  "/platform/shared/companion-defaults.js",
  "/platform/dastpor/components/shared/monthly-summary.js",

  "/platform/shared/borderless-glass.css",
  "/platform/damedast/components/google-search.js",
  "/platform/dastpor/defaults.js",
  "/platform/damedast/price-controls.js",
  "/fonts/uicons-copy-solid.woff",
  "/platform/damedast/components/shared/compact-generator.js",
  "/platform/shared/workspace-icons.js",
  "/fonts/uicons-workspace.woff",
  "/platform/shared/widget-catalog.js",
  "/platform/shared/widget-catalog.css",
  "/platform/damedast/programming.js",
  "/platform/damedast/programming-data.js",
  "/platform/damedast/programming-catalog.js",
  "/platform/damedast/components/random-number.js",
  "/platform/damedast/components/password.js",
  "/platform/damedast/components/uuid.js",
  "/platform/damedast/components/jwt-decoder.js",
  "/platform/damedast/components/shared/developer-shell.js",
  "/platform/damedast/components/developer-tools.css",
  "/platform/damedast/network.js",
  "/platform/damedast/network-data.js",
  "/platform/damedast/components/network.js",
  "/platform/damedast/components/network.css",
  "/icons/icons8-bookmark.svg",
  "/platform/damedast/components/shared/timer-presets.js",
  "/google-service-icons.css",
  "/platform/damedast/components/analog-clock.css",
  "/platform/damedast/components/analog-clock.js",
  "/platform/damedast/components/bookmark-tile.js",
  "/platform/damedast/components/bookmark.js",
  "/platform/damedast/components/bookmarks.js",
  "/platform/damedast/components/calendar-day-gregorian.js",
  "/platform/damedast/components/calendar-day-persian.css",
  "/platform/damedast/components/calendar-day-persian.js",
  "/platform/damedast/components/calendar-gregorian.js",
  "/platform/damedast/components/calendar-persian.js",
  "/platform/damedast/components/digital-clock.css",
  "/platform/damedast/components/digital-clock.js",
  "/platform/damedast/components/dot-clock.css",
  "/platform/damedast/components/dot-clock.js",
  "/platform/damedast/components/flip-clock.css",
  "/platform/damedast/components/flip-clock.js",
  "/platform/damedast/components/prices.js",
  "/platform/damedast/components/quick-links.js",
  "/platform/damedast/components/seconds-clock.css",
  "/platform/damedast/components/seconds-clock.js",
  "/platform/damedast/components/shared/bookmark-list.js",
  "/platform/damedast/components/shared/chronometer.css",
  "/platform/damedast/components/shared/chronometer.js",
  "/platform/damedast/components/shared/clock.js",
  "/platform/damedast/components/shared/day-calendar-refresh.js",
  "/platform/damedast/components/shared/day-calendar.js",
  "/platform/damedast/components/shared/month-calendar.js",
  "/platform/damedast/components/stopwatch.css",
  "/platform/damedast/components/stopwatch.js",
  "/platform/damedast/components/timer.css",
  "/platform/damedast/components/timer.js",
  "/platform/damedast/components/tools.js",
  "/platform/dastpor/components/accounts.js",
  "/platform/dastpor/components/budget.js",
  "/platform/dastpor/components/cash-flow.js",
  "/platform/dastpor/components/category-expenses.js",
  "/platform/dastpor/components/installments.js",
  "/platform/dastpor/components/investments.js",
  "/platform/dastpor/components/monthly-expenses.js",
  "/platform/dastpor/components/monthly-income.js",
  "/platform/dastpor/components/net-worth.js",
  "/platform/dastpor/components/recent-transactions.js",
  "/platform/dastpor/components/savings-goals.js",
  "/platform/dastpor/components/shared/finance.js",
  "/platform/dastpor/components/year-balance.js",
  "/platform/dastpor/components/year-expenses.js",
  "/platform/dastpor/components/year-income.js",
  "/platform/sarosamoon/components/daily-progress.js",
  "/platform/sarosamoon/components/goals.js",
  "/platform/sarosamoon/components/habits.js",
  "/platform/sarosamoon/components/notes.js",
  "/platform/sarosamoon/components/reminders.js",
  "/platform/sarosamoon/components/routines.js",
  "/platform/sarosamoon/components/routines.progress.js",
  "/platform/sarosamoon/components/routines.streak.js",
  "/platform/sarosamoon/components/routines.today.js",
  "/platform/sarosamoon/components/shared/context.js",
  "/platform/sarosamoon/components/tasks.js",
  "/platform/sarosamoon/components/today.js",
  "/platform/sarzaboon/components/daily-words.js",
  "/platform/sarzaboon/components/flashcards-page.js",
  "/platform/sarzaboon/components/flashcards.js",
  "/platform/sarzaboon/components/grammar.js",
  "/platform/sarzaboon/components/learning-progress.js",
  "/platform/sarzaboon/components/review.js",
  "/platform/sarzaboon/components/shared/context.js",
  "/platform/sarzaboon/components/shared/review-queue.js",
  "/platform/sarzaboon/components/study-calendar.js",
  "/platform/sarzaboon/components/translator.js",
  "/platform/shared/widget-button.js",

  "/platform/damedast/day-calendar.js",
  "/platform/damedast/day-calendar.css",
  "/platform/damedast/clocks.js",
  "/platform/damedast/clocks.css",
  "/platform/shared/companion-settings.js",
  "/platform/shared/module-icons.js",
  "/platform/shared/module-icons.css",
  "/icons/modules/damedast.webp",
  "/icons/modules/dastpor.webp",
  "/icons/modules/sarosamoon.webp",
  "/icons/modules/sarzaboon.webp",
  "/platform/shared/module-settings.js",
  "/platform/shared/module-config.js",
  "/platform/shared/module-navigation.js",
  "/platform/shared/module-navigation.css",
  "/platform/shared/comfortable-workspace.css",
  "/platform/dastpor/card-artwork.css",
  "/platform/shared/tokens.css",
  "/platform/shared/components.css",
  "/platform/dastpor/overview-data.js",
  "/platform/dastpor/overview-charts.js",
  "/platform/damedast/shortcuts.js",
  "/icons/shortcuts/telegram.svg",
  "/icons/shortcuts/instagram.svg",
  "/icons/shortcuts/notion.svg",
  "/icons/shortcuts/pinterest.svg",
  "/icons/shortcuts/chatgpt.svg",
  "/icons/shortcuts/claude.svg",
  "/icons/shortcuts/gemini.svg",
  "/icons/shortcuts/digikala.svg",
  "/icons/shortcuts/snapp.png",
  "/icons/markets/btc.svg",
  "/icons/markets/eth.svg",
  "/icons/markets/usdt.svg",
  "/icons/markets/trx.svg",
  "/icons/markets/sol.svg",
  "/icons/markets/bnb.svg",
  "/icons/markets/xrp.svg",
  "/icons/markets/doge.svg",
  "/icons/markets/ada.svg",
  "/icons/markets/ltc.svg",
  "/icons/markets/dot.svg",
  "/icons/markets/ton.svg",
  "/icons/markets/plume.svg",
  "/icons/markets/gold.svg",
  "/icons/markets/silver.svg",
  "/icons/markets/copper.svg",
  "/icons/markets/usd.svg",
  "/icons/markets/eur.svg",
  "/icons/markets/gbp.svg",
  "/icons/markets/aed.svg",
  "/icons/markets/try.svg",
  "/icons/markets/chf.svg",
  "/icons/markets/cny.svg",
  "/icons/markets/fund.svg",
  "/icons/markets/stock.svg",
  "/icons/markets/currency.svg",
  "/platform/dastpor/charts.js",
  "/platform/shared/popover.js",
  "/icons/demdast-mark.svg",
  "/icons/demdast-mark.png",
  "/platform/shared/glass-workspace.css",
  "/platform/damedast/bookmarks.js",
  "/platform/damedast/controller.js",
  "/platform/sarosamoon/task-panel.js",
  "/platform/sarosamoon/goals.js",
  "/platform/sarosamoon/routines.js",
  "/platform/damedast/widgets.js",
  "/platform/damedast/weather.js",
  "/platform/dastpor/widgets.js",
  "/platform/dastpor/icons.js",
  "/platform/dastpor/dashboard.js",
  "/platform/dastpor/dashboard.css",
  "/platform/sarosamoon/widgets.js",
  "/platform/sarzaboon/widgets.js",
  "/platform/shared/application-switcher.js",
  "/platform/shared/design-system.css",
  "/platform/shared/layout.js",
  "/platform/shared/platform.js",
  "/platform/shared/text.js",
  "/platform/shared/widgets.js",
  "/platform/shared/workspace.js",

  "/asset-purchase.js",
  "/asset-categories.js",
  "/context-help.js",
  "/fonts/iransansx-variable.woff2",
  "/locked-assets.js",
  "/market-request.js",
  "/collection-ui.js", "/collections.css",
  "/asset-import.js", "/asset-import-ui.js",
  "/notification-preferences.js", "/ui-icons.js",
  "/dashboard-layout.js", "/dashboard-settings-ui.js", "/dashboard-layout.css",
  "/themes.js", "/themes.css",
  "/weekly-agenda.js", "/weekly-agenda-ui.js",
  "/exercise.js", "/exercise-ui.js", "/exercise-clock.js",
  "/learning-week.js", "/learning-week-controller.js",
  "/development.js", "/development-ui.js", "/development-resources.js", "/development.css",
  "/language-calendar.js", "/text-direction.js", "/lesson-annotations.js", "/language-model.js", "/language-ui.js", "/language-controller.js", "/language-markdown.js", "/vendor/markdown.js", "/language.css",
  "/account-card-number.js",
  "/account-cards.css",
  "/page-toolbar.js",
  "/keep-preferences.js",
  "/keep-notes.js", "/keep-view.js", "/keep-model.js", "/keep-notes.css", "/fonts/vazirmatn.woff2",
  "/desk-dog.js",
  "/desk-pet.js",
  "/desk-pet-renderer.js",
  "/desk-pet-ui.js",
  "/desk-pet.css",
  "/notebook.js",
  "/productivity.js",
  "/productivity-ui.js",
  "/productivity.css",
  "/note-blocks.js",
  "/installment-payment.js",
  "/clip-inbox.js",
  "/extension/shared/clips.js",
  "/whiteboard/model.mjs",
  "/whiteboard/storage.mjs",
  "/whiteboard/recovery.mjs",
  "/desk-home-ui.js",
  "/google-services.js",
  "/desk-home.css",
  "/note-page.js",
  "/note-page.css",
  "/desk-tools.js",
  "/desk-tools.css",
  "/desk-tool-ui.js",
  "/desk-tool-controller.js",
  "/",
  "/index.html",
  "/styles.css",
  "/ui-polish.css",
  "/interaction.css",
  "/select-sheet.js",
  "/transaction-board.js",
  "/nav-pins.js",
  "/holiday-data.js",
  "/privacy.js",
  "/calendar-editor-ui.js",
  "/app.js",
  "/feedback.js",
  "/account-scope.js",
  "/profile-menu.js", "/page-views.js",
  "/store.js",
  "/legacy-storage.js",
  "/finance.js",
  "/i18n.js",
  "/ui.js",
  "/appearance.js",
  "/connected.css",
  "/planning.css",
  "/experience.css",
  "/creative.css",
  "/workbench.css",
  "/workbench.js", "/desk-markets.js",
  "/workbench-ui.js",
  "/workbench-controller.js",
  "/drawing.js",
  "/floating-shell.css",
  "/floating-shell.js",
  "/planner.js",
  "/planner-ui.js",
  "/create-menu.js",
  "/planner-controller.js",
  "/planner.css",
  "/preferences.js",
  "/holidays.js",
  "/settings-ui.js",
  "/backup.js",
  "/pdf-store.js",
  "/update.js",
  "/assets.js", "/asset-dashboard.js", "/asset-dashboard-ui.js",
  "/assets-ui.js",
  "/number-inputs.js",
  "/market-catalog.js",
  "/navigation.js", "/finance-collections.js", "/asset-types.js",
  "/organizer.js",
  "/organizer-ui.js",
  "/calendar.js",
  "/date-picker.js",
  "/date-picker.css",
  "/planning.js",
  "/planning-ui.js", "/fixed-expense-schedule.js", "/payment-filters.js", "/persian-date-filter.js",
  "/suggestions-ui.js",
  "/backtest.js",
  "/extension/shared/extract.js",
  "/connected-ui.js",
  "/connected-store.js",
  "/extension/shared/portfolio.js",
  "/extension/shared/view.js",
  "/manifest.webmanifest",
  "/icons/logo.png",
  "/icons/icon-32.png",
  "/icons/favicon.ico",
  "/icons/apple-touch-icon.png",
  "/icons/icon.svg",
  "/icons/icon-192.png",
  "/icons/icon-512.png",
  "/icons/maskable-512.png",
  "/fonts/vazir.woff2",
  "/fonts/vazir-bold.woff2",
  "/fonts/manrope.woff2",
  "/fonts/manrope-bold.woff2",
];
self.addEventListener("install", event => event.waitUntil((async () => {
  const cache = await caches.open(CACHE);
  await cache.addAll(SHELL);
  await self.skipWaiting();
})()));
self.addEventListener("activate", (event) =>
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((k) => (k.startsWith("damedast-shell-") || k.startsWith("poolo-shell-")) && k !== CACHE)
            .map((k) => caches.delete(k)),
        ),
      )
      .then(() => self.clients.claim()),
  ),
);
self.addEventListener("fetch", (event) => {
  const url = new URL(event.request.url);
  if (
    event.request.method !== "GET" ||
    url.origin !== self.location.origin ||
    url.pathname.startsWith("/api/") ||
    url.pathname.startsWith("/hubs/") ||
    url.pathname.startsWith("/auth/") ||
    url.pathname === "/admin" || url.pathname.startsWith("/admin/") ||
    url.pathname.startsWith("/signin-google") ||
    url.pathname === "/health"
  )
    return;
  if (event.request.mode === "navigate") {
    event.respondWith(
      fetch(event.request).catch(() => caches.match("/index.html")),
    );
    return;
  }
  if (!SHELL.includes(url.pathname) && !FINANCE_ICONS.has(url.pathname)) return;
  event.respondWith((async () => {
    const cached = await caches.match(event.request, { ignoreSearch: true });
    if (cached) return cached;
    const response = await fetch(event.request);
    if (response.ok && !url.pathname.endsWith("/sw.js") && !url.pathname.endsWith("/update.js")) {
      const cache = await caches.open(CACHE);
      await cache.put(event.request, response.clone());
    }
    return response;
  })());
});
const notificationSettingsCache = "damedast-notification-settings";
const notificationSettingsUrl = new URL("/__notification-preferences", self.location.origin).href;
self.addEventListener("message", event => {
  if (event.data?.type !== "notification-preferences" || !Array.isArray(event.data.kinds)) return;
  const known = ["reminders", "tasks", "installments", "goals", "checks"];
  const kinds = known.filter(kind => event.data.kinds.includes(kind));
  event.waitUntil(caches.open(notificationSettingsCache).then(cache => cache.put(notificationSettingsUrl, new Response(JSON.stringify(kinds)))));
});
async function showEnabledNotification(data) {
  try {
    const cache = await caches.open(notificationSettingsCache), saved = await cache.match(notificationSettingsUrl);
    const kinds = saved ? await saved.json() : null;
    const kind = data.tag?.startsWith("damdast-personal-") ? "reminders" : "installments";
    if (Array.isArray(kinds) && !kinds.includes(kind)) return;
  } catch {}
  return self.registration.showNotification(data.title, {
    body: data.body, lang: data.lang || "en", dir: data.dir === "rtl" ? "rtl" : "ltr",
    icon: "/icons/icon-192.png", badge: "/icons/icon-192.png", tag: data.tag,
    data: { url: ["/#connected", "/#organizer", "/#reminders", "/sarosamoon#routines", "/sarosamoon#tasks"].includes(data.url) ? data.url : "/#installments" },
  });
}
self.addEventListener("push", (event) => {
  let data = {
    title: "DameDast",
    body: "Review your installments.",
    url: "/#installments",
    tag: "damedast-installments",
  };
  try {
    data = { ...data, ...event.data.json() };
  } catch {}
  event.waitUntil(showEnabledNotification(data));
});
self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const target = ["/#connected", "/#organizer", "/#reminders", "/sarosamoon#routines", "/sarosamoon#tasks"].includes(
    event.notification.data?.url,
  )
    ? event.notification.data.url
    : "/#installments";
  event.waitUntil(
    self.clients
      .matchAll({ type: "window", includeUncontrolled: true })
      .then(async (clients) => {
        const existing = clients.find(
          (client) => new URL(client.url).origin === self.location.origin,
        );
        if (existing) {
          await existing.navigate(target);
          return existing.focus();
        }
        return self.clients.openWindow(target);
      }),
  );
});
