# Companion workspaces

Each companion starts with six independent widgets on a 15-column, 10-row board. Three compact summaries sit above a wide working area and a taller supporting column. Widget surfaces, fonts and controls use the main workspace tokens. On narrow screens the board becomes a scrollable two-column or single-column view.

- DastPor: net worth, monthly income, monthly expenses, yearly balance, recent transactions and accounts.
- DastBeKar: today, daily progress, habits, tasks, notes and goals.
- SarZaboon: learning progress, flashcards, study activity, today's words, grammar and the Google Translate launcher.

Server definitions provide the same sizes and positions as `platform/shared/companion-presets.js`. Cached catalogs adopt this preset without changing product keys or record storage. Only exact, recognized revision-zero defaults with no configuration are replaced automatically. Modified titles, chart choices, sizes, positions and revisions prevent migration. Retained widget keys keep their instance IDs, preserving per-instance drafts and preferences. The previous board is backed up locally under `:before-companion-defaults-v2`; authenticated writes use the existing revision check.

Empty cards use actual zero values or clear onboarding links. Production does not create sample records or pretend that an inline translation service is connected. The translation widget opens Google Translate with the user's chosen languages and text.

Run the unit coverage with `node --test tests/companion-workspaces.test.mjs`. `tests/e2e/companion-workspaces.mjs` renders the actual widget components, shared styles and dock with explicitly synthetic records from `tests/fixtures/companion-workspace.js`. It checks populated and empty boards at desktop and mobile sizes, plus theme changes. Set `DAMEDAST_CHROMIUM` to a local Chromium executable when needed; set `DAMEDAST_SCREENSHOTS` to an output directory to capture all three light-theme boards. No application server or user account is used by this isolated UI test.
