# Programming widgets

The widget picker has five pill categories: All (`همه`), Time and date (`زمان و تاریخ`), Tools and tech (`ابزار و تک`), Information and media (`اطلاعات و رسانه`), and Lifestyle (`سبک زندگی`). The four developer widgets remain separate under Tools and tech. Counts come from the available catalog after style variants have been grouped; empty categories are disabled. Search applies within the selected category, while All searches the full current catalog. Categories do not merge modules or change the bottom dock. Arrow keys, Home and End skip empty categories.

| Widget key | Component | Behavior |
| --- | --- | --- |
| `damedast.json-formatter` | `components/json-formatter.js` | Format/minify validated JSON while preserving original number lexemes, duplicate keys and string escapes. |
| `damedast.timestamp` | `components/timestamp.js` | Convert Unix seconds/milliseconds to UTC and browser-local dates; convert local date/time back to Unix values; insert current time. |
| `damedast.uuid` | `components/uuid.js` | Generate one UUID v4 using browser cryptographic random APIs; copy with the icon inside its read-only input. |
| `damedast.jwt-decoder` | `components/jwt-decoder.js` | Decode UTF-8 Base64URL header/payload JSON; encrypted JWE is unsupported and signatures are explicitly not verified. |

Each renderer is independently editable under `src/DameDast.Web/wwwroot/platform/damedast/`. Shared controls are in `components/shared/developer-shell.js`; styling is in `components/developer-tools.css`. Registration is in `WorkspaceWidgets.cs` and `widgets.js`. `platform/shared/widget-catalog.js` supplies shared categories, counts, search filtering and keyboard navigation. `programming-catalog.js` preserves the developer widget key list and compatibility exports.

`programming-data.js` contains pure conversion/formatting functions. `programming.js` binds individual widget instances, copy actions and Ctrl/Cmd+Enter shortcuts. Inputs and outputs are held only in memory, isolated by widget ID, and cleared when the signed-in account scope changes. Developer input is never passed to fetch, APIs, saved widget configuration or localStorage. Clipboard writes happen only on the explicit copy action. Refreshing the page clears drafts.

Input is bounded to 200,000 characters, JSON formatting depth is bounded to 200, timestamp units are explicit, and invalid values clear old output with a local error message. The UUID widget has no visible heading, description, quantity selector or copy-success message; its single Generate action sits beside the read-only input and replaces the current UUID. Error status remains available to assistive technology without taking up space. Its size options are 4×1 and 5×1 with a fixed one-row height; the normal layout fitting adjusts older placements while preserving IDs and configuration. UUID generation never falls back to Math.random. JWT output must not be used as evidence that claims are authentic.

Validation: `node --experimental-vm-modules --test tests/programming-widgets.test.mjs tests/widget-components.test.mjs`.
