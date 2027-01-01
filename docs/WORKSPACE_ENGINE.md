# Workspace engine

Each of the four products has a single workspace per user. First access creates it from the product template, or from relevant cards in a saved legacy workbench when present. Concurrent first visits resolve to the same workspace through the database unique constraint.

A widget definition identifies a persistent type. An instance carries a UUID, type key, coordinates, size and settings. Instance identity is scoped to the user's workspace. The main desk uses 17, 18, 19 and 20 desktop columns starting at viewport widths of 1024, 1440, 1600 and 1920 CSS pixels. Its ten rows of square cells fill the available width and scroll vertically with a hidden scrollbar when they extend beyond the viewport. The default companion boards use 15 columns. Resizing the viewport projects the saved layout into the available columns. Desktop pointer and keyboard controls use the same grid coordinates. Settings are available through a dialog that becomes a bottom sheet on narrow screens.

The client sends a complete layout with the last known revision. The server verifies ownership from the session, denies disabled products, validates type ownership and configuration, and updates the revision atomically. A stale write returns HTTP 409. Removing a card or resetting the layout changes the layout tables only.

Authenticated layouts sync to the product schema. Guest layouts are stored in the browser. The service worker caches shell assets and offline navigation. Authenticated API responses are excluded from the shell cache.

Restored backup data copies retain their original browser isolation. Opening a copy uses the same workspace layout for the signed-in user or guest.
