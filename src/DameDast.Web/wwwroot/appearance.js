// Blocking bootstrap shared by the workspace, public pages, admin and extension.
// Always apply a usable default, including when browser storage is unavailable.
(() => {
  const root = document.documentElement;
  let theme = "light-glass", language = "fa", transparency = "glass";
  try {
    const requested = new URLSearchParams(location.search).get("lang");
    if (requested === "fa" || requested === "en") localStorage.setItem("damdast-language", requested);
    language = localStorage.getItem("damdast-language") === "en" ? "en" : "fa";
    const saved = localStorage.getItem("damdast-theme");
    theme = saved === "dark-glass" ? saved : "light-glass";
    if (saved !== theme) localStorage.setItem("damdast-theme", theme);
    transparency = localStorage.getItem("damdast-transparency") === "reduced" ? "reduced" : "glass";
  } catch { /* Disabled storage retains the default. */ }
  root.lang = language;
  root.dir = language === "fa" ? "rtl" : "ltr";
  root.dataset.palette = theme;
  root.dataset.theme = theme === "dark-glass" ? "dark" : "light";
  root.dataset.transparency = transparency;
  root.style.colorScheme = root.dataset.theme;
})();
