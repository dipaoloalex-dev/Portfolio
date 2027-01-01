/* ============================================================
   THEME TOGGLE (dark / light)
   Uses the light and dark palettes via <html data-theme="...">.
   Light is the default; the choice is persisted in localStorage
   ("portfolio-theme-v2"). The button is a switch ("Dark theme")
   whose aria-checked state follows the active theme.
   ============================================================ */
(function () {
    var STORAGE_KEY = "portfolio-theme-v2";
    var root = document.documentElement;
    var btn = document.getElementById("themeBtn");
    if (!btn) return;

    function applyTheme(theme) {
        if (theme !== "dark" && theme !== "light") theme = "light";
        root.setAttribute("data-theme", theme);
        try { window.__portfolioTheme = theme; } catch (e) { /* ignore */ }
        var meta = document.querySelector('meta[name="theme-color"]');
        if (meta) meta.setAttribute("content", theme === "light" ? "#f8f8f6" : "#131211");
        var isDark = theme === "dark";
        btn.setAttribute("aria-checked", String(isDark));
        if (btn.getAttribute("aria-label")) {
            btn.setAttribute("title", btn.getAttribute("aria-label"));
        }
        try {
            localStorage.setItem(STORAGE_KEY, theme);
        } catch (e) {
            // Ignore storage errors: the theme still applies to this session.
        }
    }

    btn.addEventListener("click", function () {
        applyTheme(root.getAttribute("data-theme") === "light" ? "dark" : "light");
    });

    var saved = "light";
    try { saved = localStorage.getItem(STORAGE_KEY) || "light"; } catch (e) { /* ignore */ }
    applyTheme(saved);
})();
