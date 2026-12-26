import { resolveTheme } from "../themes.js";

function applyTheme(value) {
  const theme = resolveTheme(value);
  const root = document.documentElement;
  root.dataset.palette = theme.id;
  root.dataset.theme = theme.mode;
  root.style.colorScheme = theme.mode;
  try { localStorage.setItem("damdast-theme", theme.id); } catch {}
}
export function toggleTheme() {
  applyTheme(document.documentElement.dataset.palette === "dark-glass" ? "light-glass" : "dark-glass");
}
window.addEventListener("storage", event => { if (event.key === "damdast-theme") applyTheme(event.newValue); });
