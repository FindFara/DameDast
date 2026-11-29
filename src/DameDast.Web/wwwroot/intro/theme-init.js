// This public-page preference is deliberately independent of workspace palettes.
(() => {
    let theme;
    try { theme = localStorage.getItem('damdast-intro-theme'); } catch { /* Storage may be disabled. */ }
    if (!['light', 'dark'].includes(theme)) theme = matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    document.documentElement.dataset.introTheme = theme;
})();
