/**
 * @file cv.js
 * @brief Nasconde la toolbar del CV scorrendo in basso e la mostra risalendo.
 * @details Le icone sono incorporate dalla build con scripts/build.mjs, quindi
 *          non serve una libreria di icone a runtime. Caricato in fondo alle tre pagine CV.
 * @author Alex Di Paolo
 * @date 2026-11-26
 */

/* ============================================================
   NASCONDI LA TOOLBAR ALLO SCROLL IN BASSO (come la navbar del portfolio)
   La capsula resta visibile vicino alla cima; sotto i 120px si nasconde
   scorrendo in basso e ricompare risalendo.
   ============================================================ */
(function () {
    // L'header fisso che riceve .nav-hidden.
    var nav = document.getElementById("cvNav");
    // Esci se la pagina non ha la toolbar.
    if (!nav) return;
    // Mantieni la toolbar visibile per i primi 120 pixel della pagina.
    var HIDE_AFTER = 120;
    // Ricorda la posizione precedente per rilevare la direzione.
    var lastY = window.scrollY || 0;
    // Evita di programmare più di un aggiornamento per frame.
    var ticking = false;

        /**
     * @description Legge la posizione di scroll corrente e aggiorna .nav-hidden:
     *   nascosta scorrendo in basso oltre la soglia, visibile altrimenti.
     * @returns {void} Niente.
     */
    function update() {
        // Rilascia il blocco del frame così il prossimo evento scroll può riprogrammare.
        ticking = false;
        // Offset verticale corrente dello scroll.
        var y = window.scrollY || 0;
        // Direzione: true se l'utente è andato in basso dall'ultimo aggiornamento.
        var goingDown = y > lastY;
        // Nascondi solo oltre la soglia E se si sta scorrendo in basso; altrimenti mostra.
        if (y > HIDE_AFTER && goingDown) nav.classList.add("nav-hidden");
        else nav.classList.remove("nav-hidden");
        // Salva la posizione per il confronto successivo.
        lastY = y;
    }

    window.addEventListener(
        "scroll",
        function () {
            // Limita gli aggiornamenti con requestAnimationFrame: al massimo uno per frame.
            if (!ticking) {
                ticking = true;
                window.requestAnimationFrame(update);
            }
        },
        // passive: true dice al browser che il listener non chiama preventDefault(),
        // così lo scorrimento resta fluido.
        { passive: true }
    );
})();
