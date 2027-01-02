/* Generato da scripts/build.mjs per autotriage — modifica i moduli in src/scripts/. */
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
   STEPPER CONTATORE CONDIVISI (.sky-metric)
   Ogni .sky-metric è un contatore indipendente con i propri limiti.
   ============================================================ */
(function () {
    function formatSky(value, unit) {
        const grouped = Number(value).toLocaleString("en-US");
        return grouped + unit;
    }

    document.querySelectorAll(".sky-metric").forEach((metric) => {
        const valueEl = metric.querySelector(".sky-value");
        if (!valueEl) return;
        const step = parseInt(metric.dataset.step || String(window.__CONFIG.skyDefaultStep), 10);
        const min = parseInt(metric.dataset.min || String(window.__CONFIG.skyDefaultMin), 10);
        const max = parseInt(metric.dataset.max || String(window.__CONFIG.skyDefaultMax), 10);
        const unit = metric.dataset.unit || "";
        let current = parseInt(metric.dataset.value || "0", 10);

        metric.querySelectorAll(".sky-btn").forEach((btn) => {
            btn.addEventListener("click", (e) => {
                e.stopPropagation();
                const dir = parseInt(btn.dataset.dir || "1", 10);
                current = Math.min(max, Math.max(min, current + dir * step));
                metric.dataset.value = String(current);
                valueEl.textContent = formatSky(current, unit);
                valueEl.classList.remove("bump");
                void valueEl.offsetWidth;
                valueEl.classList.add("bump");
                window.setTimeout(() => valueEl.classList.remove("bump"), window.__CONFIG.bumpMs);
            });
        });
    });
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
   PAGINA AUTOTRIAGE NLP: demo classificatore hero, stepper priorità,
   pillola priorità unificata e token priorità ibrida.
   ============================================================ */
(function () {
    var LABELS = {
        en: {
            "autotriage.cat.tech": "Technical",
            "autotriage.cat.admin": "Administrative",
            "autotriage.cat.sales": "Commercial",
            "autotriage.prio.high": "High",
            "autotriage.prio.medium": "Medium",
            "autotriage.prio.low": "Low",
        },
        it: {
            "autotriage.cat.tech": "Tecnico",
            "autotriage.cat.admin": "Amministrativo",
            "autotriage.cat.sales": "Commerciale",
            "autotriage.prio.high": "Alta",
            "autotriage.prio.medium": "Media",
            "autotriage.prio.low": "Bassa",
        },
        es: {
            "autotriage.cat.tech": "Técnico",
            "autotriage.cat.admin": "Administrativo",
            "autotriage.cat.sales": "Comercial",
            "autotriage.prio.high": "Alta",
            "autotriage.prio.medium": "Media",
            "autotriage.prio.low": "Baja",
        },
    };
    function atText(key) {
        var lang = document.documentElement.getAttribute("lang") || "en";
        return (LABELS[lang] && LABELS[lang][key]) || LABELS.en[key] || key;
    }
    function esc(value) {
        return String(value).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
    }
    var prioLevels = [
        { key: "autotriage.prio.low", cls: "is-low" },
        { key: "autotriage.prio.medium", cls: "is-medium" },
        { key: "autotriage.prio.high", cls: "is-high" },
    ];
    function syncPrioLevel(box) {
        var level = parseInt(box.dataset.value || "0", 10);
        if (isNaN(level)) level = 0;
        level = Math.max(0, Math.min(2, level));
        box.dataset.value = String(level);
        var label = box.querySelector("[data-at-prio-label]");
        if (!label) return;
        label.textContent = atText(prioLevels[level].key);
        label.className = "at-prio " + prioLevels[level].cls;
    }
    var prioBoxes = Array.prototype.slice.call(document.querySelectorAll("[data-at-prio-level]"));
    prioBoxes.forEach(function (box) {
        box.querySelectorAll(".sky-btn").forEach(function (btn) {
            btn.addEventListener("click", function (e) {
                e.stopPropagation();
                var dir = parseInt(btn.dataset.dir || "1", 10);
                var current = parseInt(box.dataset.value || "0", 10);
                box.dataset.value = String(Math.max(0, Math.min(2, current + dir)));
                syncPrioLevel(box);
            });
        });
        syncPrioLevel(box);
    });

    var demo = document.querySelector("[data-at-demo]");
    if (demo) {
        var samples = [
            { text: "Il server è down e non funzionano i servizi, urgenza!", cat: "tech", prio: "high", confidence: 60.1, probs: { high: 60.1, medium: 21.5, low: 18.3 }, keywords: ["server", "servizi", "down", "urgenza", "funzionano"] },
            { text: "Vorrei informazioni generiche sui vostri prodotti, senza urgenza.", cat: "sales", prio: "low", confidence: 78.0, probs: { high: 6.0, medium: 16.0, low: 78.0 }, keywords: ["informazioni", "prodotti", "senza", "urgenza"] },
            { text: "Ho problemi con il sistema fatturazione per emettere le fatture.", cat: "admin", prio: "medium", confidence: 65.0, probs: { high: 12.0, medium: 65.0, low: 23.0 }, keywords: ["fatturazione", "fatture", "problemi", "sistema"] },
            { text: "La connessione VPN è lenta e non riesco a lavorare da casa.", cat: "tech", prio: "medium", confidence: 58.4, probs: { high: 20.0, medium: 58.4, low: 21.6 }, keywords: ["VPN", "connessione", "lenta", "lavorare"] },
            { text: "Cliente importante che vuole annullare il contratto, gestire subito!", cat: "sales", prio: "high", confidence: 72.0, probs: { high: 72.0, medium: 20.0, low: 8.0 }, keywords: ["cliente", "contratto", "annullare", "subito"] },
        ];
        var current = 0;
        var ticketEl = demo.querySelector("[data-at-ticket-text]");
        var categoryEl = demo.querySelector("[data-at-category]");
        var priorityEl = demo.querySelector("[data-at-priority]");
        var confidenceEl = demo.querySelector("[data-at-confidence]");
        var confidenceBar = demo.querySelector("[data-at-confidence-bar]");
        var keywordsEl = demo.querySelector("[data-at-keywords]");
        var sampleBtns = Array.prototype.slice.call(demo.querySelectorAll("[data-at-sample]"));
        var resultTiles = Array.prototype.slice.call(demo.querySelectorAll(".at-result-tile"));
        function renderSample(index, animate) {
            var s = samples[index];
            if (!s) return;
            current = index;
            if (ticketEl) ticketEl.textContent = s.text;
            if (categoryEl) categoryEl.textContent = atText("autotriage.cat." + s.cat);
            if (priorityEl) {
                priorityEl.textContent = atText("autotriage.prio." + s.prio);
                priorityEl.className = "at-prio is-" + s.prio;
            }
            if (confidenceEl) confidenceEl.textContent = s.confidence.toFixed(1) + "%";
            if (confidenceBar) confidenceBar.style.width = s.confidence.toFixed(1) + "%";
            ["high", "medium", "low"].forEach(function (level) {
                var bar = demo.querySelector("[data-at-prob-" + level + "]");
                var val = demo.querySelector("[data-at-prob-" + level + "-val]");
                if (bar) bar.style.width = s.probs[level].toFixed(1) + "%";
                if (val) val.textContent = s.probs[level].toFixed(1) + "%";
            });
            if (keywordsEl) {
                keywordsEl.innerHTML = s.keywords.map(function (word) {
                    return '<span class="at-keyword">' + esc(word) + "</span>";
                }).join("");
            }
            sampleBtns.forEach(function (btn) {
                btn.classList.toggle("is-active", parseInt(btn.dataset.atSample, 10) === index);
                btn.setAttribute("aria-pressed", String(parseInt(btn.dataset.atSample, 10) === index));
            });
            if (animate) {
                if (ticketEl) {
                    ticketEl.classList.remove("is-refreshing");
                    void ticketEl.offsetWidth;
                    ticketEl.classList.add("is-refreshing");
                    window.setTimeout(function () { ticketEl.classList.remove("is-refreshing"); }, 550);
                }
                resultTiles.forEach(function (tile) {
                    tile.classList.remove("at-bump");
                    void tile.offsetWidth;
                    tile.classList.add("at-bump");
                    window.setTimeout(function () { tile.classList.remove("at-bump"); }, 600);
                });
            }
        }

        sampleBtns.forEach(function (btn) {
            btn.addEventListener("click", function () {
                renderSample(parseInt(btn.dataset.atSample, 10), true);
            });
        });
        var replayBtn = demo.querySelector("[data-at-replay]");
        if (replayBtn) replayBtn.addEventListener("click", function () { renderSample(current, true); });
        renderSample(0, false);
    }

    // Card classificazione unificata: la pillola priorità alterna Alta <-> Bassa.
    document.querySelectorAll("[data-at-f3-priority]").forEach(function (btn) {
        btn.addEventListener("click", function () {
            var low = btn.getAttribute("aria-pressed") !== "true";
            btn.setAttribute("aria-pressed", String(low));
            btn.classList.toggle("is-high", !low);
            btn.classList.toggle("is-low", low);
            var spans = btn.querySelectorAll("[data-i18n]");
            if (spans.length >= 2) {
                spans[0].hidden = low;
                spans[1].hidden = !low;
            }
        });
    });

    // Pulsanti token della priorità ibrida nella card funzionalità.
    document.querySelectorAll("[data-at-token]").forEach(function (btn) {
        btn.addEventListener("click", function () {
            const on = btn.getAttribute("aria-pressed") !== "true";
            btn.setAttribute("aria-pressed", String(on));
            btn.classList.toggle("is-active", on);
        });
    });
})();

/* ============================================================
   TESTO TICKET MODIFICABILE (card funzionalità)
   Il testo del ticket in "Un ticket alla volta" è modificabile solo
   a scopo dimostrativo; mantiene aggiornato il contatore caratteri.
   ============================================================ */
(function () {
    var editable = document.querySelector("[data-at-editable-ticket]");
    if (!editable) return;
    var counter = document.querySelector("[data-at-edit-count]");
    function updateCount() {
        if (counter) counter.textContent = editable.textContent.length + " / 10.000";
    }
    editable.addEventListener("input", updateCount);
    editable.addEventListener("paste", function (e) {
        e.preventDefault();
        var text = (e.clipboardData || window.clipboardData).getData("text");
        if (text) document.execCommand("insertText", false, text);
    });
    updateCount();
})();
