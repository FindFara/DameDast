export const themeOptions = Object.freeze([
  { id: "light-glass", label: "Blue Glass Light", mode: "light", background: "#E8F4FF", accent: "#367BDC" },
  { id: "dark-glass", label: "Blue Glass Dark", mode: "dark", background: "#071523", accent: "#60A5FA" },
]);

export const isTheme = value => themeOptions.some(theme => theme.id === value);
export const resolveTheme = value => themeOptions.find(theme => theme.id === value) || themeOptions[0];
