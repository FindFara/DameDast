# Developing widgets

1. Add a definition in the owning module's `Widgets` folder. Choose a stable key with the product prefix and a version. Set a label, description, icon, default size, bounds and configuration fields.
2. Register the provider in the product registration. Add the key to `DefaultWidgets` when it belongs in the starting layout.
3. Render the type in the matching folder in `wwwroot/platform`. Read through the product's user data and reuse its actions.
4. Keep configuration and its validation compatible with existing layouts. Add a migration or upgrade step before changing the interpretation of a stored value.
5. Exercise the widget in its default and minimum sizes and check that another product's API rejects the key.

Routes and product metadata are resolved through the application registry. Internal products can add functionality through these contracts. Integration with an external application would require a separately designed connector and authorization policy.
