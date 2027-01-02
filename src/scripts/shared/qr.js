/* ============================================================
   ZOOM QR DI ATHENA
   Ogni pulsante .js-qr-zoom attiva/disattiva .qr-zoomed e mantiene
   sincronizzati stato ARIA ed etichetta localizzata.
   ============================================================ */
(function () {
    document.querySelectorAll(".js-qr-zoom").forEach((btn) => {
        btn.addEventListener("click", () => {
            const zoomed = btn.classList.toggle("qr-zoomed");
            btn.setAttribute("aria-pressed", String(zoomed));
            var qrLang = document.documentElement.getAttribute("lang");
            if (qrLang === "it") {
                btn.setAttribute("aria-label", zoomed ? "Riduci QR Museum Pass" : "Ingrandisci QR Museum Pass");
            } else if (qrLang === "es") {
                btn.setAttribute("aria-label", zoomed ? "Reducir QR Museum Pass" : "Ampliar QR Museum Pass");
            } else {
                btn.setAttribute("aria-label", zoomed ? "Shrink Museum Pass QR" : "Zoom Museum Pass QR");
            }
        });
    });
})();
