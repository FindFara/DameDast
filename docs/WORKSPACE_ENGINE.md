# Workspace engine

Each of the four products has a single workspace per user. First access creates it from the product template, or from relevant cards in a saved legacy workbench when present. Concurrent first visits resolve to the same workspace through the database unique constraint.

A widget definition identifies a persistent type. An instance carries a UUID, type key, coordinates, size and settings. Instance identity is scoped to the user's workspace. The grid has 12 logical columns. Desktop drag and resize use the same coordinates as the keyboard-accessible position and size controls. Mobile stacks the same items in placement order and opens the controls from the card. Settings are available through a dialog that becomes a bottom sheet on narrow screens.

The client sends a complete layout with the last known revision. The server verifies ownership from the session, denies disabled products, validates type ownership and configuration, and updates the revision atomically. A stale write returns HTTP 409. Removing a card or resetting the layout changes the layout tables only.

Authenticated layouts sync to the product schema. Guest layouts are stored in the browser. The service worker caches shell assets and offline navigation. Authenticated API responses are excluded from the shell cache.

Restored backup data copies retain their original browser isolation. Opening a copy uses the same workspace layout for the signed-in user or guest.
