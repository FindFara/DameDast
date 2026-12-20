# Glass workspace

The modular workspace now uses the entire viewport beside a fixed right rail. Desktop geometry is a 64 px rail, 24 px right offset, 24 px clear gap, 24 px left margin and 32 px top spacing. At 1920 px, 1784 px is available for widgets. Below 1280 px the visual grid reflows to six columns; below 900 px it stacks and navigation moves to the bottom. Saved logical positions are preserved through responsive reflow.

## Appearance

Dark Glass and Light Glass are available alongside the existing palettes. System is a persistent preference, resolves to the appropriate glass palette, and responds to device changes without rebuilding widget forms. The Reduce transparency setting persists separately. Unsupported blur and reduced-transparency media preferences use opaque surfaces. Existing palettes and preferences remain valid.

The reference-inspired backdrop is implemented with bundled CSS gradients; it requires no third-party images or services. Widget surfaces, forms, dialogs and text use matching light/dark tokens. The workspace omits promotional headers and redundant descriptions; short labels and important status/error information remain.

## Widgets and persistence

The general widget picker includes clock/weather status, Persian calendar/date conversion, Google web search, unrestricted bookmark tiles, tool shortcuts, configurable banking/game shortcuts, public market prices and a translator launcher. Bookmarks use the existing record persistence and validation; order and tool drafts are account-scoped browser preferences. Titles and URLs are escaped, and web destinations accept only HTTP(S).

Tasks and notes remain in SarOSamoon and use the existing records, checklist/calendar actions and commit flow. Note privacy removes content from rendered markup until revealed. Drafts are stored per account and widget instance. Disabling a module does not expose its private data to general widgets.

New/reset layouts use a reference-inspired preset for the general desk and dense first-fit placement for other products. Wide desktop edge tracks provide 280 px and 320 px side columns, with a flexible middle. Drag calculations follow actual track widths so resizing stays accurate across unequal columns. Existing layout IDs, revisions and positions are retained. The existing collision validation, drag/resize controls and keyboard-accessible settings remain authoritative. Pointer layout editing below 1280 px opens position/size controls because the responsive grid no longer directly represents the logical twelve-column coordinates.

## Service limitations

Weather has a deliberate unavailable state until a provider is configured. The translator keeps the entered text/language choices and opens an explicitly labeled external translation page; it does not fabricate an inline translation. Browser bookmark import remains unavailable outside a supporting extension. Banking/game destinations are configured in each shortcut group's settings; unconfigured tiles are disabled. Prices use the existing public quote snapshot and delayed/unavailable states.

## Validation

Run the repository's existing checks plus the browser suites:

```sh
npm test
DAMEDAST_UI_URL=http://127.0.0.1:5000 npm run test:glass
DAMEDAST_UI_URL=http://127.0.0.1:5000 npm run test:platform
```

The CI workspace browser job starts PostgreSQL and the ASP.NET application, installs Chromium, and executes the suites. The glass suite checks 1920, 1440, 1024 and 390 px layouts, both glass themes, system theme changes without draft loss, bookmark validation/persistence, note privacy/save and saved widget geometry.
