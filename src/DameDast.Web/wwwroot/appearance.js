// Apply saved appearance before the first paint. Financial records are untouched.
try {
  const query = new URLSearchParams(location.search);
  const requested = query.get("lang");
  if (requested === "fa" || requested === "en")
    localStorage.setItem("damdast-language", requested);
  const language =
    localStorage.getItem("damdast-language") === "en" ? "en" : "fa";
  const saved = localStorage.getItem("damdast-theme");
  const prefersDark = matchMedia("(prefers-color-scheme: dark)").matches;
  const alias = saved === "light" ? "white-green" : ["dark", "dark-brown"].includes(saved) ? "dark-green" : saved;
  const scenic = ["scene-greenery", "scene-forest-lake", "scene-mountains", "scene-sakura", "scene-sunflowers", "scene-hygge"].includes(alias);
  const theme = scenic || ["dark-green", "dark-blue", "gray-yellow", "white-yellow", "white-green", "dracula", "nord", "catppuccin-mocha", "tokyo-night", "gruvbox"].includes(alias)
    ? alias : saved === "system" && prefersDark ? "dark-green" : "white-green";
  document.documentElement.lang = language;
  document.documentElement.dir = language === "fa" ? "rtl" : "ltr";
  const scheme = localStorage.getItem("damdast-scene-scheme");
  const dark = scenic
    ? scheme !== "light" && (scheme !== "system" || prefersDark)
    : !["white-yellow", "white-green"].includes(theme);
  document.documentElement.dataset.theme = dark ? "dark" : "light";
  document.documentElement.dataset.palette = theme;
  document.documentElement.style.colorScheme =
    dark ? "dark" : "light";
} catch {}
