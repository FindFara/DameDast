# Blue Glass design system

DameDast has exactly two themes: **Blue Glass Light** (`light-glass`) and **Blue Glass Dark** (`dark-glass`). The workspace, DastPor, SarOSamoon, SarZaboon, public introduction, administration and extension use the same semantic tokens. Products do not define separate palettes.

| Token family | Purpose |
| --- | --- |
| `--bg`, `--bg-secondary`, `--background-image` | Blue page backgrounds and illumination |
| `--surface`, `--surface-raised`, `--surface-nested`, `--surface-solid` | Glass panels, dialogs, nested controls and opaque fallback |
| `--ink`, `--muted`, `--faint`, `--accent-ink` | Text and accessible links |
| `--accent`, `--action`, `--on-accent`, `--accent-gradient` | Controls, selection and balance cards |
| `--border`, `--glass-border`, `--shadow`, `--shadow-raised`, `--blur` | Borders, depth and frost |
| `--hover`, `--selected`, `--focus-ring`, `--disabled-opacity` | Interaction states |
| `--positive`, `--negative`, `--warning-*` | Semantic status colors |
| `--chart-income`, `--chart-expense`, `--chart-1` … `--chart-6` | Financial series and categories |
| `--radius-*`, `--space-*`, `--font-*`, `--text-*`, `--line-height` | Shape, spacing and typography |

The authoritative palette is `wwwroot/platform/shared/tokens.css`. `components.css` provides reusable glass primitives. `design-system.css` and `glass-workspace.css` contain component layouts and widget interaction styling, consuming the shared tokens. Existing `--platform-*` and `--glass-*` names refer to the same tokens; they do not define additional palettes. New modules and widgets must consume these tokens instead of adding theme-dependent literals.

## Preference lifecycle

The blocking `appearance.js` script runs before styles on every entry point. The `damdast-theme` storage key is shared across application routes. Missing and unsupported stored values become `light-glass`; this updates only the theme key. Existing valid glass selections survive upgrades. No OS-driven option or obsolete palette aliases remain. Disabled storage still produces the light theme before paint.

The runtime registry in `themes.js` and the two-choice appearance form use the same identifiers. Selection takes effect on Save. Storage events propagate changes between open application tabs. The public introduction uses the same setting. Extension pages share their extension-origin preference and use the same registry and bootstrap. Browser security isolates the extension origin from the connected web application; no cross-origin preference or financial data is read automatically.

Extension packaging copies canonical tokens, primitives, registry and bootstrap into the ZIP and rewrites relative references. There is no second hand-maintained extension palette.

## Layout and accessibility

The two themes have identical structure. DastPor's desktop overview has recent activities on the left, financial summaries/charts in the center and outline navigation on the right. Its eight original illustrations appear only in a square-card RTL carousel. Overflow uses native scrolling and a glass chevron over the faded left edge; it does not add another card. The avatar is the final navigation item and opens `/dastpor#profile` in the content area. A separate Settings item opens `/dastpor#settings` inline, with Account first. Its right sidebar shows Account, Appearance, Notifications, Backups and Data and devices; each section has a direct `#settings/SECTION` route. The sidebar frame stays mounted, preserving focus and the scroll position for each menu context. These pages do not open workspace popovers or settings dialogs. In the finance menu, Settings and the single return-to-workspace action share a General group, with the avatar last. Inside Settings, the workspace return and avatar are hidden; a single footer action labeled “Back” returns to the finance overview. The navigation scrolls independently with a thin scrollbar. On mobile, navigation moves to a dock and a dialog provides all destinations.

The module homepage (`/dastpor`) and editable widget workspace (`/dastpor#workspace`) remain separate. Charts use existing financial records and integer aggregation, exclude deleted records, and never count transfers as income or expense. Installment payments use their linked transactions once. Privacy removes monetary chart shapes, titles and data tables as well as visible totals.

Persian RTL, English LTR, keyboard focus and accessible chart data tables are supported. Opaque surfaces replace glass when blur is unsupported or transparency is reduced. Reduced motion disables animated transitions and smooth scrolling. Saved widget IDs, coordinates, sizes and record metadata are preserved. Financial summary cards retain the four supplied investment backgrounds, with shared foreground and overlay tokens for contrast. Widget artwork pickers remain retired.

## Validation

```sh
npm test
npm run test:blue-glass
npm run test:fixed-workspace
dotnet build DameDast.slnx -c Release
dotnet test DameDast.slnx -c Release --no-build
```

Browser suites accept `DAMEDAST_UI_URL` and `DAMEDAST_CHROMIUM`. The backend tests require a disposable PostgreSQL server as documented in `DEVELOPMENT.md`.
