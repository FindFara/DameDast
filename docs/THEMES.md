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

The two themes have identical structure. DastPor's desktop overview has recent activities on the left, financial summaries/charts in the center and outline navigation on the right. Its eight original illustrations appear only in a square-card RTL carousel. Overflow uses native scrolling with glass chevrons over both edges: left reveals later sections and right returns to earlier sections. Each chevron and its edge fade appears only when there are hidden cards in that direction; neither adds another card. The avatar is the final navigation item and opens `/dastpor#profile` in the content area. A separate Settings item opens `/dastpor#settings` inline, with Account first. Its right sidebar shows Account, Appearance, Notifications, Backups and Data and devices; each section has a direct `#settings/SECTION` route. The sidebar frame stays mounted, preserving focus and the scroll position for each menu context. These pages do not open workspace popovers or settings dialogs. In the finance menu, Settings and the single return-to-workspace action share a General group, with the avatar last. Inside Settings, the workspace return and avatar are hidden; a single footer action labeled “Back” returns to the finance overview. The navigation scrolls independently with a thin scrollbar. DastPor, SarOSamoon and SarZaboon share `module-navigation.js`, `module-config.js`, `module-settings.js` and `module-navigation.css`. SarOSamoon and SarZaboon retain their widget overview and show Add widget / Edit layout controls above it. Their inline settings expose only the relevant preferences and backup actions. The retired Planner alias still resolves to Notes for saved links, without a duplicate navigation entry. Legacy `#home` links resolve to the widget overview. On mobile, the rightmost dock control is the text “منو” / “Menu”, without a hamburger icon. It opens the complete desktop navigation from the physical right edge, with a blurred backdrop, independently scrolling sections and a fixed account footer. Settings replaces its categories and shows only a final “بازگشت” / “Back” action. The drawer supports Escape, backdrop dismissal and focus return in both reading directions.

The module homepage (`/dastpor`) and editable widget workspace (`/dastpor#workspace`) remain separate. The balance summary has three independent cards: total balance above monthly income and monthly expenses. All three use the same opaque blue gradient and white foreground, without glass blur or artwork. Monthly figures aggregate existing income/expense transactions, excluding internal transfers. Charts use existing financial records and integer aggregation, exclude deleted records, and never count transfers as income or expense. Installment payments use their linked transactions once. Privacy removes monetary chart shapes, titles and data tables as well as visible totals.

Persian RTL, English LTR, keyboard focus and accessible chart data tables are supported. Opaque surfaces replace glass when blur is unsupported or transparency is reduced. Reduced motion disables animated transitions and smooth scrolling. Saved widget IDs, coordinates, sizes and record metadata are preserved. Investment and collection summary cards use a lightly saturated sky-blue glass gradient, a frosted white border and dark blue text in both themes. The four supplied investment images remain as a faint decorative texture, with shared semantic colors for positive and negative figures. Widget artwork pickers remain retired.

The main DameDast workspace uses a comfortable projection on laptop viewports 1100–1599 CSS pixels wide and at most 1000 pixels high. It targets 84-pixel square grid cells (with the existing minimum of 15 columns), increases small labels and allows vertical scrolling inside the board. The document and dock stay fixed and no horizontal scrolling is introduced. Larger monitors retain the adaptive grid. Projection never writes widget coordinates, dimensions, IDs or configuration; returning to a larger viewport restores the saved layout. Unplaced widgets remain accessible from an explicit control.

## Validation

```sh
npm test
npm run test:blue-glass
npm run test:fixed-workspace
dotnet build DameDast.slnx -c Release
dotnet test DameDast.slnx -c Release --no-build
```

Browser suites accept `DAMEDAST_UI_URL` and `DAMEDAST_CHROMIUM`. The backend tests require a disposable PostgreSQL server as documented in `DEVELOPMENT.md`.
