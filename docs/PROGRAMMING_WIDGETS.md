# Programming widgets

The general workspace widget picker has two categories: General (`عمومی`) and Programming (`برنامه‌نویسی`). The Programming category contains four separately registered widgets. Selecting a category filters both its searchable catalog and its preview; it does not create another module or change the bottom dock. Category tabs support arrow keys, Home and End.

| Widget key | Component | Behavior |
| --- | --- | --- |
| `damedast.json-formatter` | `components/json-formatter.js` | Format/minify validated JSON while preserving original number lexemes, duplicate keys and string escapes. |
| `damedast.timestamp` | `components/timestamp.js` | Convert Unix seconds/milliseconds to UTC and browser-local dates; convert local date/time back to Unix values; insert current time. |
| `damedast.uuid` | `components/uuid.js` | Generate 1–20 UUID v4 values using browser cryptographic random APIs. |
| `damedast.jwt-decoder` | `components/jwt-decoder.js` | Decode UTF-8 Base64URL header/payload JSON; encrypted JWE is unsupported and signatures are explicitly not verified. |

Each renderer is independently editable under `src/DameDast.Web/wwwroot/platform/damedast/`. Shared controls are in `components/shared/developer-shell.js`; styling is in `components/developer-tools.css`. Registration is in `WorkspaceWidgets.cs` and `widgets.js`. `programming-catalog.js` supplies category membership and search filtering.

`programming-data.js` contains pure conversion/formatting functions. `programming.js` binds individual widget instances, copy actions and Ctrl/Cmd+Enter shortcuts. Inputs and outputs are held only in memory, isolated by widget ID, and cleared when the signed-in account scope changes. Developer input is never passed to fetch, APIs, saved widget configuration or localStorage. Clipboard writes happen only on the explicit copy action. Refreshing the page clears drafts.

Input is bounded to 200,000 characters, JSON formatting depth is bounded to 200, timestamp units are explicit, and invalid values clear old output with a local error message. UUID generation never falls back to Math.random. JWT output must not be used as evidence that claims are authentic.

Validation: `node --experimental-vm-modules --test tests/programming-widgets.test.mjs tests/widget-components.test.mjs`.
