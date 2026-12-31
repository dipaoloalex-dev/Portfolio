/* ============================================================
   SKYFLY STATUS TOGGLES (index card + skyfly page)
   Toggles aria-pressed and the paired label spans.
   ============================================================ */
(function () {
    document.querySelectorAll("[data-skyfly-toggle]").forEach((btn) => {
        btn.addEventListener("click", () => {
            const on = btn.getAttribute("aria-pressed") !== "true";
            btn.setAttribute("aria-pressed", String(on));
            btn.classList.toggle("is-green", on);
            btn.classList.toggle("is-amber", !on);
            const spans = btn.querySelectorAll("[data-i18n]");
            if (spans.length >= 2) {
                spans[0].hidden = on;
                spans[1].hidden = !on;
            }
        });
    });
})();
