DemDast Workspace UI Implementation Prompt

Full-width layout, Dark Glass, and Light Glass

1. OBJECTIVE AND REFERENCE INTERPRETATION

Implement the DemDast workspace UI using the six supplied reference screenshots. Preserve their visual language: a wallpaper-based dashboard, a slim right navigation rail, translucent widget cards, compact controls, search, shortcut tiles, calendar, tasks, notes, prices, translator, and grouped service shortcuts.

The intentional change from the references is workspace width: use the entire available viewport area beside the navigation rail. Do not reproduce the narrow centered content island or the large unusable margins visible in the screenshots.

The following sizes are proposed implementation measurements derived from the references, not verified pixel measurements of the original application. Use them as the target specification.

This prompt is English. The implemented product remains Persian-first and RTL. Put interface copy into localization resources; translate the semantic English labels below into natural Persian. Keep URLs, Latin service names, and numerical market values directionally isolated.

Implement this within the existing DemDast project. Inspect its conventions and reuse its design system, components, routing, and state patterns. Preserve existing behavior and unrelated user changes. Do not rebuild the application's architecture solely for this screen.

2. FULL-WIDTH WORKSPACE

Desktop dimensions:

- Navigation rail width: 64 px.

- Rail offset from the physical right edge: 24 px.

- Rail offset from the top and bottom: 32 px.

- Clear separation between the rail and the workspace: 24 px.

- Workspace offset from the physical left edge: 24 px.

- Workspace top spacing: 32 px.

- Gap between widgets: 16 px.

- Typical internal element spacing: 8–12 px.

At 1920 px viewport width, the usable workspace width is approximately 1784 px: 1920 minus 24 px left margin, 24 px right margin, 64 px rail, and 24 px separation.

Use RTL logical properties deliberately:

- Rail: fixed positioning; inset-inline-start: 24px; inset-block: 32px; inline-size: 64px.

- Workspace: margin-inline-start: 112px; margin-inline-end: 24px; padding-block: 32px; min-inline-size: 0.

- Since the document is RTL, inline-start is physically right.

- Do not add a second horizontal padding layer that accidentally doubles the rail separation.

Requirements:

- Use full viewport width and at least full viewport height, preferably dynamic viewport units.

- Do not add a fixed maximum width, centered container, or automatic horizontal margins to the main workspace.

- Enable vertical document scrolling as widgets extend beyond the viewport.

- Never clip lower widgets to a fixed screen height.

- Prevent horizontal document scrolling at every breakpoint.

- Allow widgets throughout the entire available area, including spaces below and beside the initial composition.

- Do not stretch every card vertically just to fill the screen. Free space must remain available for more widgets.

- Keep the navigation rail outside the widget placement area.

Initial wide-desktop composition, physically from left to right:

1) A 280 px stack containing time/weather/events and calendar.

2) A flexible middle area containing search, bookmarks, and grouped shortcuts.

3) A 320 px task/notes widget.

An initial three-track preset may use grid-template-columns: 280px minmax(0, 1fr) 320px with a 16 px gap. Explicitly assign physical placement in RTL. At 1920 px, the flexible track is approximately 1152 px wide; at 1440 px, approximately 672 px.

This is an initial preset, not three permanently restricted lanes. Use a collision-aware dashboard grid or the project's existing equivalent. Widgets must be movable and resizable across the entire workspace. Prices, translator, grouped tools, and future widgets may occupy any suitable free position. On narrow screens, change the layout rather than violating widget minimum widths.

3. DARK GLASS AND LIGHT GLASS THEMES

Implement two complete appearances:

- Dark Glass: dark blue/charcoal translucent surfaces over a dark wallpaper, close to the references.

- Light Glass: frosted white translucent surfaces over a light or softly colored wallpaper, with dark readable text.

Offer Dark, Light, and System appearance options. System follows the operating system preference. Persist an explicit choice and apply it before the first painted frame to avoid flashing the wrong theme. Theme changes must preserve widget positions, sizes, content, drafts, and interaction state.

Design Light Glass intentionally. Do not implement it by simply inverting colors.

Theme tokens, Dark Glass:

- Base canvas: #07111F.

- Main glass surface: rgba(8,18,30,0.72).

- Strong surface: rgba(12,21,35,0.94).

- Nested surface: rgba(255,255,255,0.04).

- Hover surface: rgba(255,255,255,0.08).

- Main text: #F5F7FC.

- Secondary and placeholder text: #A5ADBC.

- Subtle border: rgba(255,255,255,0.10).

- Glass highlight: rgba(255,255,255,0.14).

- Primary action: #4276FF.

- Primary action text: #FFFFFF.

- Notes accent: #FFD21C, with #172033 text.

- Danger and negative values: #FF7095.

- Success and positive values: #61D9AA.

- Focus outline: #9AB8FF.

- Card shadow: 0 8px 24px rgba(0,0,0,0.18).

Theme tokens, Light Glass:

- Base canvas: #EEF2F8.

- Main glass surface: rgba(255,255,255,0.76).

- Strong surface: rgba(255,255,255,0.94).

- Nested surface: rgba(255,255,255,0.50).

- Hover surface: rgba(15,23,42,0.05).

- Main text: #172033.

- Secondary text: #526078.

- Placeholder text: #657188.

- Subtle border: rgba(15,23,42,0.14).

- Glass highlight: rgba(255,255,255,0.86).

- Primary action: #315FE6.

- Primary action text: #FFFFFF.

- Notes accent: #F4C51B, with #172033 text.

- Danger and negative values: #B4234D.

- Success and positive values: #08764F.

- Focus outline: #244EC4.

- Card shadow: 0 8px 24px rgba(31,45,75,0.10).

Treat these as starting tokens. Verify actual contrast after compositing against the wallpaper and increase surface opacity when needed. Use strong surfaces for fields and menus when transparency compromises readability.

Glass rendering:

- Standard backdrop blur: 16 px. Optional saturation: 125%.

- Main widget radius: 16 px.

- Dialog radius: 18 px.

- Input radius: 12 px.

- Search input radius: 26 px.

- Pill controls: fully rounded.

- Use thin borders and a subtle top-edge highlight.

- Avoid heavy glow, bevels, thick outlines, or blur that removes all wallpaper detail.

- Dark wallpaper: deep blue, soft abstract shapes, and a restrained warm highlight.

- Light wallpaper: pale blue, cool gray, and gentle warm highlights with low visual noise.

- Wallpaper fills the viewport using cover, without tiling, independently of scrolling content.

- Use a theme-aware wallpaper scrim when necessary.

- Do not use random text shadows as a substitute for readable surfaces.

- If backdrop-filter is unsupported, fall back to higher-opacity surfaces.

- Honor reduced-transparency preferences where available and provide an app setting for opaque surfaces.

- Limit expensive backdrop-filter layers; do not blur every nested button and tile.

- Standard transitions: 150–200 ms. Respect reduced-motion preferences.

4. TYPOGRAPHY, DIRECTION, AND SHARED COMPONENTS

- Font: existing Persian font or Vazirmatn.

- Body: 14 px.

- Widget title: 16 px, weight 600–700.

- Secondary description: 12 px.

- Tile label: 12 px.

- Standard icon: 20–22 px.

- Small icon: 16 px.

- Use comfortable Persian line height, approximately 1.6 for prose and a tighter fit for single-line controls.

- Keep icon style consistent. Brand logos retain their colors in both themes.

- Use logical CSS properties for layout.

- Isolate LTR URLs, prices, percentages, and Latin service names.

- Localize Persian date/time digits according to app settings.

- Prefer tabular numerals for clocks and prices.

All interactive controls need visible keyboard focus, accessible names, and keyboard operation. Hover cannot be the only way to expose an essential action. Touch hit areas must be at least 44 by 44 px even where visible icons are smaller.

Check normal text contrast at 4.5:1 or better and relevant large text/UI elements at 3:1 or better. Communicate state with more than color alone.

Use the project's overlay system or a consistent order, for example: content 0; rail 20; popovers 40; backdrop 100; dialogs 110; notifications 120.

5. RIGHT NAVIGATION RAIL

Dimensions:

- Width: 64 px.

- Height: viewport height minus 64 px.

- Outer radius: 18 px.

- Top logo: 32 by 32 px.

- Button hit area: 44 by 44 px.

- Icon: 22 px.

- Adjacent button gap: 8 px.

- Bottom avatar: 36 by 36 px.

Structure:

- Top: DemDast logo, followed by a subtle separator.

- Below logo: Add Widget with a plus or sparkle icon.

- Middle: Home, widget collection, and enabled module navigation.

- Bottom: synchronization status, then user avatar and account menu.

Use flexible spacing between groups. Prevent overlapping controls on short desktop viewports; allow the appropriate rail region to scroll if necessary.

Active navigation uses a clear accent/foreground and gentle rounded background. Inactive icons use secondary text color. Tooltips appear on the physical left of the desktop rail and are available on keyboard focus.

Use the existing module names:

- Dast-Por: finance.

- Sar-o-Saman: tasks, habits, notes, and routines.

- Sarzaboon: language learning.

- General: general-purpose widgets.

Keep one shared workspace. Respect enabled modules and existing access boundaries. General widgets must not read other modules' private data.

Put Dark, Light, and System appearance choices in account/settings, with an optional reduced-transparency setting.

6. SEARCH WIDGET

Dimensions:

- Outer card height: 84 px.

- Internal padding: 12 px.

- Search field height: 52 px.

- Field radius: 26 px.

- Visible primary search circle: 36 by 36 px.

- Supporting icons: 20 px.

Search fills the width of its assigned region and expands on wide screens.

- Put the localized placeholder meaning “Search Google” on the right.

- Put microphone and image-search controls at the left of the field near the circular blue search button.

- Use a subtle field border and a nested surface distinct from the card.

- Enter and the primary button submit the query.

- Keep empty submission inert and provide loading/disabled states where needed.

- Show unsupported voice/image features as unavailable rather than deceptively interactive.

- In Light Glass, use a pale field with dark text and a visible border; preserve the blue primary button.

7. BOOKMARK AND SHORTCUT GRID

Dimensions:

- Base tile: approximately 84 by 84 px.

- Typical flexible tile width: 84–112 px.

- Gap: 10–12 px.

- Radius: 16 px.

- Service logo: 32–36 px.

- Label: 12 px.

- Add symbol: 30 px.

- Put the logo in the upper portion and the label below.

- Truncate long labels on one line and expose the full title accessibly.

- The Add tile contains a centered plus.

- Increase column count as available width grows. Do not hard-code six columns.

- A starting grid is repeat(auto-fill, minmax(84px, 1fr)); derive a suitable minimum from available width so proportions remain compact.

- Keep tile height around 84 px. Do not create giant empty tiles to occupy width.

- Hover slightly lifts the surface and strengthens the border; focus has a distinct outline.

- Provide Edit, Delete, and Move through a context menu.

- Support reordering and persist the order.

- Use transparent-friendly brand assets. Give unsuitable logos a small neutral backing instead of inverting them.

Initial examples may include DemDast, Telegram, and other familiar services from the screenshots. Keep shortcut title, icon, and destination configurable.

8. ADD BOOKMARK DIALOG

Dimensions:

- Width: 490 px.

- Maximum width: viewport width minus 32 px.

- Maximum height: dynamic viewport height minus 48 px.

- Padding: 16 px.

- Radius: 18 px.

- Header: about 36 px high.

- Preview area: 160 px high.

- Icon preview frame: 112 by 112 px.

- Inputs: 48 px high.

- Submit button: 48 px high.

- Suggested-service tiles: about 64 by 64 px.

- Suggestions gap: 10 px.

- Suggestions viewport: about 120 px high with internal scrolling.

Center the dialog above the dashboard. Use an appropriately dimmed theme-aware backdrop with roughly 4 px blur. Use the strong surface token inside the dialog.

Content order:

1) Centered Add Bookmark title; close button on the physical left.

2) Large preview area with a centered globe fallback.

3) Blue-accent browser bookmark import row with an arrow.

4) Labeled bookmark-name field.

5) Labeled URL field.

6) Suggested websites heading.

7) Scrollable suggested-service grid.

8) Full-width Add Bookmark button.

Behavior:

- Name follows the interface direction; URL uses LTR.

- Selecting a suggestion fills suitable name, URL, and icon values.

- Disable submit until required fields are valid.

- Show localized inline errors beside the relevant field.

- Support safe web URL schemes for stored/opened bookmarks.

- Enable browser import only where real platform support exists; otherwise show a clear unavailable state.

- Scroll dialog content on short screens while keeping the title and submit action accessible.

- Trap focus, close on Escape, and restore focus to the opener.

- Follow project conventions for backdrop clicks.

9. CLOCK, WEATHER, AND EVENTS

Dimensions:

- Initial width: 280 px.

- Approximate height: 276 px.

- Upper two-column area: 144 px high.

- Lower events area: 132 px high.

- Clock: 30–32 px.

- Temperature: 28 px.

- Weather icon: 40 px.

- Main date: 13 px.

- Visible small pill height: 26 px.

Upper right: large time, weekday, Persian date, and smaller secondary calendar dates.

Upper left: weather icon, temperature, brief conditions/advice, and daily minimum/maximum.

Separate the columns with a fine vertical rule. Separate the lower area with a fine horizontal rule.

Lower area: a small friendly decorative illustration and a compact daily-events list. Keep the calm, compact composition of the reference. Decorative artwork should not create screen-reader noise.

Use real current date/time in the configured application timezone, not screenshot dates. Keep weather location explicit when known. Show deliberate loading, unavailable, and empty-event states rather than fabricated live information. Optional timer or prayer-time controls are interactive only when implemented.

10. CALENDAR WIDGET

Dimensions:

- Initial width: 280 px.

- Approximate height: 360 px; allow growth when needed.

- Internal padding: 16 px.

- Header: 40 px high.

- Date row: 32 px high.

- Visible day circle: 26–28 px diameter.

- Visible Today button: 72 by 32 px.

- Footer strip: 36 px high.

- Center the Persian month and year.

- Put previous/next arrows on opposite sides.

- Show smaller Gregorian and lunar month labels underneath where supported.

- Use seven columns, with the Persian week starting on Saturday.

- Show Fridays and verified holidays with danger-colored labels and faint tinted backgrounds.

- Distinguish today, selected day, and keyboard focus.

- Put a blue Today pill below the date grid.

- Footer actions: Google Calendar and Date Conversion, separated by a thin divider.

- Calculate month start, day count, and row count using actual date logic.

- Accommodate six-week months without clipping the footer.

- Keep day circles compact while providing appropriate keyboard and touch targets.

- Reflect connected/unavailable status accurately for calendar integration actions.

11. TASKS AND NOTES WIDGET

Dimensions:

- Initial width: 320 px.

- Minimum desktop width: 280 px.

- Initial height: 640 px.

- Minimum resizable desktop height: 400 px.

- Internal padding: 14 px.

- Visible tab height: 36 px.

- Visible toolbar button: 28 px.

- New-task composer: at least 84 px high.

- Task row: at least 44 px high.

- Visible checkbox: 20 px.

- Empty-state icon: approximately 56 px.

Top tabs are rounded pills: Tasks and Notes. Active Tasks uses blue. Active Notes uses yellow with dark text in both themes.

Tasks:

- Below the tabs, add compact Filter, Sort, Visibility, and More controls.

- Icon-only actions have localized accessible names and tooltips.

- Empty state: a small task icon, at most one short message meaning “No tasks yet,” and a clear Add Task action or composer. Omit example lists and explanatory paragraphs.

- Keep the new-task composer at the bottom.

- Each task has a checkbox, title, optional secondary information, and action menu.

- Long task lists scroll inside the widget while tabs and composer remain available.

- Completed items have a readable completed state; do not simply fade them until they are illegible.

Notes:

- Simple editor with a placeholder meaning “Write your note…”

- Privacy eye toggle.

- Privacy mode hides or blurs this widget's note content only.

- Conceal hidden content from ordinary interaction and accessibility exposure until revealed.

- Switching tabs preserves widget dimensions, position, drafts, and content.

- Show save success as a brief subtle indicator; avoid a permanent explanatory sentence.

12. CURRENCY, GOLD, AND CRYPTOCURRENCY PRICES

Dimensions:

- Initial width: 300 px.

- Initial height: 320 px.

- Header: 40 px high.

- Data row: 44 px high.

- Asset icon: 20 px.

- Visible delete control: 22 px.

- Visible header controls: 32 px.

- Price text: 13 px.

- Localized Currency and Gold Prices title on the right.

- Add and Edit controls on the left.

- Edit may use the cyan accent from the reference.

- Each row contains asset name, asset icon, price, and percentage change.

- Isolate numerical values as LTR and use tabular numerals.

- Separate rows with subtle dashed lines.

- Negative change uses danger color plus minus/down indication.

- Positive change uses success color plus plus/up indication.

- Show delete controls in edit mode; ordinary viewing remains compact.

- Long lists scroll internally.

- Clearly label currency/unit, including the distinction between toman and USD.

- Show last-updated information for real data and a clear stale/error state when needed.

- Label fixtures as sample data. Never present example prices as current live prices.

13. TRANSLATOR WIDGET

Dimensions:

- Initial width: 280–320 px.

- Initial height: about 280 px.

- Header: 36 px high.

- Each text area: at least 88 px high.

- Gap between areas: 8 px.

- Visible copy icon: 16 px.

- Header: source-language selector, swap action, target-language selector, and expand action.

- Source placeholder means “Enter your text.”

- Result area has a subdued Translation label.

- Each text area has its own copy action.

- Determine text direction independently for each language/content area.

- Include empty, translating, success, copy-success, and error states.

- Show a small engine attribution at the bottom only when the actual engine is known.

- Expanded view preserves entered text and language selections.

- Use the existing service boundary or an explicitly marked demo state. Do not invent a connected translation provider.

14. GROUPED TOOLS, BANKING SERVICES, AND GAMES

Build three separate group widgets matching the last screenshot. Suggested initial width: 560 px. Keep them resizable and responsive.

Dimensions:

- Internal padding: 16 px.

- Header: 36 px high.

- Tile: approximately 76 by 76 px.

- Tile gap: 10–12 px.

- Icon: 30–32 px.

- Label: 12 px.

- Tile radius: 12 px.

General tools:

- Configurable shortcuts for Sheets, Docs, Forms, Slides, Keep/notes, Tasks, Calendar, Gmail, Meet, Drive, Maps, and other enabled utilities.

- Approximately six columns at reference-card width.

- Increase or reduce columns with available width and allow wrapping.

Banking inquiries:

- Right-aligned heading and related icon.

- Tiles for services such as loans, credit checks, cheque inquiry, card-to-IBAN, account-to-IBAN, and postal-code services.

- Optional header actions use a small pill.

Games:

- Right-aligned heading with a gamepad icon.

- Configurable shortcuts such as a block puzzle, driving game, 2048, platform game, and maze game.

These are shortcut collections. Read titles, icons, and destinations from data/configuration. Do not create banking integrations or game engines merely to make the tiles appear functional. Use permitted existing assets or suitable neutral placeholders for unavailable artwork.

Maintain identical visual rhythm across the three groups. Light Glass uses pale nested tiles, dark labels, and subtle outlines. Dark Glass uses dark translucent tiles and light labels.

15. WIDGET PICKER, EDITING, AND PERSISTENCE

- Add Widget opens a picker approximately 360 px wide on desktop, constrained to available width on small screens.

- Entries show a thumbnail, title, and one-line description.

- Show general widgets and widgets from enabled modules.

- Respect existing data-access boundaries.

- Add each widget to the nearest suitable unoccupied position.

- Edit Workspace mode reveals drag handles, resize controls, and Remove actions.

- Keep these controls visually quiet during ordinary use.

- Support moving/resizing across the entire available canvas, not just initial columns.

- Use collision prevention or deterministic reflow.

- Prevent overlapping widgets, clipping, and rail collisions.

- Respect widget minimum dimensions; on mobile, let widths yield to the available viewport rather than overflowing it.

- Persist widget IDs, positions, sizes, configuration, shortcut order, and appearance preference through the project's existing mechanism.

- Provide Move actions or equivalent keyboard-accessible layout editing in addition to pointer dragging.

- Provide clear exit-editing and restore-default-layout actions.

- Theme changes never reset layout.

- Keep one workspace. Do not introduce multiple workspaces.

16. RESPONSIVE BEHAVIOR

1600 px and above:

- Full-width canvas.

- Initial three-part composition with a growing middle region.

1200–1599 px:

- Retain three parts only while their minimum widths fit.

- Reduce shortcut columns as needed.

900–1199 px:

- Two-column flow.

- Move selected widgets to following rows.

Below 900 px:

- Single-column flow.

- Convert primary navigation into a bottom bar.

Below 600 px:

- Page margins and widget gaps: 12 px.

- Constrain dialogs to available viewport width and height.

Mobile details:

- Remove desktop rail offsets and fixed widget widths.

- Use all available width with mobile margins.

- Bottom navigation height: approximately 64 px plus device safe-area inset.

- Reserve matching bottom content padding.

- Put overflow module actions in an accessible menu.

- Touch hit areas are at least 44 by 44 px.

- Avoid nested scroll regions where they make a full-page widget difficult to use.

- Let suitable widgets grow naturally.

- Keep dialogs inside the dynamic viewport and account for the software keyboard.

- Never create horizontal document scrolling.

17. DATA BOUNDARIES AND INTERACTION HONESTY

Implement real UI interactions for tabs, dialogs, theme selection, bookmark entry, and widget arrangement. Connect existing task, note, calendar, or other application functionality where available.

For capabilities without a configured service, provide a clearly identified demo, unavailable, or disconnected state. Do not imply that financial feeds, banking services, browser import, voice input, translation, or external calendar synchronization are connected when they are not.

Keep future external integrations behind existing application boundaries. This redesign does not require adding new external providers, backend services, or a new database solely for presentation.

Keep implementation terminology out of ordinary product flows. Describe what the user can do.

18. MINIMAL WORKSPACE COPY AND VISUAL CLEANUP

Remove unnecessary visible text from the existing DemDast workspace as part of this redesign. Audit current components and delete surplus copy rather than merely hiding it with CSS or recreating it in the new design.

- Remove persistent welcome messages, promotional taglines, introductory paragraphs, oversized page titles, redundant section subtitles, and descriptions that explain obvious controls.

- Remove repeated module descriptions, widget capability lists, sample-use suggestions, permanent onboarding instructions, and decorative motivational text from the normal workspace.

- Remove placeholder developer copy, debug labels, technical implementation notes, and development-only badges from production UI.

- Do not introduce a large dashboard header or explanatory banner above the widgets. Let the useful controls and widget content begin at the specified top spacing.

- Keep a concise widget title only when needed to identify the content. Avoid repeating a title in the card header, content area, and empty state.

- Empty widgets use at most one short localized message and a clear primary action, or just a self-explanatory input/action when sufficient. Remove the task suggestion list and multi-line guidance shown in the reference.

- Search and entry fields may retain short placeholders. Show labels where needed for usability and validation, without duplicating them in nearby descriptions.

- Move optional explanations into contextual help, tooltips, or an explicitly opened onboarding flow. Essential actions remain accessible by keyboard and touch.

- Retain actual task/note content, dates, weather values, calendar information, asset prices and units, meaningful service names, required attribution, validation errors, and important status messages.

- Present save/copy success as a brief subtle indicator instead of a permanent sentence. Show loading, offline, disconnected, or error information only when relevant.

- Keep accessible names and programmatic descriptions even when a visible label is unnecessary. Do not remove information required to operate an icon-only control.

- Apply the same cleanup in Dark Glass, Light Glass, desktop, and mobile layouts.

Acceptance: the default workspace contains useful widget content and essential controls without persistent explanatory blocks, repeated headings, decorative welcome copy, or development text. All actions and errors remain understandable.

19. ACCEPTANCE CRITERIA AND VALIDATION

The implementation is complete when:

- At 1920 px and 1440 px widths, the workspace uses the full available area beside the rail.

- The rail-to-workspace gap is exactly 24 px.

- There is no centered maximum-width content restriction.

- New widgets can occupy free space throughout the workspace and continue into lower rows.

- Search width and shortcut column count adapt to available space.

- Every referenced widget and the Add Bookmark dialog follow the specified structure and close visual proportions.

- Dark Glass and Light Glass both look intentional and remain readable over their wallpapers and a visually busy custom wallpaper.

- System appearance responds to preference changes unless an explicit theme is selected.

- Theme, layout, and shortcut order survive reload.

- Switching themes preserves data and layout.

- Full, empty, loading, edit, error, disabled, and disconnected states exist where relevant.

- Verify widths of 1920, 1440, 1024, and 390 px.

- Also check a short desktop viewport and a six-week calendar month.

- Check 200% zoom, keyboard operation, reduced motion, and reduced transparency.

- Confirm no horizontal overflow, clipped dialog actions, overlapping widgets, or rail collisions.

- Confirm note privacy affects only the intended content.

- Run the existing project's relevant checks and manually verify significant UI flows.

- Add focused automated coverage only when it meaningfully protects persistence, theme behavior, date calculation, or another substantive behavior.

- Keep implementation consistent with the existing DemDast structure and report remaining service limitations accurately.

The result should feel like a spacious, configurable DemDast workspace: reference-inspired dark glass, a complete frosted-white alternative, compact useful widgets, and no artificial restriction to the center of the screen.
