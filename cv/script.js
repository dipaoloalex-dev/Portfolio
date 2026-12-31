/**
 * @file script.js
 * @brief Hides the CV toolbar while scrolling down and shows it again when scrolling up.
 * @details Icons are inlined at build time by scripts/build.mjs, so no runtime
 *          icon library is required. Loaded at the end of the three CV pages.
 * @author Alex Di Paolo
 * @date 2026-11-26
 */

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
