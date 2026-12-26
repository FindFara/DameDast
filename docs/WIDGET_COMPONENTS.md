# Widget component files

Widget rendering is organized by owner under `src/DameDast.Web/wwwroot/platform/<owner>/components/`.

| Owner | Examples |
| --- | --- |
| `damedast` | `analog-clock.js`, `digital-clock.js`, `seconds-clock.js`, `flip-clock.js`, `dot-clock.js`, `stopwatch.js`, `timer.js`, `calendar-persian.js`, `calendar-gregorian.js`, `calendar-day-persian.js`, `calendar-day-gregorian.js`, `bookmark.js`, `bookmarks.js`, `quick-links.js`, `tools.js`, `prices.js` |
| `dastpor` | `accounts.js`, `net-worth.js`, `investments.js`, `budget.js`, `installments.js`, `monthly-income.js`, `monthly-expenses.js`, `cash-flow.js`, `recent-transactions.js`, `savings-goals.js`, and one file for each yearly/category chart |
| `sarosamoon` | `tasks.js`, `notes.js`, `today.js`, `goals.js`, `habits.js`, `reminders.js`, `daily-progress.js`, and the four `routines*.js` entry points |
| `sarzaboon` | `translator.js`, `daily-words.js`, `flashcards.js`, `review.js`, `grammar.js`, `learning-progress.js`, `study-calendar.js` |

Each display model has its own rendering entry point. Shared calculations and reusable views stay in `components/shared/`, the chart engine, or the existing task-panel/routine controllers. Widget adapters in `<owner>/widgets.js` contain registration and compatibility exports, rather than widget templates.

Clock model styles live next to their renderer, such as `analog-clock.css` and `dot-clock.css`. Stopwatch and timer own their CSS and share `shared/chronometer.css`. The day-card variants share the base `day-calendar.css`; Persian sizing overrides live in `components/calendar-day-persian.css`. Generic list, typography, theme, and monthly-calendar rules remain in the shared design system.

Widget keys, placement IDs, saved configuration and API contracts are preserved except for the retired `damedast.clock` time/weather widget. New workspaces default to `damedast.digital-clock`. `tall-clock` retains its saved key and is rendered by `seconds-clock.js`. The legacy workspace translator delegates to the SarZaboon translator component.

To add a widget:

1. Add its renderer to the owner's `components/` directory and register it in `<owner>/widgets.js` (clock and day-card variants use their family adapters).
2. Add the widget definition, allowed sizes and configuration schema to the owner's C# `IWidgetProvider`.
3. Import model-specific CSS from the family stylesheet; keep common theme rules shared.
4. Add new JavaScript and CSS assets to `sw.js` and advance the shell version.
5. Keep existing keys stable and test the renderer, behavior and persisted layout compatibility.
