# Programming widgets

The picker offers All, Time and date, Tools and tech, Information and media, and Programming (`برنامه‌نویسی`). The four developer widgets are independent entries in Programming. Search and counts use the available catalog; empty tabs are disabled. Arrow keys, Home and End skip empty tabs. Widgets outside a visible category remain available in All.

| Widget key | Component | Behavior | Sizes (columns × rows) |
| --- | --- | --- | --- |
| `damedast.random-number` | `components/random-number.js` | One integer between the inclusive From/To limits; defaults 1–100. | 4×1, 5×1 (default) |
| `damedast.password` | `components/password.js` | One password, length 4–128 (default 16); optional numbers, uppercase and symbols, with lowercase always included. Every enabled class is represented. | 4×2, 5×2 (default) |
| `damedast.uuid` | `components/uuid.js` | One UUID v4. | 4×1 (default), 5×1 |
| `damedast.jwt-decoder` | `components/jwt-decoder.js` | Read UTF-8 Base64URL header/payload JSON. Signatures are explicitly not verified; encrypted JWE is unsupported. | Existing full editor sizes |

The generators use `components/shared/compact-generator.js` and `components/developer-tools.css` for the shared UUID-style output row: read-only input, inline copy icon and one Generate button. No visible heading, description, quantity selector or successful-copy message is shown. Password options sit under its output row. Validation and clipboard errors are announced through a live status and are available as an output tooltip. Action icons use the self-hosted UIcons subset.

`WorkspaceWidgets.cs` and `widgets.js` register the widgets. JSON formatter and Timestamp are retired and their component assets and actions have been removed. Normal layout fitting drops retired keys; retained widgets keep their IDs and configuration. The offline shell caches the new generator components and shared renderer.

`programming-data.js` uses Web Crypto. Integer sampling rejects the biased tail of the 64-bit sample space and validates safe integer bounds. Passwords draw from the enabled character sets, include each selected class, then shuffle using the same secure source. There is no Math.random fallback. The remaining JSON formatter is private to the JWT reader, preserving large-number lexemes and duplicate claims when displaying decoded content.

`programming.js` isolates inputs, options and outputs by widget ID. These values stay only in memory and clear when the signed-in account scope changes or the page refreshes. They are never sent to APIs or written to saved widget configuration/localStorage. Copying is explicit. Changing generator options clears stale output. Ctrl/Cmd+Enter generates or decodes within the focused instance. JWT input is capped at 200,000 characters and nesting at 200 levels; decoding is not evidence that claims are authentic.

Validation: `node --experimental-vm-modules --test tests/programming-widgets.test.mjs tests/widget-categories.test.mjs tests/widget-components.test.mjs`.
