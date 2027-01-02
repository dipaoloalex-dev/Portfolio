/* Generato da scripts/build.mjs per esgate — modifica i moduli in src/scripts/. */
"use strict";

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

/* ============================================================
   1. ANIMAZIONI DI COMPARSA ALLO SCROLL
   Gli elementi con .animate-on-scroll restano in pausa finché un
   IntersectionObserver aggiunge .animate quando entrano nel viewport.
   ============================================================ */
(function () {
    const style = document.createElement("style");
    style.textContent = `
.animate-on-scroll { animation-play-state: paused !important; }
.animate-on-scroll.animate { animation-play-state: running !important; }
`;
    document.head.appendChild(style);

    if (!window.__inViewIO) {
        window.__inViewIO = new IntersectionObserver((entries) => {
            entries.forEach((entry) => {
                if (entry.isIntersecting) {
                    const el = entry.target;
                    el.classList.add("animate");

                    const complete = () => el.classList.add("anim-complete");
                    el.addEventListener("animationend", complete, { once: true });

                    const cs = getComputedStyle(el);
                    const delay = parseFloat(cs.animationDelay) || 0;
                    const duration = parseFloat(cs.animationDuration) || 0;
                    window.setTimeout(complete, (delay + duration) * 1000 + 100);

                    window.__inViewIO.unobserve(el);
                }
            });
        }, { threshold: window.__CONFIG.inViewThreshold, rootMargin: window.__CONFIG.inViewRootMargin });
    }

    // Avvia l'osservazione di tutti gli elementi che corrispondono al selettore.
    window.initInViewAnimations = function (selector = ".animate-on-scroll") {
        document.querySelectorAll(selector).forEach((el) => {
            window.__inViewIO.observe(el);
        });
    };

    document.addEventListener("DOMContentLoaded", () => initInViewAnimations());
})();

/* ============================================================
   LINK ATTIVO DELLA NAVIGAZIONE
   Evidenzia il link della navbar la cui sezione attraversa la fascia
   centrale della finestra. I link desktop e mobile condividono data-nav.
   ============================================================ */
(function () {
    const links = Array.from(document.querySelectorAll(".site-nav-link"));
    if (!links.length || !("IntersectionObserver" in window)) return;

    function setActive(id) {
        links.forEach((a) => {
            const on = a.getAttribute("data-nav") === id;
            a.classList.toggle("is-active", on);
            if (on) a.setAttribute("aria-current", "true");
            else a.removeAttribute("aria-current");
        });
    }

    const io = new IntersectionObserver(
        (entries) => {
            entries.forEach((entry) => {
                if (entry.isIntersecting) setActive(entry.target.id);
            });
        },
        { rootMargin: "-40% 0px -55% 0px", threshold: 0 }
    );

    const ids = [];
    links.forEach((a) => {
        const id = a.getAttribute("data-nav");
        if (id && ids.indexOf(id) === -1) ids.push(id);
    });
    ids.forEach((id) => {
        const el = document.getElementById(id);
        if (el) io.observe(el);
    });
})();

/* ============================================================
   BORDO HEADER ALLO SCROLL + NASCONDI ALLO SCROLL + MENU MOBILE
   L'header fisso riceve .is-scrolled dopo 8px, si nasconde scorrendo
   in basso oltre 120px, riappare risalendo, quando il menu mobile è
   aperto o quando il focus da tastiera entra al suo interno.
   ============================================================ */
(function () {
    const header = document.getElementById("siteHeader");
    const btn = document.getElementById("mobileMenuBtn");
    const menu = document.getElementById("mobileMenu");
    const HIDE_AFTER = 120;

    if (header) {
        let lastY = window.scrollY || 0;
        let ticking = false;
        const update = () => {
            ticking = false;
            const y = window.scrollY || 0;
            const goingDown = y > lastY;
            const menuOpen = menu && !menu.hidden;
            const active = document.activeElement;
            let keyboardFocus = false;
            if (active && active !== document.body && header.contains(active)) {
                try {
                    keyboardFocus = active.matches(":focus-visible");
                } catch (e) {
                    keyboardFocus = true;
                }
            }
            header.classList.toggle("is-scrolled", y > 8);
            if (y > HIDE_AFTER && goingDown && !menuOpen && !keyboardFocus) {
                header.classList.add("nav-hidden");
            } else {
                header.classList.remove("nav-hidden");
            }
            lastY = y;
        };
        window.addEventListener(
            "scroll",
            () => {
                if (!ticking) {
                    ticking = true;
                    window.requestAnimationFrame(update);
                }
            },
            { passive: true }
        );
        // Mostra di nuovo la barra quando il focus da tastiera entra nell'header.
        header.addEventListener("focusin", () => header.classList.remove("nav-hidden"));
        update();
    }

    if (!btn || !menu) return;

    // Apre o chiude il menu mobile aggiornando stato ARIA ed etichetta accessibile.
    function setMenu(open) {
        btn.setAttribute("aria-expanded", String(open));
        const label = open
            ? btn.getAttribute("data-label-close") || "Close menu"
            : btn.getAttribute("data-label-open") || "Open menu";
        btn.setAttribute("aria-label", label);
        menu.hidden = !open;
    }

    btn.addEventListener("click", () => {
        setMenu(menu.hidden);
    });

    menu.querySelectorAll("a").forEach((a) => {
        a.addEventListener("click", () => setMenu(false));
    });

    document.addEventListener("keydown", (e) => {
        if (e.key === "Escape" && !menu.hidden) setMenu(false);
    });
})();

/* ============================================================
   SCHEDE (showcase, Easy Work, SkyFly)
   Controller generico: ogni wrapper [data-tabs] contiene pulsanti
   [role="tab"][data-tab] e pannelli [data-panel].
   ============================================================ */
(function () {
    document.querySelectorAll("[data-tabs]").forEach((root) => {
        const tabs = Array.from(root.querySelectorAll('[role="tab"][data-tab]'));
        const panels = Array.from(root.querySelectorAll("[data-panel]"));
        if (!tabs.length) return;

        const sideItems = Array.from(root.querySelectorAll("[data-side]"));

        // Attiva la scheda richiesta, mostra il pannello corrispondente e allinea la barra laterale.
        function select(name, focusTab) {
            tabs.forEach((tab) => {
                const on = tab.dataset.tab === name;
                tab.setAttribute("aria-selected", String(on));
                tab.tabIndex = on ? 0 : -1;
                if (on && focusTab) tab.focus();
            });
            panels.forEach((panel) => {
                panel.hidden = panel.dataset.panel !== name;
            });
            sideItems.forEach((item) => {
                const on = item.dataset.side === name;
                item.classList.toggle("is-active", on);
                if (item.tagName === "BUTTON") item.setAttribute("aria-pressed", String(on));
            });
        }

        tabs.forEach((tab, index) => {
            tab.addEventListener("click", () => select(tab.dataset.tab, false));
            tab.addEventListener("keydown", (e) => {
                if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
                e.preventDefault();
                const next = (index + (e.key === "ArrowRight" ? 1 : -1) + tabs.length) % tabs.length;
                select(tabs[next].dataset.tab, true);
            });
        });

        sideItems.forEach((item) => {
            item.addEventListener("click", () => select(item.dataset.side, false));
        });

        const initialTab = tabs.find((t) => t.getAttribute("aria-selected") === "true") || tabs[0];
        select(initialTab.dataset.tab, false);
    });
})();

/* ============================================================
   INTERRUTTORE TEMA (scuro / chiaro)
   Usa le palette chiara e scura tramite <html data-theme="...">.
   Il tema chiaro è il predefinito; la scelta viene salvata in localStorage
   ("portfolio-theme-v2"). Il pulsante è un interruttore ("Tema scuro")
   il cui stato aria-checked segue il tema attivo.
   ============================================================ */
(function () {
    var STORAGE_KEY = "portfolio-theme-v2";
    var root = document.documentElement;
    var btn = document.getElementById("themeBtn");
    if (!btn) return;

    function applyTheme(theme) {
        if (theme !== "dark" && theme !== "light") theme = "light";
        root.setAttribute("data-theme", theme);
        try { window.__portfolioTheme = theme; } catch (e) { /* ignora */ }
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
            // Ignora gli errori di storage: il tema vale comunque per questa sessione.
        }
    }

    btn.addEventListener("click", function () {
        applyTheme(root.getAttribute("data-theme") === "light" ? "dark" : "light");
    });

    var saved = "light";
    try { saved = localStorage.getItem(STORAGE_KEY) || "light"; } catch (e) { /* ignora */ }
    applyTheme(saved);
})();

/* ============================================================
   DEMO FLUSSO OPERATIVO (tutte le pagine progetto)
   "Guarda il flusso" fa scorrere le fasi mentre è in riproduzione e
   cambia etichetta tra Guarda / Ferma.
   ============================================================ */
(function () {
    const flow = document.querySelector("[data-flow-demo], [data-athena-flow]");
    const playBtn = document.querySelector("[data-flow-play]");
    if (!flow) return;

    const steps = Array.from(flow.querySelectorAll("[data-flow-step]"));
    const playLabel = playBtn ? playBtn.querySelector("[data-i18n]") : null;
    let timer = null;
    let current = 0;

    function setStep(index) {
        current = index;
        steps.forEach((step, i) => {
            step.classList.toggle("is-active", i === index);
            step.classList.toggle("is-done", i < index);
        });
    }

    function setPlayLabel(playing) {
        if (!playLabel) return;
        var lang = document.documentElement.getAttribute("lang");
        var en = playing ? "Stop the flow" : "Watch the flow";
        var it = playing ? "Ferma il flusso" : "Guarda il flusso";
        var es = playing ? "Detener el flujo" : "Ver el flujo";
        playLabel.textContent = lang === "it" ? it : lang === "es" ? es : en;
    }

    function stopFlow() {
        if (timer) window.clearInterval(timer);
        timer = null;
        flow.classList.remove("is-playing");
        if (playBtn) playBtn.setAttribute("aria-pressed", "false");
        setPlayLabel(false);
    }

    function startFlow() {
        if (timer) window.clearInterval(timer);
        timer = null;
        flow.classList.add("is-playing");
        if (playBtn) playBtn.setAttribute("aria-pressed", "true");
        setPlayLabel(true);
        setStep(0);
        timer = window.setInterval(() => {
            setStep((current + 1) % steps.length);
        }, 950);
    }

    if (playBtn) {
        playBtn.addEventListener("click", () => {
            if (flow.classList.contains("is-playing")) stopFlow();
            else startFlow();
        });
    }
    if (steps.length) setStep(0);
})();

/* ============================================================
   PAGINA ESGATE: righe tri-stato, righe selezionabili, condizioni
   del gate di emissione e stepper KPI della dashboard.
   ============================================================ */
(function () {
    function esgateLang() {
        var lang = document.documentElement.getAttribute("lang");
        return lang === "it" || lang === "es" ? lang : "en";
    }
    function esgateCycleLabels() {
        var lang = esgateLang();
        if (lang === "it") return ["Vero", "Falso", "Da verificare"];
        if (lang === "es") return ["Verdadero", "Falso", "Por verificar"];
        return ["True", "False", "To verify"];
    }
    function esgateGateStatusLabels() {
        var lang = esgateLang();
        if (lang === "it") return ["Completo", "Parziale"];
        if (lang === "es") return ["Completo", "Parcial"];
        return ["Complete", "Partial"];
    }
    document.querySelectorAll("[data-esgate-cycle]").forEach((row) => {
        const state = row.querySelector(".esgate-state");
        if (!state) return;
        const classes = ["is-true", "is-false", "is-unknown"];
        const cycle = () => {
            let idx = classes.findIndex((cls) => state.classList.contains(cls));
            idx = (idx + 1) % classes.length;
            classes.forEach((cls) => state.classList.remove(cls));
            state.classList.add(classes[idx]);
            state.textContent = esgateCycleLabels()[idx];
        };
        const onKey = (e) => {
            if (e.key === " " || e.key === "Enter") {
                e.preventDefault();
                cycle();
            }
        };
        row.addEventListener("click", cycle);
        row.addEventListener("keydown", onKey);
    });

    document.querySelectorAll("[data-esgate-select]").forEach((row) => {
        const toggle = () => {
            const on = row.getAttribute("aria-pressed") !== "true";
            row.setAttribute("aria-pressed", String(on));
            row.classList.toggle("is-selected", on);
        };
        row.addEventListener("click", toggle);
        row.addEventListener("keydown", (e) => {
            if (e.key === " " || e.key === "Enter") {
                e.preventDefault();
                toggle();
            }
        });
    });

    document.querySelectorAll("[data-esgate-gate]").forEach((row) => {
        const state = row.querySelector(".esgate-state");
        const card = row.closest(".esgate-method-card");
        const status = card && card.querySelector("[data-esgate-gate-status]");
        if (!state) return;
        const toggle = () => {
            const ok = !state.classList.contains("is-true");
            state.classList.toggle("is-true", ok);
            state.classList.toggle("is-false", !ok);
            state.textContent = ok ? "OK" : "NO";
            if (status && card) {
                const allOk = Array.from(card.querySelectorAll("[data-esgate-gate] .esgate-state"))
                    .every((s) => s.classList.contains("is-true"));
                const labels = esgateGateStatusLabels();
                status.classList.toggle("is-true", allOk);
                status.classList.toggle("is-unknown", !allOk);
                status.classList.remove("is-false");
                status.textContent = allOk ? labels[0] : labels[1];
            }
        };
        row.addEventListener("click", toggle);
        row.addEventListener("keydown", (e) => {
            if (e.key === " " || e.key === "Enter") {
                e.preventDefault();
                toggle();
            }
        });
    });

    document.querySelectorAll("[data-esgate-metric]").forEach((metric) => {
        const valueEl = metric.querySelector(".esgate-metric-value");
        if (!valueEl) return;
        const step = parseFloat(metric.dataset.step || "1");
        const min = parseFloat(metric.dataset.min || "0");
        const max = parseFloat(metric.dataset.max || "9999");
        const decimals = parseInt(metric.dataset.decimals || "0", 10);
        let current = parseFloat(metric.dataset.value || "0");
        const render = () => {
            valueEl.textContent = current.toLocaleString("en-US", {
                minimumFractionDigits: decimals,
                maximumFractionDigits: decimals,
            });
        };
        metric.querySelectorAll(".esgate-step-btn").forEach((btn) => {
            btn.addEventListener("click", (e) => {
                e.stopPropagation();
                const dir = parseInt(btn.dataset.dir || "1", 10);
                current = Math.min(max, Math.max(min, current + dir * step));
                metric.dataset.value = String(current);
                render();
                valueEl.classList.remove("bump");
                void valueEl.offsetWidth;
                valueEl.classList.add("bump");
                window.setTimeout(() => valueEl.classList.remove("bump"), window.__CONFIG.bumpMs);
            });
        });
    });
})();
