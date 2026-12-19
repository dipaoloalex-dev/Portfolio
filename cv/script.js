/**
 * @file script.js
 * @brief Initializes the Lucide icon set and the hide-on-scroll toolbar.
 * @details This file is loaded at the end of index.html and index_it.html, after
 *          the page markup and after the Lucide CDN script in the <head>.
 *          1. It calls lucide.createIcons(), which finds every <i data-lucide="...">
 *          placeholder in the document and replaces it with the matching inline
 *          SVG icon (stroke-width 1.5 for the compact CV layout).
 *          2. It hides #cvNav while scrolling down and shows it again when
 *          scrolling up, mirroring the portfolio navbar behaviour.
 * @author Alex Di Paolo
 * @date 2026-11-26
 */

/**
 * @description Scans the DOM for elements with a data-lucide attribute and
 *   replaces each one with the corresponding Lucide SVG icon. Called once,
 *   after the markup has been parsed, so every placeholder already exists.
 * @param {Object} options - Configuration object for the icon generation.
 * @param {Object} options.attrs - Attributes applied to every generated <svg>;
 *   the "stroke-width" key sets the line thickness used by all icons.
 * @returns {void} Nothing; the function updates the DOM in place.
 * @example
 * lucide.createIcons({ attrs: { "stroke-width": 1.5 } });
 */
lucide.createIcons({
    // attrs holds the default SVG attributes applied to every icon created.
    attrs: {
        // 1.5 is slightly thinner than Lucide's default (2), which suits the
        // compact CV layout and keeps small icons from looking too heavy.
        "stroke-width": 1.5
    }
});

/* ============================================================
   HIDE TOOLBAR ON SCROLL DOWN (same as portfolio navbar)
   The pill stays visible near the top; below 120px it hides
   while scrolling down and returns when scrolling up.
   ============================================================ */
(function () {
    // The fixed header that receives .nav-hidden.
    var nav = document.getElementById("cvNav");
    // Skip if this page has no toolbar.
    if (!nav) return;
    // Keep the toolbar visible for the first 120 pixels of the page.
    var HIDE_AFTER = 120;
    // Remember the previous scroll position to detect direction.
    var lastY = window.scrollY || 0;
    // Prevents scheduling more than one animation-frame update at a time.
    var ticking = false;

    /**
     * @description Reads the current scroll position and toggles .nav-hidden:
     *   hidden when scrolling down after the threshold, visible otherwise.
     * @returns {void} Nothing.
     */
    function update() {
        // Release the frame lock so the next scroll event can schedule again.
        ticking = false;
        // Current vertical scroll offset.
        var y = window.scrollY || 0;
        // Direction: true when the user moved down since the last update.
        var goingDown = y > lastY;
        // Hide only below the threshold AND while moving down; otherwise show.
        if (y > HIDE_AFTER && goingDown) nav.classList.add("nav-hidden");
        else nav.classList.remove("nav-hidden");
        // Store the position for the next comparison.
        lastY = y;
    }

    window.addEventListener(
        "scroll",
        function () {
            // Throttle with requestAnimationFrame: at most one update per frame.
            if (!ticking) {
                ticking = true;
                window.requestAnimationFrame(update);
            }
        },
        // passive: true tells the browser this listener never calls preventDefault(),
        // which keeps scrolling smooth.
        { passive: true }
    );
})();
