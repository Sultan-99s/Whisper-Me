// Shared by the theme toggle (client) and the root layouts (server).

export const THEME_STORAGE_KEY = "wm_theme";

/** Runs before the page is shown (next/script beforeInteractive in each root layout), so dark mode never flashes white. */
export const themeScript = `(function(){try{var t=localStorage.getItem("${THEME_STORAGE_KEY}");var d=t?t==="dark":matchMedia("(prefers-color-scheme: dark)").matches;document.documentElement.classList.toggle("dark",d)}catch(e){}})()`;
