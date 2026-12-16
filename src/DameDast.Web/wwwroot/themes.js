export const themeOptions = [
  { id: "dark-green", label: "Dark & pastel green", mode: "dark", background: "#181f1d", accent: "#a7d5b6" },
  { id: "gray-yellow", label: "Gray & yellow", mode: "dark", background: "#252728", accent: "#e9cc66" },
  { id: "white-yellow", label: "White & pastel yellow", mode: "light", background: "#fafaf7", accent: "#f3dfa0" },
  { id: "white-green", label: "Matte white & green", mode: "light", background: "#f5f6f2", accent: "#b5d9bd" },
  { id: "dracula", label: "Dracula", mode: "dark", background: "#282a36", accent: "#bd93f9" },
  { id: "nord", label: "Nord", mode: "dark", background: "#2e3440", accent: "#88c0d0" },
  { id: "scene-hygge", label: "Hygge", mode: "dark", background: "#413832", accent: "#c5b7a5" },
];
const retiredThemes = ["dark-blue", "catppuccin-mocha", "tokyo-night", "gruvbox"];
const legacyThemes = ["system", "light", "dark", "dark-brown"];
export const isTheme = value => themeOptions.some(theme => theme.id === value) || legacyThemes.includes(value) || retiredThemes.includes(value);
export function resolveTheme(value, prefersDark = false) {
  const alias = value === "light" ? "white-green" : (["dark", "dark-brown"].includes(value) || retiredThemes.includes(value)) ? "dark-green" : value;
  return themeOptions.find(theme => theme.id === alias) || themeOptions.find(theme => theme.id === (value === "system" && prefersDark ? "dark-green" : "white-green"));
}
