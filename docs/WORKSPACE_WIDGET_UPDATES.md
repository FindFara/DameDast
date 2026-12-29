# Workspace widgets

Prices use a title row with compact shared UIcons controls. Both Add and More open the same in-card dropdown. Checkboxes add and remove selections, grouped by the instrument catalog's nature: fiat currencies, crypto, metals, funds and stocks. Up to eight items may be selected; clearing all is a saved empty selection, not a fallback to default currencies. Search normalizes Persian/Arabic characters. Escape and outside pointer clicks close the menu. A save is scoped to the current widget and account. Price rows scroll without a visible scrollbar, separately from the heading and menu.

Existing widget headings share workspace text size, weight and action dimensions; no heading is introduced into headerless widgets. Finance widget surfaces, text and icons use workspace tokens. The DastPor preset now uses the independent year-income, year-expenses, year-balance and category-expenses components in a 12-column by 8-row area of the 15×10 base grid. All other finance widgets remain available in the picker.

Only an exact, unmodified original nine-widget finance preset at revision zero is upgraded automatically. Changed positions, sizes, titles, widget sets and later revisions are preserved. Before upgrading, the old preset is cached under `:before-finance-defaults`; authenticated writes use the expected revision. New guest finance workspaces use the finance preset instead of importing the mixed legacy main board. Customized boards can opt into the new preset with the existing default-layout action.

Google search is an independent headerless widget with a transparent input and 4×1 or 8×1 presets. It is included in new main-workspace defaults, while existing user layouts are preserved. The existing web-search binding trims the input, ignores empty submissions and navigates to a fixed Google search URL with the query encoded. The retired old search widget remains retired.

Validation: Node tests cover catalog grouping, empty selections, limits, account and instance isolation, dropdown behavior, component registration, finance preset migration and search sizes. Browser rendering and .NET compilation were unavailable in this environment.
