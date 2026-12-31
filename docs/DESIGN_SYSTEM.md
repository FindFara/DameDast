# Shared design system

All DameDast products use Blue Glass Light and Blue Glass Dark. Their layout, typography, spacing, surfaces and controls are shared; modules do not own independent color palettes.

See [Blue Glass tokens, theme persistence and accessibility](THEMES.md) for the complete contract. The authoritative files are `platform/shared/tokens.css` and `platform/shared/components.css` under `src/DameDast.Web/wwwroot`. Product and workspace layout files consume these variables. Persian and English preferences control typography, direction and digit style.

`platform/shared/responsive-scale.css` defines the desktop scale for the four products and their internal pages. The shared shell uses CSS `zoom` so the browser recalculates layout. Viewport widths of 1024, 1440, 1600 and 1920 CSS pixels start the 63.75%, 72.25%, 76.5% and 85% bands after applying the 15% desktop reduction to the base scale. Narrow and touch-only layouts use their existing dimensions. Use the viewport tokens for surfaces intended to fill the screen and `layoutScale` or `layoutRect` when converting viewport measurements into layout coordinates. Widget positions and spans remain in grid units.

Run `node tests/e2e/responsive-scaling.mjs` with the host running to check responsive layouts and interactions.

Use outline icons for navigation and shared glass primitives for panels, forms, tables, notifications, popovers and dialogs. Semantic status colors and financial chart series come from shared tokens. The eight existing DastPor illustrations are reserved for the overview shortcut carousel.

Widget geometry, collisions, drag-and-drop, resizing and saved positions remain controlled by the existing workspace engine. Opening a module and adding its widgets remain separate actions. Native dialogs provide keyboard focus containment; hidden financial amounts are also removed from chart titles and accessible data tables.
