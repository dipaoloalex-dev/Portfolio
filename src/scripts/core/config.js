/*
 * Configurazione runtime condivisa, esposta su window così i moduli di pagina
 * possono leggere o sovrascrivere i valori. I valori predefiniti vengono uniti
 * a un eventuale window.__CONFIG già presente.
 */
window.__CONFIG = Object.assign(
    {
        // Quota di elemento visibile necessaria per avviare le animazioni di comparsa.
        inViewThreshold: 0.2,
        // Margine inferiore negativo: l'animazione parte poco prima del bordo dello schermo.
        inViewRootMargin: "0px 0px -10% 0px",
        // Durata (ms) del lampo blu sui valori quando cambiano.
        bumpMs: 350,
        // Valori di riserva per i contatori .sky-metric senza data-*.
        skyDefaultStep: 1,
        skyDefaultMin: 0,
        skyDefaultMax: 9999,
    },
    window.__CONFIG || {}
);
