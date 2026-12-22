/**
 * @file script.js
 * @brief Interactive behaviour for the Alex Di Paolo portfolio.
 * @details Handles seven independent concerns:
 *          1. Reveal-on-scroll animations (.animate-on-scroll).
 *          2. Lucide icon initialisation.
 *          3. Project micro-interactions (Athena QR, Easy Work approval,
 *             Sky Fly counters).
 *          4. Active navigation link for the section in view.
 *          5. Fixed header border on scroll + mobile menu toggle.
 *          6. Tabs inside showcase/demo sections.
 *          7. Athena feature rows, "More work" gallery swap and the
 *             English/Italian internationalization persisted in localStorage.
 *          The file is loaded with defer from index.html, so the HTML is already
 *          parsed when it runs. It reads IDs/classes from index.html and relies on
 *          transitions defined in style.css; cookie logic lives in cookie_banner.js.
 * @author Alex Di Paolo
 */

/*
 * Central configuration object exposed on window so other scripts can read or
 * override values. The defaults are merged with any existing window.__CONFIG.
 */
window.__CONFIG = Object.assign(
    {
        // Fraction of an element that must be visible before its animation starts (0-1).
        inViewThreshold: 0.2,
        // Negative bottom margin makes the animation trigger slightly before the viewport edge.
        inViewRootMargin: "0px 0px -10% 0px",
        // Duration in milliseconds of the temporary blue flash on Sky Fly values.
        bumpMs: 350,
        // Fallbacks used when a .sky-metric element has no matching data-* attribute.
        skyDefaultStep: 1,
        skyDefaultMin: 0,
        skyDefaultMax: 9999,
    },
    window.__CONFIG || {}
);

/* ============================================================
   1. REVEAL-ON-SCROLL ANIMATIONS
   Elements marked .animate-on-scroll stay paused until an
   IntersectionObserver adds .animate when they enter the viewport.
   ============================================================ */
(function () {
    const style = document.createElement("style");
    style.textContent = `
/* Default state: the animation stays paused until the element is visible. */
.animate-on-scroll { animation-play-state: paused !important; }

/* When JS adds .animate, the animation starts running. */
.animate-on-scroll.animate { animation-play-state: running !important; }
`;
    document.head.appendChild(style);

    const once = true;

    if (!window.__inViewIO) {
        window.__inViewIO = new IntersectionObserver((entries) => {
            entries.forEach((entry) => {
                if (entry.isIntersecting) {
                    const el = entry.target;
                    el.classList.add("animate");

                    // complete() adds .anim-complete so the element keeps its final state.
                    const complete = () => el.classList.add("anim-complete");
                    el.addEventListener("animationend", complete, { once: true });

                    const cs = getComputedStyle(el);
                    const delay = parseFloat(cs.animationDelay) || 0;
                    const duration = parseFloat(cs.animationDuration) || 0;
                    window.setTimeout(complete, (delay + duration) * 1000 + 100);

                    if (once) window.__inViewIO.unobserve(el);
                }
            });
        }, { threshold: window.__CONFIG.inViewThreshold, rootMargin: window.__CONFIG.inViewRootMargin });
    }

    /**
     * @description Starts observing every element that matches a selector so
     *   its entrance animation runs when it enters the viewport.
     * @param {string} [selector=".animate-on-scroll"] - CSS selector of the elements to observe.
     * @returns {void} Nothing.
     */
    window.initInViewAnimations = function (selector = ".animate-on-scroll") {
        document.querySelectorAll(selector).forEach((el) => {
            window.__inViewIO.observe(el);
        });
    };

    document.addEventListener("DOMContentLoaded", () => initInViewAnimations());
})();

/* ============================================================
   2. LUCIDE ICONS
   ============================================================ */
lucide.createIcons();

/* ============================================================
   3. PROJECT MICRO-INTERACTIONS
   Athena QR zoom, Easy Work approval toggle and Sky Fly counters.
   ============================================================ */
(function () {
    // QR zoom: every .js-qr-zoom button toggles .qr-zoomed and keeps ARIA state in sync.
    // Used by the Athena card and the Athena deep-dive panel.
    document.querySelectorAll(".js-qr-zoom").forEach((btn) => {
        btn.addEventListener("click", () => {
            const zoomed = btn.classList.toggle("qr-zoomed");
            btn.setAttribute("aria-pressed", String(zoomed));
            btn.setAttribute("aria-label", zoomed ? "Shrink QR Museum Pass" : "Zoom Museum Pass QR");
        });
    });

    // Easy Work approval demo: every .approval-toggle works inside its own
    // [data-approval-demo] scope (card + deep-dive panel), updating the label
    // lines and the [data-status-pill] pill in the active language.
    function approvalStrings(approved) {
        var lang = document.documentElement.getAttribute("lang") === "it" ? "it" : "en";
        if (lang === "it") {
            return approved
                ? { text: "Approvato dal manager", sub: "09 giu · 10:12", pill: "In attesa" }
                : { text: "Manager non approvato", sub: "09 giu · 10:14 · Rifiutato", pill: "Rifiutato" };
        }
        return approved
            ? { text: "Manager approved", sub: "09 Jun · 10:12", pill: "Pending" }
            : { text: "Manager not approved", sub: "09 Jun · 10:14 · Rejected", pill: "Rejected" };
    }

    function syncApproval(approvalBtn) {
        var scope = approvalBtn.closest("[data-approval-demo]") || document;
        var statusPill = scope.querySelector("[data-status-pill]");
        var textEl = approvalBtn.querySelector(".approval-text");
        var subEl = approvalBtn.querySelector(".approval-sub");
        var approved = approvalBtn.classList.contains("is-approved");
        var str = approvalStrings(approved);

        if (textEl) textEl.textContent = str.text;
        if (subEl) subEl.textContent = str.sub;

        // Status pill: amber "Pending / In attesa" when approved, red "Rejected / Rifiutato" otherwise.
        if (statusPill) {
            statusPill.textContent = str.pill;
            statusPill.classList.toggle("bg-amber-500/15", approved);
            statusPill.classList.toggle("text-amber-700", approved);
            statusPill.classList.toggle("bg-red-500/15", !approved);
            statusPill.classList.toggle("text-red-600", !approved);
        }
    }

    document.querySelectorAll(".approval-toggle").forEach((approvalBtn) => {
        approvalBtn.addEventListener("click", () => {
            var nowApproved = !approvalBtn.classList.contains("is-approved");
            // CSS shows the check icon in .is-approved and the x icon in .is-denied.
            approvalBtn.classList.toggle("is-approved", nowApproved);
            approvalBtn.classList.toggle("is-denied", !nowApproved);
            approvalBtn.setAttribute("aria-pressed", String(nowApproved));
            syncApproval(approvalBtn);
        });
        syncApproval(approvalBtn);
    });

    // Used by the i18n module to refresh the dynamic approval labels on language change.
    window.__refreshApprovals = function () {
        document.querySelectorAll(".approval-toggle").forEach(syncApproval);
    };

    /**
     * @description Formats a counter value with thousands separators and
     *   appends the optional unit.
     * @param {number|string} value - Numeric value to display.
     * @param {string} unit - Suffix such as " h" (may be empty).
     * @returns {string} The formatted value, e.g. "1,240 h".
     */
    function formatSky(value, unit) {
        const grouped = Number(value).toLocaleString("en-US");
        return grouped + unit;
    }

    // Each .sky-metric is an independent counter with its own limits.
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
   4. ACTIVE NAVIGATION LINK
   Highlights the nav link whose section crosses the middle band
   of the viewport. Desktop and mobile links share data-nav.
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
   5. HEADER SCROLL BORDER + MOBILE MENU
   The fixed header always stays visible; once the page is
   scrolled it gains a hairline bottom border (.is-scrolled).
   ============================================================ */
(function () {
    const header = document.getElementById("siteHeader");
    if (header) {
        let ticking = false;
        const update = () => {
            ticking = false;
            header.classList.toggle("is-scrolled", (window.scrollY || 0) > 8);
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
        update();
    }

    // Mobile menu toggle.
    const btn = document.getElementById("mobileMenuBtn");
    const menu = document.getElementById("mobileMenu");
    if (!btn || !menu) return;

    function setMenu(open) {
        btn.setAttribute("aria-expanded", String(open));
        btn.setAttribute("aria-label", open ? "Close menu" : "Open menu");
        menu.hidden = !open;
    }

    btn.addEventListener("click", () => {
        setMenu(menu.hidden);
    });

    // Close the menu when a link inside it is chosen.
    menu.querySelectorAll("a").forEach((a) => {
        a.addEventListener("click", () => setMenu(false));
    });

    // Close on Escape.
    document.addEventListener("keydown", (e) => {
        if (e.key === "Escape" && !menu.hidden) setMenu(false);
    });
})();

/* ============================================================
   6. TABS (showcase, Easy Work, Sky Fly)
   Generic controller: every [data-tabs] wrapper contains
   [role="tab"][data-tab] buttons and [data-panel] panels.
   ============================================================ */
(function () {
    document.querySelectorAll("[data-tabs]").forEach((root) => {
        const tabs = Array.from(root.querySelectorAll('[role="tab"][data-tab]'));
        const panels = Array.from(root.querySelectorAll("[data-panel]"));
        if (!tabs.length) return;

        const sideItems = Array.from(root.querySelectorAll("[data-side]"));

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
            // Keep the mock sidebar highlight in sync with the active module.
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

        // Sidebar menu items are clickable shortcuts for the same tabs.
        sideItems.forEach((item) => {
            item.addEventListener("click", () => select(item.dataset.side, false));
        });

        // Sync initial state (active sidebar item + visible panel) on load.
        const initialTab = tabs.find((t) => t.getAttribute("aria-selected") === "true") || tabs[0];
        select(initialTab.dataset.tab, false);
    });
})();

/* ============================================================
   7. ATHENA FEATURE ROWS + GALLERY SWAP
   ============================================================ */
(function () {
    // Athena: selectable rows highlight the active module label on the pass.
    const list = document.querySelector("[data-feature-list]");
    const moduleLabel = document.getElementById("athenaModule");
    if (list) {
        const rows = Array.from(list.querySelectorAll(".feature-row"));
        const labelFor = (row) => {
            const label = row.querySelector(".feature-label");
            return (label && label.textContent.trim()) || row.dataset.moduleLabel || "";
        };
        const selectRow = (row) => {
            rows.forEach((r) => {
                const on = r === row;
                r.classList.toggle("is-active", on);
                r.setAttribute("aria-pressed", String(on));
            });
            if (moduleLabel) moduleLabel.textContent = labelFor(row);
        };
        rows.forEach((row) => {
            row.addEventListener("click", () => selectRow(row));
        });
        // Refresh the preview label when the language changes (i18n module).
        window.__refreshAthenaFeature = () => {
            const active = list.querySelector(".feature-row.is-active");
            if (active) selectRow(active);
        };
    }

    // "More work" gallery: main slot + two side slots; clicking a side tile swaps it in.
    const main = document.getElementById("galleryMain");
    const sideWrap = document.getElementById("gallerySide");
    if (!main || !sideWrap) return;

    const slots = Array.from(sideWrap.querySelectorAll(".gallery-slot"));
    const tiles = Array.from(document.querySelectorAll(".gallery-tile"));
    if (tiles.length < 3) return;

    // Distribute initial tiles: first tile in main, the others in the side slots.
    tiles.forEach((tile, i) => {
        tile.hidden = false;
        if (i === 0) main.appendChild(tile);
        else if (slots[i - 1]) slots[i - 1].appendChild(tile);
    });

    function swapIntoMain(tile) {
        const parent = tile.parentElement;
        if (!parent || parent === main) return;
        const currentMain = main.querySelector(".gallery-tile");
        if (!currentMain) return;
        parent.appendChild(currentMain);
        main.appendChild(tile);
    }

    tiles.forEach((tile) => {
        tile.addEventListener("click", (e) => {
            // Let links and the interactive ESG rows keep working inside the tile.
            if (e.target.closest("a, button, .esg-row")) return;
            swapIntoMain(tile);
        });
        tile.addEventListener("keydown", (e) => {
            if (e.target !== tile) return;
            if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                swapIntoMain(tile);
            }
        });
    });
})();

/* ============================================================
   7b. ATHENA PRODUCT PAGE (journey flow + suggestion widget)
   Only runs on athena.html where these elements exist.
   ============================================================ */
(function () {
    // "Watch the flow" demo: cycles the four journey steps while playing.
    const flow = document.querySelector("[data-flow-demo], [data-athena-flow]");
    const playBtn = document.querySelector("[data-flow-play]");
    if (flow) {
        const steps = Array.from(flow.querySelectorAll("[data-flow-step]"));
        let timer = null;
        let current = 0;

        function setStep(index) {
            current = index;
            steps.forEach((step, i) => {
                step.classList.toggle("is-active", i === index);
                step.classList.toggle("is-done", i < index);
            });
        }

        function stopFlow() {
            if (timer) window.clearInterval(timer);
            timer = null;
            flow.classList.remove("is-playing");
            if (playBtn) playBtn.setAttribute("aria-pressed", "false");
        }

        function startFlow() {
            stopFlow();
            flow.classList.add("is-playing");
            if (playBtn) playBtn.setAttribute("aria-pressed", "true");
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
    }

    // Audit suggestion widget: accept or dismiss the MFA suggestion.
    const suggestion = document.querySelector("[data-athena-suggestion]");
    if (suggestion) {
        const result = suggestion.querySelector("[data-suggestion-result]");
        const actions = Array.from(suggestion.querySelectorAll("[data-suggestion-action]"));

        function suggestionText(action) {
            const lang = document.documentElement.getAttribute("lang") === "it" ? "it" : "en";
            if (lang === "it") {
                return action === "enable"
                    ? "MFA attiva per tutti gli operatori."
                    : "Suggerimento rimandato.";
            }
            return action === "enable"
                ? "MFA enabled for all operators."
                : "Suggestion dismissed.";
        }

        actions.forEach((btn) => {
            btn.addEventListener("click", () => {
                const action = btn.dataset.suggestionAction;
                suggestion.dataset.state = action;
                actions.forEach((b) => { b.disabled = true; });
                if (result) {
                    result.textContent = suggestionText(action);
                    result.hidden = false;
                }
            });
        });

        // Keep the result message in sync when the language changes.
        window.__refreshAthenaSuggestion = () => {
            if (suggestion.dataset.state && result) {
                result.textContent = suggestionText(suggestion.dataset.state);
            }
        };
    }
})();

/* ============================================================
   8. THEME TOGGLE (dark / light)
   Uses Grok's light and dark palettes via <html data-theme="...">.
   Dark is the default for this test build; the choice is persisted
   in localStorage ("portfolio-theme").
   ============================================================ */
(function () {
    var STORAGE_KEY = "portfolio-theme";
    var root = document.documentElement;
    var btn = document.getElementById("themeBtn");
    if (!btn) return;

    /**
     * @description Applies a theme: sets data-theme, the meta theme-color
     *   and keeps the toggle button accessible state in sync.
     * @param {string} theme - "dark" or "light".
     * @returns {void} Nothing.
     */
    function applyTheme(theme) {
        if (theme !== "light") theme = "dark";
        root.setAttribute("data-theme", theme);
        try { window.__portfolioTheme = theme; } catch (e) { /* ignore */ }
        var meta = document.querySelector('meta[name="theme-color"]');
        if (meta) meta.setAttribute("content", theme === "light" ? "#f8f8f6" : "#131211");
        var isLight = theme === "light";
        btn.setAttribute("aria-pressed", String(isLight));
        var label = isLight
            ? (window.__i18n && window.__i18n.t("theme.toDark")) || "Switch to dark theme"
            : (window.__i18n && window.__i18n.t("theme.toLight")) || "Switch to light theme";
        btn.setAttribute("aria-label", label);
        try {
            localStorage.setItem(STORAGE_KEY, theme);
        } catch (e) {
            // Ignore storage errors: the theme still applies to this session.
        }
    }

    btn.addEventListener("click", function () {
        applyTheme(root.getAttribute("data-theme") === "light" ? "dark" : "light");
    });

    // Apply the saved (or default dark) theme as early as possible.
    var saved = "dark";
    try { saved = localStorage.getItem(STORAGE_KEY) || "dark"; } catch (e) { /* ignore */ }
    applyTheme(saved);
    // Expose for the i18n module, which refreshes the aria-label on language change.
    window.__applyTheme = applyTheme;
})();

/* ============================================================
   9. INTERNATIONALIZATION (EN default / IT)
   Every translatable element carries data-i18n="key". English
   lives directly in index.html; this module holds the Italian
   strings, swaps text on demand and persists the choice in
   localStorage ("portfolio-lang", default "en").
   Demo mock-up internals (app windows, tables, chats) stay in
   English on purpose: they depict product UIs, not page copy.
   ============================================================ */
(function () {
    var STORAGE_KEY = "portfolio-lang";

    /**
     * Italian strings keyed by the data-i18n attributes in index.html.
     * English is the HTML default, so only Italian needs a dictionary.
     */
    var IT = {
        "nav.home": "Home",
        "nav.projects": "Progetti",
        "nav.process": "Metodo",
        "nav.contact": "Contatti",
        "nav.cv": "CV",

        "hero.eyebrowName": "Alex Di Paolo",
        "hero.eyebrowRole": "Sviluppatore Software · Progettista di Sistemi IT",
        "hero.title": "Software che fa crescere<br class=\"hidden lg:block\"> la tua azienda.",
        "hero.lead": "Sviluppo Full-Stack, Architettura Software e Piattaforme Scalabili.",
        "hero.sub": "Sviluppatore Software e Progettista di Sistemi IT: gestisco l'intero ciclo di vita (SDLC) di ecosistemi web complessi in contesti ingegneristici e realizzo piattaforme gestionali su misura che uniscono robustezza strutturale, scalabilità, interoperabilità ed eccellente esperienza utente.",
        "hero.cta1": "Vedi i progetti",
        "hero.cta2": "Contattami",

        "projects.eyebrow": "Progetti",
        "p1.desc": "Sistema intelligente per la classificazione e la prioritizzazione dei ticket per il supporto enterprise.",
        "p2.desc": "Piattaforma multi-tenant per vendere, gestire e validare abbonamenti museali, utilizzata da Abbonamento Musei e Torino Turismo e Provincia.",
        "p3.desc": "Piattaforma cloud all-in-one per la digitalizzazione dei processi aziendali, con app web e mobile native.",
        "p4.desc": "Moduli software per la digitalizzazione di registri operativi e richieste di intervento nella depurazione delle acque.",
        "p5.desc": "Gestionale verticale per il commercio internazionale di ricambi aeronautici, personalizzato su OpenSTAManager.",
        "p6.desc": "Sito corporate WordPress single-page: identità, servizi, privacy policy, cookie consent e carta intestata ISO 27001.",
        "p6.btn": "Contatti",
        "p7.desc": "Piattaforma per raccogliere, valutare e tracciare i parametri ESG con riproducibilità deterministica.",
        "card.tagMuseum": "Museo",
        "card.museumPass": "Pass museale",
        "card.validAdult": "Valido · Adulto",
        "card.turinTime": "Torino · 12:30",
        "card.accessGranted": "Accesso consentito",
        "card.leaveRequest": "Richiesta ferie",
        "card.leaveDates": "3 giorni · 12–14 giu",
        "card.hrReview": "Revisione HR in attesa",
        "card.awaitingApproval": "In attesa di approvazione",
        "card.tagWater": "Acqua",
        "card.plantReading": "Lettura impianto #1042",
        "card.signed": "Firmato",
        "card.phLine": "pH · Linea A",
        "card.operator": "Operatore · Alex Di Paolo",
        "card.dateTime": "09 giu 14:22",
        "card.pdfReport": "Report PDF generato",
        "card.engine": "Motore AutoTriage",
        "card.t1title": "Stampante non funzionante · Piano 3",
        "card.t1sub": "Classificato come Hardware",
        "card.t1detail": "Assegnazione automatica alla coda Hardware · 98% di confidenza",
        "card.high": "Alta",
        "card.t2title": "Richiesta accesso VPN",
        "card.t2sub": "Classificato come IT / Accessi",
        "card.t2detail": "Pronto per l'approvazione automatica · 94% di confidenza",
        "card.medium": "Media",
        "card.t3title": "Reimposta password",
        "card.t3sub": "Classificato come Account",
        "card.t3detail": "Tutto automatizzato · link self-service inviato",
        "card.low": "Bassa",
        "card.triageSummary": "Riepilogo triage",
        "card.live": "Live",
        "card.tickets": "Ticket",
        "card.autoResolved": "Risolti automaticamente",
        "card.catItAccess": "IT / Accessi",
        "card.avgConfidence": "Confidenza media 96% · ogni decisione spiegata.",
        "card.tagAviation": "Aviazione",
        "card.llp": "Componente a vita limitata",
        "card.timeRemaining": "Tempo rimanente",
        "card.cyclesRemaining": "Cicli rimanenti",
        "card.earItar": "Conforme EAR / ITAR",
        "card.esgAssessment": "Valutazione ESG",
        "card.environment": "Ambiente",
        "card.social": "Sociale",
        "card.dossier": "Dossier tecnico · KPI versionati",

        "athena.nav.overview": "Panoramica",
        "athena.nav.capabilities": "Funzionalità",
        "athena.nav.operations": "In pratica",
        "athena.nav.security": "Sicurezza",
        "athena.nav.contact": "Contattami",
        "athena.nav.back": "Torna al portfolio",

        "athena.hero.eyebrowRole": "Piattaforma multi-tenant per abbonamenti e accessi museali",
        "athena.hero.title": "Dalla vendita all'ingresso in museo,<br class=\"hidden lg:block\"> tutto in un'unica piattaforma.",
        "athena.hero.lead": "Vendite, abbonamenti e controllo accessi per Abbonamento Musei e Torino Turismo e Provincia.",
        "athena.hero.sub": "Athena è la piattaforma multi-tenant che collega punti vendita, musei, e-commerce, app mobile e partner B2B. Prodotti, tariffe, rinnovi, voucher, ingressi e report restano allineati in tempo reale, con un forte isolamento dei dati per ogni organizzazione.",
        "athena.hero.cta1": "Scopri come funziona",
        "athena.hero.cta2": "Parliamo del progetto",
        "athena.hero.panelTitle": "Console operativa",
        "athena.hero.panelLive": "Live",
        "athena.hero.statSales": "Abbonamenti venduti oggi",
        "athena.hero.statEntries": "Ingressi registrati",
        "athena.hero.statChannels": "Canali collegati",
        "athena.hero.feedTitle": "Attività in tempo reale",
        "athena.hero.feedUpdated": "Aggiornato ora",
        "athena.hero.feed1": "Abbonamento #01842 · Accesso registrato",
        "athena.hero.feed2": "Rinnovo completato · Punto vendita",
        "athena.hero.feed3": "Voucher riscattato · Attività",
        "athena.hero.feed4": "Tablet sincronizzato · Sede museale",
        "athena.hero.syncTitle": "Tablet e modalità offline",
        "athena.hero.syncDesc": "I tablet nei musei registrano gli ingressi anche senza connessione e li sincronizzano con Athena alla fine del turno.",
        "athena.hero.trust": "Utilizzata da Associazione Abbonamento Musei e Torino Turismo e Provincia.",
        "athena.pass.title": "Abbonamento Musei",

        "athena.intro.eyebrow": "Il ciclo completo",
        "athena.intro.title": "Dal catalogo all'ingresso in museo.",
        "athena.intro.desc": "Athena accompagna ogni abbonamento lungo tutto il suo ciclo di vita: configurazione di prodotti e tariffe, vendita o rinnovo, emissione della card, registrazione degli ingressi e reportistica.",
        "athena.intro.watch": "Guarda il flusso",
        "athena.flow.panel": "Athena · flusso end-to-end",
        "athena.flow.live": "API e sincronizzazione",
        "athena.flow.s1title": "Catalogo",
        "athena.flow.s1sub": "Prodotti, percorsi e tariffe",
        "athena.flow.s2title": "Vendita",
        "athena.flow.s2sub": "Backoffice, e-commerce, API",
        "athena.flow.s3title": "Card",
        "athena.flow.s3sub": "Fisica o virtuale, con QR",
        "athena.flow.s4title": "Accesso",
        "athena.flow.s4sub": "Tablet, regole e report",
        "athena.flow.note": "Le API collegano backoffice, e-commerce, app e partner B2B; i tablet nei musei sincronizzano gli ingressi anche dopo un turno offline.",

        "athena.cap.eyebrow": "Cosa fa Athena",
        "athena.cap.title": "Tutti i processi del network museale, in un unico sistema.",
        "athena.cap.desc": "Moduli collegati tra loro, configurabili per organizzazione e accessibili in base al ruolo: ogni area lavora sugli stessi dati, senza doppioni né passaggi manuali.",
        "athena.f1.tag": "Vendite",
        "athena.f1.title": "Vendita e rinnovi su ogni canale",
        "athena.f1.desc": "Backoffice, e-commerce, agenzie e API partner lavorano sullo stesso catalogo di prodotti, percorsi e tariffe. Abbonamenti nuovi, rinnovi, duplicati, gift e attività seguono un flusso guidato fino a pagamento, ricevuta e fattura.",
        "athena.f1.panel": "Canali di vendita",
        "athena.f1.backoffice": "Backoffice",
        "athena.f1.ecommerce": "E-commerce",
        "athena.f1.agencies": "Agenzie e rivenditori",
        "athena.f1.app": "App mobile",
        "athena.f1.partners": "Partner B2B",
        "athena.f1.tablet": "Tablet musei",
        "athena.f1.today": "vendite oggi",
        "athena.f2.tag": "Abbonati e card",
        "athena.f2.title": "Abbonati, abbonamenti e card in un unico posto",
        "athena.f2.desc": "Anagrafiche, rinnovi, duplicati, proroghe e fusione account. Il magazzino card traccia card fisiche e virtuali, lotti, seriali e codici QR, mentre l'associazione all'abbonamento è un passaggio guidato.",
        "athena.f2.panel": "Scheda abbonato",
        "athena.f2.active": "Attivo",
        "athena.f2.plan": "Abbonamento Musei · Piemonte",
        "athena.f2.row1": "Card virtuale · NCC73401842",
        "athena.f2.row2": "Rinnovo 12 mesi · scad. 31/12/2027",
        "athena.f2.row3": "Proroghe e fusione account",
        "athena.f3.tag": "Voucher e attività",
        "athena.f3.title": "Voucher, gift e attività senza fogli di calcolo",
        "athena.f3.desc": "Voucher di rinnovo, codice amico, PASS60, gift e attività prenotabili: Athena valida i codici, applica i vincoli di utilizzo e traccia vendite, riscatti e storni.",
        "athena.f3.panel": "Voucher",
        "athena.f3.valid": "Valido",
        "athena.f3.codeNote": "Codice associato al codice fiscale dell'intestatario",
        "athena.f3.r1": "Voucher rinnovo e codice amico",
        "athena.f3.uses1": "1 uso",
        "athena.f3.r2": "Attività e prenotazioni",
        "athena.f3.seats3": "3 posti",
        "athena.f3.r3": "Storno e riattivazione tracciati",
        "athena.f4.tag": "Accessi e tablet",
        "athena.f4.title": "Controllo accessi nei musei, anche offline",
        "athena.f4.desc": "Registrazione ingressi da web e tablet Android: l'app dedicata lavora su una base dati locale, continua a validare gli abbonamenti senza connessione e sincronizza gli ingressi a fine turno. Le regole di accesso e anti-passback restano centralizzate.",
        "athena.f4.panel": "Tablet museale · Sala A",
        "athena.f4.online": "Sincronizzato",
        "athena.f4.scan": "Scansiona abbonamento",
        "athena.f4.mode": "App Android · database locale",
        "athena.f4.row1": "Abbonamento #01842 · Accesso registrato",
        "athena.f4.row2": "Abbonamento #01839 · Accesso registrato",
        "athena.f4.row3": "Coda offline · 12 ingressi sincronizzati",
        "athena.f4.note": "Regole di accesso e anti-passback applicate in modo centralizzato.",
        "athena.f5.tag": "Report e contabilità",
        "athena.f5.title": "Numeri sempre aggiornati, conti in ordine",
        "athena.f5.desc": "Report di chiusura, incassi, accessi, attività, voucher, abbonati e card utilizzate. Documenti contabili, ricevute e fatture multi-BU nascono direttamente dai dati di vendita, senza riconciliazioni manuali.",
        "athena.f5.panel": "Report e contabilità",
        "athena.f5.updated": "Aggiornato",
        "athena.f5.kpiRevenue": "Incassi oggi",
        "athena.f5.kpiEntries": "Ingressi",
        "athena.f5.r1": "Report chiusura e incassi",
        "athena.f5.r2": "Ricevute e documenti contabili",
        "athena.f5.r3": "Fatture multi-BU",
        "athena.f5.ready": "Pronti",
        "athena.f5.issued": "Emesse",
        "athena.f6.tag": "Integrazioni e API",
        "athena.f6.title": "Un ecosistema aperto, collegato via API",
        "athena.f6.desc": "API REST v2 documentate in OpenAPI, autenticazione OAuth2 con Laravel Passport e token dedicati per ogni partner. Athena dialoga con e-commerce, app mobile, piattaforme OTA, CRM e servizi esterni come il Passaporto Culturale.",
        "athena.f6.panel": "Integrazioni",
        "athena.f6.connected": "Collegato",
        "athena.f6.web": "E-commerce",
        "athena.f6.webMsg": "Nuovo ordine ricevuto.",
        "athena.f6.app": "Athena",
        "athena.f6.appMsg": "Vendita registrata, card emessa.",
        "athena.f6.mobile": "App mobile",
        "athena.f6.mobileMsg": "Abbonamento aggiornato.",

        "athena.tour.eyebrow": "Tour del prodotto",
        "athena.tour.badge": "Dati di esempio",
        "athena.tour.title": "Uno sguardo dentro Athena.",
        "athena.tour.desc": "Una selezione di schermate del backoffice e del portale API, riadattata con lo stile del portfolio e popolata con dati di esempio: nessuna informazione reale di Athena o dei suoi clienti.",
        "athena.tour.s1title": "Abbonamenti",
        "athena.tour.s1desc": "Ricerca, filtri e lista degli abbonamenti con stato e scadenza.",
        "athena.tour.s2title": "Accesso Musei",
        "athena.tour.s2desc": "Inserimento del QRCode, scelta del percorso e registrazione dell'ingresso.",
        "athena.tour.s3title": "Gestione abbonamento",
        "athena.tour.s3desc": "Anagrafica prodotto, immagini, listini e configurazione Google Pass.",
        "athena.tour.s4title": "Vendita voucher",
        "athena.tour.s4desc": "Flusso guidato con privacy, punto vendita, riepilogo e generazione del voucher.",
        "athena.tour.s5title": "Regole di accesso",
        "athena.tour.s5desc": "Regole per gruppi e percorsi, prodotti, musei e anti-passback.",
        "athena.tour.s7title": "Musei e sedi",
        "athena.tour.s7desc": "Anagrafica musei, enti di riferimento, filtri e finestra di modifica.",
        "athena.tour.s8title": "Dettaglio account",
        "athena.tour.s8desc": "Dati persona fisica o giuridica, contatti, consensi e collegamento ad abbonamenti e ingressi.",
        "athena.tour.s9title": "Monitoraggio",
        "athena.tour.s9desc": "Registro delle richieste con metodo, path, stato, durata e orario.",
        "athena.tour.s10title": "Report chiusura operatore",
        "athena.tour.s10desc": "Filtri per operatore, sede e intervallo date, con riepiloghi incassi e modalità di pagamento.",
        "athena.tour.s11title": "Documenti contabili",
        "athena.tour.s11desc": "Ricerca fatture per tipo documento, con numero, data, azienda, importo e azioni.",
        "athena.tour.s12title": "Portale API",
        "athena.tour.s12desc": "Documentazione OpenAPI, endpoint di biglietteria e vendite, autenticazione Bearer.",

        "athena.menu.eyebrow": "Tutto il gestionale",
        "athena.menu.badge": "Permessi e capability",
        "athena.menu.title": "Un unico back office, sei aree di lavoro.",
        "athena.menu.desc": "Dall'amministrazione alla contabilità, Athena copre l'intero ciclo operativo. Ogni voce di menu è governata da permessi di ruolo e capability per organizzazione.",
        "athena.menu.g1title": "Amministrazione",
        "athena.menu.g1desc": "Organizzazioni, operatori, dispositivi e operazioni di vendita.",
        "athena.menu.g2title": "Configurazione",
        "athena.menu.g2desc": "Sedi, catalogo, tariffe, loyalty e regole di accesso.",
        "athena.menu.g3title": "Vendita prodotti",
        "athena.menu.g3desc": "Abbonamenti, voucher e attività venduti dal backoffice.",
        "athena.menu.g4title": "Report",
        "athena.menu.g4desc": "Chiusure, accessi, voucher, account e card utilizzate.",
        "athena.menu.g5title": "Accessi Musei",
        "athena.menu.g5desc": "Registrazione ingressi, import, liste e download app.",
        "athena.menu.g6title": "Contabilità",
        "athena.menu.g6desc": "Documenti contabili generati dalle vendite.",
        "athena.menu.i1": "Organizzazioni",
        "athena.menu.i2": "Operatori",
        "athena.menu.i3": "Assegnazione Device",
        "athena.menu.i4": "Inizializza tablet",
        "athena.menu.i5": "Flussi tablet",
        "athena.menu.i6": "Account",
        "athena.menu.i7": "Proroghe",
        "athena.menu.i8": "Import",
        "athena.menu.i9": "Telescope",
        "athena.menu.i10": "Storna abbonamenti",
        "athena.menu.i11": "Storna voucher",
        "athena.menu.i12": "Fusione account",
        "athena.menu.i13": "Storico vendite",
        "athena.menu.i14": "Musei",
        "athena.menu.i15": "Agenzia",
        "athena.menu.i16": "Magazzino Card",
        "athena.menu.i17": "Contratti",
        "athena.menu.i18": "Prodotti",
        "athena.menu.i19": "Percorsi",
        "athena.menu.i20": "Tariffe",
        "athena.menu.i21": "Card sconto",
        "athena.menu.i22": "Premi",
        "athena.menu.i23": "Loyalty",
        "athena.menu.i24": "Badge",
        "athena.menu.i25": "Gestione regole accesso",
        "athena.menu.i26": "Lista Abbonamenti",
        "athena.menu.i27": "Lista Voucher",
        "athena.menu.i28": "Vendita Voucher",
        "athena.menu.i29": "Vendita Attività",
        "athena.menu.i30": "Lista Attività",
        "athena.menu.i31": "Report Chiusura",
        "athena.menu.i32": "Report Attività",
        "athena.menu.i33": "Report Voucher",
        "athena.menu.i34": "Report Accessi",
        "athena.menu.i35": "Report Riepilogo",
        "athena.menu.i36": "Report Account",
        "athena.menu.i37": "Report card utilizzate",
        "athena.menu.i38": "Report Tariffe",
        "athena.menu.i39": "Registra accesso",
        "athena.menu.i40": "Registra accesso mobile",
        "athena.menu.i41": "Lista accessi",
        "athena.menu.i42": "Import accessi",
        "athena.menu.i43": "Elimina accessi",
        "athena.menu.i44": "Download App",
        "athena.menu.i45": "Documenti contabili",

        "athena.ops.eyebrow": "In pratica",
        "athena.ops.title": "Come cambia il lavoro, area per area.",
        "athena.ops.desc": "Dai punti vendita ai musei fino ai partner tecnici: ogni ruolo vede solo ciò che gli serve e lavora sugli stessi dati.",
        "athena.ops.tab1": "Punti vendita",
        "athena.ops.tab2": "Musei e accessi",
        "athena.ops.tab3": "Partner e API",
        "athena.ops.before": "Prima",
        "athena.ops.after": "Dopo",
        "athena.ops.p1title": "Una vendita guidata, dal cliente alla ricevuta.",
        "athena.ops.p1desc": "L'operatore segue un flusso a step: dati dell'intestatario, prodotto e tariffa, accessori, fatturazione, pagamento e associazione della card. Athena controlla disponibilità, regole e permessi mentre l'operatore lavora.",
        "athena.ops.p1before": "Moduli separati, dati reinseriti a mano e controlli manuali sulle carte.",
        "athena.ops.p1after": "Un unico flusso guidato con validazioni in tempo reale, ricevute PDF e invio email.",
        "athena.ops.salesPanel": "Flusso di vendita",
        "athena.ops.step1": "Intestatario e privacy",
        "athena.ops.step2": "Prodotto, tariffa e accessori",
        "athena.ops.step3": "Fatturazione e pagamento",
        "athena.ops.step4": "Card e ricevuta",
        "athena.ops.stepDone": "Fatto",
        "athena.ops.stepActive": "In corso",
        "athena.ops.salesNote": "Ricevute e fatture vengono generate direttamente dalla vendita, pronte da stampare o inviare via email.",
        "athena.ops.p2title": "Ingressi tracciati, anche quando la rete non c'è.",
        "athena.ops.p2desc": "Gli operatori registrano gli accessi da web o tablet. L'app Android lavora con una copia locale dei dati, valida gli abbonamenti e sincronizza gli ingressi al server a fine turno; le regole di accesso e anti-passback restano centralizzate.",
        "athena.ops.p2before": "Registrazioni sparse, dispositivi non allineati e report in ritardo.",
        "athena.ops.p2after": "Tablet sincronizzati, regole centrali e report accessi aggiornati.",
        "athena.ops.gatePanel": "Validazione · Sala A",
        "athena.ops.pass1": "Abbonamento #01842 · Card virtuale",
        "athena.ops.pass2": "Abbonamento #01839 · Pass partner",
        "athena.ops.gateNote": "Validazione online e offline restano allineate: la coda offline viene sincronizzata al server a fine turno.",
        "athena.ops.p3title": "Integrazioni sicure, senza lavori una tantum.",
        "athena.ops.p3desc": "Ogni partner ha credenziali dedicate, scope limitati e un contratto API versionato. Token con scadenza e rotazione, rate limiting e audit trail proteggono gli scambi tra Athena, e-commerce, app e sistemi di terze parti.",
        "athena.ops.p3before": "Scambi fragili, token condivisi e integrazioni difficili da monitorare.",
        "athena.ops.p3after": "API REST v2, OAuth2, token dedicati e monitoraggio centralizzato.",
        "athena.ops.integrationPanel": "Sistemi collegati",
        "athena.ops.nodeWeb": "E-commerce",
        "athena.ops.nodePos": "App mobile",
        "athena.ops.nodePartners": "Partner, OTA e CRM",
        "athena.ops.integrationNote": "Ogni integrazione ha token, scope e limiti di traffico dedicati.",

        "athena.mod.eyebrow": "Aree funzionali",
        "athena.mod.title": "Scegli da dove partire.",
        "athena.mod.desc": "Athena è modulare per organizzazione: ogni ente abilita solo i moduli e le funzioni che gli servono, con permessi granulari per ruolo.",
        "athena.mod.link": "Esplora le funzionalità",
        "athena.mod.m1title": "Vendite e rinnovi",
        "athena.mod.m1desc": "Backoffice, e-commerce, agenzie e API sullo stesso catalogo.",
        "athena.mod.m2title": "Abbonamenti e card",
        "athena.mod.m2desc": "Anagrafiche, rinnovi, duplicati, proroghe, card fisiche e virtuali.",
        "athena.mod.m3title": "Voucher e attività",
        "athena.mod.m3desc": "Voucher, gift, PASS60, attività e prenotazioni.",
        "athena.mod.m4title": "Accessi e tablet",
        "athena.mod.m4desc": "Ingressi, tablet museali offline, regole di accesso e anti-passback.",
        "athena.mod.m5title": "Report e contabilità",
        "athena.mod.m5desc": "Chiusure, incassi, report accessi, documenti contabili e fatture.",
        "athena.mod.m6title": "Integrazioni e API",
        "athena.mod.m6desc": "API REST v2, OAuth2, integrazioni B2B e multi-tenant.",

        "athena.sec.eyebrow": "Sicurezza e multi-tenancy",
        "athena.sec.title": "Sicurezza e isolamento dei dati fin dalla prima richiesta.",
        "athena.sec.desc": "Athena separa i dati per organizzazione e business unit, applica permessi granulari per ruolo e protegge le operazioni critiche con autenticazione forte e piena tracciabilità.",
        "athena.sec.s1title": "Isolamento multi-tenant",
        "athena.sec.s1desc": "Ogni organizzazione e business unit vede solo i propri dati. I moduli si attivano per singolo ente tramite capability configurabili e i permessi sono assegnati ai ruoli, non agli utenti.",
        "athena.sec.s2title": "Autenticazione e API protette",
        "athena.sec.s2desc": "OAuth2 con token Bearer, scadenza e rotazione per i partner, OTP per gli operatori, rate limiting per tipo di utente e HTTPS su tutte le chiamate.",
        "athena.sec.s3title": "Audit e privacy",
        "athena.sec.s3desc": "Log delle operazioni, storico vendite e gestione del consenso privacy accompagnano ogni flusso, per rendere tracciabili attività e adempimenti GDPR.",
        "athena.sec.stackTitle": "Costruita per durare e integrarsi",
        "athena.sec.stackDesc": "Laravel 11, PHP 8.2 e MySQL 8, con OAuth2 (Laravel Passport), API REST documentate in OpenAPI e frontend Blade + Vue. I tablet Android nei musei lavorano anche offline e sincronizzano gli ingressi al server.",
        "athena.sec.link": "Parliamo del progetto",
        "athena.sec.chip7": "Tablet Android",
        "athena.sec.chip8": "Sincronizzazione offline",
        "athena.sec.chip12": "Audit log",

        "athena.cta.eyebrow": "Il progetto",
        "athena.cta.title": "Vuoi approfondire Athena?",
        "athena.cta.desc": "Athena nasce in NETCaring per Abbonamento Musei e Torino Turismo e Provincia. Racconto volentieri architettura, integrazioni e scelte tecniche: contattami o sfoglia il resto del portfolio.",
        "athena.cta.btn1": "Contattami",
        "athena.cta.btn2": "Torna al portfolio",

        "athena.footer.colAthena": "Athena",


        "skyfly.nav.overview": "Panoramica",
        "skyfly.nav.capabilities": "Funzionalità",
        "skyfly.nav.operations": "In pratica",
        "skyfly.nav.security": "Sicurezza e stack",
        "skyfly.nav.contact": "Contattami",
        "skyfly.nav.back": "Torna al portfolio",

        "skyfly.hero.eyebrowRole": "Gestionale verticale per ricambi aeronautici",
        "skyfly.hero.title": "Il tuo trading di ricambi aeronautici,<br class=\"hidden lg:block\"> in un unico gestionale.",
        "skyfly.hero.lead": "Vendite, acquisti, magazzino, documenti e scadenze in un'unica piattaforma verticale.",
        "skyfly.hero.sub": "SkyFly è il gestionale verticale per il commercio internazionale di ricambi aeronautici. Basato su OpenSTAManager e personalizzato per SkyFly, riunisce anagrafiche, articoli, DDT, preventivi, ordini, fatture e documenti in un unico flusso di lavoro.",
        "skyfly.hero.cta1": "Scopri come funziona",
        "skyfly.hero.cta2": "Parliamo del progetto",
        "skyfly.hero.panelTitle": "Dashboard operativa",
        "skyfly.hero.panelLive": "Live",
        "skyfly.hero.statDdtOut": "DDT in uscita",
        "skyfly.hero.statDdtIn": "DDT in entrata",
        "skyfly.hero.statQuotes": "Preventivi",
        "skyfly.hero.statOrders": "Ordini cliente",
        "skyfly.hero.statSupplierOrders": "Ordini fornitore",
        "skyfly.hero.statInvoicesOut": "Fatture di vendita",
        "skyfly.hero.statInvoicesIn": "Fatture di acquisto",
        "skyfly.hero.statNotes": "Note",
        "skyfly.hero.recentTitle": "Documenti recenti",
        "skyfly.hero.feedUpdated": "Aggiornato ora",
        "skyfly.hero.recent1": "Preventivo #8 · Accettato · Cliente Demo",
        "skyfly.hero.recent2": "DDT in uscita #1 · Bozza",
        "skyfly.hero.recent3": "Ordine fornitore #2 · Bozza · USD",
        "skyfly.hero.recent4": "Fattura di vendita #12 · Emessa",
        "skyfly.hero.itemTitle": "Scheda articolo",
        "skyfly.hero.itemCondition": "Overhauled",
        "skyfly.hero.itemName": "Componente demo · Aviation",
        "skyfly.hero.itemSerial": "Serial",
        "skyfly.hero.itemWeight": "Peso",
        "skyfly.hero.itemVolume": "Volume",
        "skyfly.hero.docTitle": "Documento di trasporto",
        "skyfly.hero.docType": "DDT in uscita · Bozza",
        "skyfly.hero.docIncoterms": "Incoterms · DAP",
        "skyfly.hero.docCurrency": "Valuta · USD",
        "skyfly.hero.docWeight": "Peso · 0,00 kg",
        "skyfly.hero.docTotal": "Totale documento",
        "skyfly.hero.trust": "Personalizzato su OpenSTAManager per il trading di ricambi aeronautici di SkyFly.",

        "skyfly.intro.eyebrow": "Il flusso documentale",
        "skyfly.intro.title": "Dal preventivo alla fattura.",
        "skyfly.intro.desc": "SkyFly segue ogni lavoro dall'inizio alla fine: anagrafiche clienti e fornitori, articoli, DDT, ordini e fatture, tutti collegati tra loro.",
        "skyfly.intro.watch": "Guarda il flusso",
        "skyfly.flow.panel": "SkyFly · flusso documentale",
        "skyfly.flow.live": "Documenti collegati",
        "skyfly.flow.s1title": "Anagrafiche",
        "skyfly.flow.s1sub": "Clienti, fornitori, agenti, vettori",
        "skyfly.flow.s2title": "Articoli",
        "skyfly.flow.s2sub": "Part number, condizioni, serial number",
        "skyfly.flow.s3title": "Documenti",
        "skyfly.flow.s3sub": "Preventivi, ordini, DDT",
        "skyfly.flow.s4title": "Fatture",
        "skyfly.flow.s4sub": "Vendita, acquisto, valute",
        "skyfly.flow.note": "I documenti si collegano tra loro: da un preventivo nasce un ordine, da un DDT una fattura, e le quantità evase restano aggiornate.",

        "skyfly.cap.eyebrow": "Cosa fa SkyFly",
        "skyfly.cap.title": "Tutto il ciclo del trading, in un unico sistema.",
        "skyfly.cap.desc": "Moduli verticali che condividono le stesse anagrafiche, gli stessi articoli e gli stessi documenti: nessun dato duplicato, nessun reinserimento, ogni passaggio collegato al successivo.",
        "skyfly.f1.tag": "Vendite e preventivi",
        "skyfly.f1.title": "Preventivi, ordini cliente e fatture di vendita",
        "skyfly.f1.desc": "Crea preventivi con righe, sconti e IVA, monitorane lo stato e trasformali in ordini cliente, DDT e fatture. Filtri, azioni di gruppo, esportazione, copia e stampa sono integrate.",
        "skyfly.f1.panel": "Preventivi",
        "skyfly.f1.count": "6 elementi",
        "skyfly.f1.colNumber": "Numero",
        "skyfly.f1.colName": "Nome",
        "skyfly.f1.colCustomer": "Cliente",
        "skyfly.f1.colStatus": "Stato",
        "skyfly.f1.row1": "Fornitura annuale",
        "skyfly.f1.row2": "Kit ricambi",
        "skyfly.f1.row3": "Servizio overhaul",
        "skyfly.f1.row4": "Trasporto demo",
        "skyfly.f1.customer": "Cliente Demo",
        "skyfly.f1.statusAccepted": "Accettato",
        "skyfly.f1.statusDraft": "Bozza",
        "skyfly.f1.statusInvoiced": "Fatturato",
        "skyfly.f1.actionGroup": "Azioni di gruppo",
        "skyfly.f1.actionExport": "Esporta",
        "skyfly.f2.tag": "Acquisti e ordini fornitore",
        "skyfly.f2.title": "Ordini fornitore, richieste di acquisto e fatture di acquisto",
        "skyfly.f2.desc": "Emetti ordini fornitore con dati fornitore, condizioni di spedizione, Incoterms, valuta, condizioni generali di fornitura e note interne. Gestisci righe, sconti, IVA e quantità evase tra fatture e DDT.",
        "skyfly.f2.panel": "Ordine fornitore · Bozza",
        "skyfly.f2.supplierLabel": "Fornitore",
        "skyfly.f2.supplier": "Fornitore Demo S.R.L.",
        "skyfly.f2.rdaLabel": "Richiesta di acquisto",
        "skyfly.f2.rda": "Stampa richiesta di acquisto (RDA)",
        "skyfly.f2.incoterms": "Incoterms · DAP",
        "skyfly.f2.currency": "Valuta · USD",
        "skyfly.f2.colDescription": "Descrizione",
        "skyfly.f2.colQty": "Q.tà",
        "skyfly.f2.colPrice": "Prezzo unitario",
        "skyfly.f2.colTotal": "Importo",
        "skyfly.f2.item": "Componente demo",
        "skyfly.f2.subtotal": "Imponibile",
        "skyfly.f2.vat": "IVA",
        "skyfly.f2.total": "Totale documento",
        "skyfly.f2.fulfilled": "Quantità evasa: Fattura · DDT · Attività",
        "skyfly.f3.tag": "Magazzino e DDT",
        "skyfly.f3.title": "DDT in uscita e in entrata",
        "skyfly.f3.desc": "Gestisci i movimenti di merce con i dettagli di trasporto: aspetto beni, causale trasporto, tipo spedizione, porto, Incoterms, vettore, data trasporto, peso, volume e valuta. Righe, totali e allegati restano collegati al documento.",
        "skyfly.f3.panel": "DDT in uscita · Bozza",
        "skyfly.f3.warning": "Verifica numerazione e dati destinatario prima della stampa.",
        "skyfly.f3.carrierLabel": "Vettore",
        "skyfly.f3.carrier": "Vettore Demo",
        "skyfly.f3.incotermsLabel": "Incoterms",
        "skyfly.f3.weight": "Peso · 0,00 KG",
        "skyfly.f3.volume": "Volume · 0,00",
        "skyfly.f3.currency": "Valuta · USD",
        "skyfly.f3.total": "Totale documento",
        "skyfly.f4.tag": "Articoli e ricambi",
        "skyfly.f4.title": "Part number, condizioni e serial number",
        "skyfly.f4.desc": "Ogni articolo porta Part Number, categoria, marca, modello, condizione (es. NEW o Overhauled), serial number, ubicazione, garanzia, peso lordo, volume e unità di misura. Prezzi di acquisto e vendita, listino fornitore, sconti e ultimi 20 prezzi completano la scheda.",
        "skyfly.f4.panel": "Articolo · PN-DEMO-001",
        "skyfly.f4.active": "Attivo",
        "skyfly.f4.brandModel": "Marca Demo · Modello Demo",
        "skyfly.f4.category": "Aviation",
        "skyfly.f4.condition": "Overhauled",
        "skyfly.f4.serial": "Serial number",
        "skyfly.f4.grossWeight": "Peso lordo",
        "skyfly.f4.volume": "Volume",
        "skyfly.f4.purchase": "Acquisto",
        "skyfly.f4.listPrice": "Prezzo di listino",
        "skyfly.f4.sale": "Vendita",
        "skyfly.f4.lastPrices": "Ultimi 20 prezzi di acquisto e vendita",
        "skyfly.f5.tag": "Anagrafiche e documenti",
        "skyfly.f5.title": "Un'unica scheda per clienti, fornitori e documenti",
        "skyfly.f5.desc": "Le anagrafiche possono essere clienti, fornitori, entrambi o tecnici, con dati fiscali, sede legale, condizioni di pagamento, banca, IVA, conti e informazioni aggiuntive. L'archivio documentale conserva categorie, descrizioni rich text e allegati PDF.",
        "skyfly.f5.panel": "Scheda anagrafica",
        "skyfly.f5.typeCustomer": "Cliente",
        "skyfly.f5.typeSupplier": "Fornitore",
        "skyfly.f5.company": "Azienda Demo S.R.L.",
        "skyfly.f5.vat": "Partita IVA",
        "skyfly.f5.taxCode": "Codice fiscale",
        "skyfly.f5.website": "Sito web",
        "skyfly.f5.archive": "Gestione documentale",
        "skyfly.f6.tag": "Dashboard e strumenti",
        "skyfly.f6.title": "Dashboard, calendario, promemoria e import",
        "skyfly.f6.desc": "La dashboard riassume i documenti aperti e mette DDT, preventivi, ordini e fatture su un calendario condiviso. Aggiungi promemoria, trascina i documenti per riprogrammarli, importa dati per modulo e gestisci tabelle come Incoterms, condizioni, spedizioni e valute.",
        "skyfly.f6.panel": "Dicembre 2026",
        "skyfly.f6.reminder": "Note · Chiama fornitore",
        "skyfly.f6.import": "Import · Articoli",
        "skyfly.f6.tables": "Tabelle · Incoterms · Conditions · Valute",
        "skyfly.f6.holiday": "Natale",

        "skyfly.ops.eyebrow": "In pratica",
        "skyfly.ops.title": "Come cambia il lavoro, area per area.",
        "skyfly.ops.desc": "Dalle vendite agli acquisti, al magazzino e ai documenti: ogni ufficio lavora sugli stessi dati, con i propri permessi.",
        "skyfly.ops.tab1": "Vendite",
        "skyfly.ops.tab2": "Acquisti e magazzino",
        "skyfly.ops.tab3": "Controllo e strumenti",
        "skyfly.ops.before": "Prima",
        "skyfly.ops.after": "Dopo",
        "skyfly.ops.p1title": "Dal preventivo alla fattura, senza reinserire dati.",
        "skyfly.ops.p1desc": "Crea il preventivo con articoli, quantità, prezzi, sconti e IVA, monitora lo stato e convertilo in ordine cliente, DDT e fattura. Le quantità evase si aggiornano automaticamente.",
        "skyfly.ops.p1before": "Preventivi, ordini e fatture su file e fogli di calcolo separati.",
        "skyfly.ops.p1after": "Un unico flusso collegato con stati e totali condivisi.",
        "skyfly.ops.salesPanel": "Preventivo → ordine → fattura",
        "skyfly.ops.step1": "Preventivo",
        "skyfly.ops.step2": "Ordine cliente",
        "skyfly.ops.step3": "DDT",
        "skyfly.ops.step4": "Fattura di vendita",
        "skyfly.ops.stepDone": "Fatto",
        "skyfly.ops.stepActive": "In corso",
        "skyfly.ops.salesNote": "Stati, totali e quantità evase sono condivisi tra i documenti.",
        "skyfly.ops.p2title": "Ordini, movimenti di merce e giacenze sotto controllo.",
        "skyfly.ops.p2desc": "Gli ordini fornitore includono dati fornitore, condizioni di spedizione, Incoterms, valuta, condizioni generali di fornitura e note interne. I DDT tracciano i dettagli di trasporto e si collegano alle fatture; la scheda articolo conserva pesi, volumi e prezzi.",
        "skyfly.ops.p2before": "Movimenti di merce su carta e prezzi aggiornati a mano.",
        "skyfly.ops.p2after": "Ordini fornitore, DDT e fatture collegati agli stessi articoli.",
        "skyfly.ops.gatePanel": "Flusso documenti",
        "skyfly.ops.pass1": "Ordine → DDT → fattura di acquisto",
        "skyfly.ops.pass2": "Quantità evasa tracciata su ogni riga",
        "skyfly.ops.gateNote": "Pesi, volumi e Incoterms viaggiano con ogni documento.",
        "skyfly.ops.p3title": "Tutta l'attività in un'unica dashboard.",
        "skyfly.ops.p3desc": "La dashboard conta DDT, preventivi, ordini e fatture aperti e li mostra su un calendario. Note e promemoria tengono visibili le scadenze; archivio documentale e strumenti di import completano il back office.",
        "skyfly.ops.p3before": "Scadenze e documenti sparsi tra email e cartelle.",
        "skyfly.ops.p3after": "Dashboard, calendario, promemoria e archivio in un unico posto.",
        "skyfly.ops.integrationPanel": "Strumenti collegati",
        "skyfly.ops.nodeWeb": "Dashboard e calendario",
        "skyfly.ops.nodePos": "Gestione documentale",
        "skyfly.ops.nodePartners": "Import e tabelle",
        "skyfly.ops.integrationNote": "Ogni strumento lavora sugli stessi documenti e anagrafiche.",

        "skyfly.tour.eyebrow": "Tour del prodotto",
        "skyfly.tour.badge": "Dati di esempio",
        "skyfly.tour.title": "Uno sguardo dentro SkyFly.",
        "skyfly.tour.desc": "Una selezione di schermate del gestionale, riadattata con lo stile del portfolio e popolata con dati di esempio: nessuna informazione reale di SkyFly o dei suoi clienti.",
        "skyfly.tour.s1title": "Dashboard e calendario",
        "skyfly.tour.s1desc": "Contatori dei documenti aperti, calendario mensile, documenti sulle date e promemoria.",
        "skyfly.tour.s2title": "Anagrafiche",
        "skyfly.tour.s2desc": "Scheda cliente, fornitore e tecnico con dati fiscali, sedi, condizioni e informazioni aggiuntive.",
        "skyfly.tour.s3title": "Articoli",
        "skyfly.tour.s3desc": "Part number, condizioni, serial number, pesi, volumi, prezzi di acquisto e vendita.",
        "skyfly.tour.s4title": "DDT in uscita",
        "skyfly.tour.s4desc": "Dettagli trasporto, Incoterms, vettore, pesi, volumi, righe, totali e allegati.",
        "skyfly.tour.s5title": "Ordine fornitore",
        "skyfly.tour.s5desc": "Dati fornitore, stampa RDA, condizioni di fornitura, valuta, righe e quantità evase.",
        "skyfly.tour.s6title": "Gestione documentale",
        "skyfly.tour.s6desc": "Schede file con categoria, data, descrizione rich text e allegati PDF.",
        "skyfly.tour.s7title": "Preventivi",
        "skyfly.tour.s7desc": "Lista filtrabile con stati colorati, azioni di gruppo, esportazione, copia e stampa.",
        "skyfly.tour.s8title": "Promemoria",
        "skyfly.tour.s8desc": "Aggiungi note con titolo, testo e data/ora, poi visualizzale sul calendario.",
        "skyfly.tour.s9title": "Import",
        "skyfly.tour.s9desc": "Carica un file, scegli il modulo di destinazione e importa dati in massa.",

        "skyfly.menu.eyebrow": "Tutto il gestionale",
        "skyfly.menu.badge": "Gestionale verticale",
        "skyfly.menu.title": "Sette aree, un unico flusso.",
        "skyfly.menu.desc": "Dalla dashboard alle tabelle di configurazione, ogni area di SkyFly lavora sulle stesse anagrafiche, sugli stessi articoli e sugli stessi documenti.",
        "skyfly.menu.g1title": "Dashboard",
        "skyfly.menu.g1desc": "Documenti aperti, calendario e promemoria.",
        "skyfly.menu.g2title": "Anagrafiche",
        "skyfly.menu.g2desc": "Clienti, fornitori, agenti, referenti e sedi.",
        "skyfly.menu.g3title": "Gestione documentale",
        "skyfly.menu.g3desc": "Schede file, categorie e allegati.",
        "skyfly.menu.g4title": "Magazzino",
        "skyfly.menu.g4desc": "DDT e schede articolo.",
        "skyfly.menu.g5title": "Vendite",
        "skyfly.menu.g5desc": "Preventivi, ordini cliente e fatture di vendita.",
        "skyfly.menu.g6title": "Acquisti",
        "skyfly.menu.g6desc": "Ordini fornitore e fatture di acquisto.",
        "skyfly.menu.g7title": "Strumenti",
        "skyfly.menu.g7desc": "Import e tabelle di configurazione.",
        "skyfly.menu.i1": "Dashboard",
        "skyfly.menu.i2": "Calendario",
        "skyfly.menu.i3": "Promemoria e note",
        "skyfly.menu.i4": "Anagrafiche",
        "skyfly.menu.i5": "Agenti",
        "skyfly.menu.i6": "Referenti",
        "skyfly.menu.i7": "Sedi",
        "skyfly.menu.i8": "Gestione documentale",
        "skyfly.menu.i9": "Categorie documenti",
        "skyfly.menu.i10": "DDT in uscita",
        "skyfly.menu.i11": "DDT in entrata",
        "skyfly.menu.i12": "Articoli",
        "skyfly.menu.i13": "Preventivi",
        "skyfly.menu.i14": "Ordini cliente",
        "skyfly.menu.i15": "Fatture di vendita",
        "skyfly.menu.i16": "Ordini fornitore",
        "skyfly.menu.i17": "Fatture di acquisto",
        "skyfly.menu.i18": "Import",
        "skyfly.menu.i19": "Incoterms",
        "skyfly.menu.i20": "Conditions",
        "skyfly.menu.i21": "Aspetto beni",
        "skyfly.menu.i22": "Causali trasporto",
        "skyfly.menu.i23": "Porto",
        "skyfly.menu.i24": "Spedizioni",
        "skyfly.menu.i25": "Valute",

        "skyfly.sec.eyebrow": "Sicurezza e stack",
        "skyfly.sec.title": "Un back office solido, pensato per evolvere.",
        "skyfly.sec.desc": "SkyFly è un'installazione OpenSTAManager personalizzata: permessi granulari per modulo, log delle operazioni, backup e un processo di aggiornamento controllato mantengono la piattaforma affidabile mentre cresce.",
        "skyfly.sec.s1title": "Permessi e audit",
        "skyfly.sec.s1desc": "Utenti e gruppi con permessi per modulo, log delle operazioni e storico dei documenti.",
        "skyfly.sec.s2title": "Deploy containerizzato",
        "skyfly.sec.s2desc": "Build Docker multi-stage con PHP 8.3 e Apache, configurazione separata e volumi persistenti per file, log, backup e sessioni.",
        "skyfly.sec.s3title": "Aggiornamenti controllati",
        "skyfly.sec.s3desc": "Moduli personalizzati e modifiche al database sono tracciati separatamente dal core OpenSTAManager, con controlli di compatibilità prima di ogni aggiornamento.",
        "skyfly.sec.stackTitle": "Basato su OpenSTAManager, su misura per SkyFly",
        "skyfly.sec.stackDesc": "PHP 8.2+ (runtime 8.3), componenti Laravel 12, MySQL, Apache in Docker, Bootstrap/AdminLTE, FullCalendar, CKEditor e API Platform. I moduli personalizzati aggiungono Incoterms, condizioni articolo, agenti, promemoria in dashboard e gestione valute.",
        "skyfly.sec.link": "Parliamo del progetto",

        "skyfly.cta.eyebrow": "Il progetto",
        "skyfly.cta.title": "Vuoi approfondire SkyFly?",
        "skyfly.cta.desc": "SkyFly nasce in NETCaring come personalizzazione di OpenSTAManager per il commercio internazionale di ricambi aeronautici. Racconto volentieri architettura, moduli personalizzati e scelte tecniche.",
        "skyfly.cta.btn1": "Contattami",
        "skyfly.cta.btn2": "Torna al portfolio",

        "skyfly.footer.colSkyfly": "SkyFly",

        "easywork.nav.overview": "Panoramica",
        "easywork.nav.capabilities": "Funzionalità",
        "easywork.nav.operations": "In pratica",
        "easywork.nav.devops": "DevOps",
        "easywork.nav.security": "Stack",
        "easywork.nav.contact": "Contattami",
        "easywork.nav.back": "Torna al portfolio",

        "easywork.hero.eyebrowRole": "Piattaforma gestionale e flusso DevOps",
        "easywork.hero.title": "Dalle timbrature al rilascio,<br class=\"hidden lg:block\"> tutto in un unico sistema.",
        "easywork.hero.lead": "Commesse, ticket, sessioni di lavoro, acquisti, asset, bandi e documenti — collegati alla pipeline Gitea → Jenkins → Docker.",
        "easywork.hero.sub": "Easy Work è la piattaforma gestionale che digitalizza i processi aziendali: ore e ferie, commesse e WBS, ticket di sviluppo con pull request Gitea, ordini fornitore e cliente, asset, bandi e archivio documentale. Basata su PHP 8.3, MySQL e Docker, con un flusso di rilascio GitOps.",
        "easywork.hero.cta1": "Scopri come funziona",
        "easywork.hero.cta2": "Scopri il flusso DevOps",
        "easywork.hero.panelTitle": "Dashboard operativa",
        "easywork.hero.panelLive": "Live",
        "easywork.hero.statOpen": "Attività aperte",
        "easywork.hero.statDone": "Attività completate",
        "easywork.hero.statHours": "Ore registrate",
        "easywork.hero.statProjects": "Commesse attive",
        "easywork.hero.statReleases": "Release",
        "easywork.hero.statDeploys": "Deploy",
        "easywork.hero.feedTitle": "Ultime attività",
        "easywork.hero.feedUpdated": "Aggiornato ora",
        "easywork.hero.feed1": "Ticket #1106 · Feature · Test ticket",
        "easywork.hero.feed2": "Sessione di lavoro · 9,00 h · Commessa demo",
        "easywork.hero.feed3": "Richiesta ferie · Approvata",
        "easywork.hero.feed4": "Release v3.4.3 · Deployata",
        "easywork.hero.projectTitle": "Commessa · Commessa demo",
        "easywork.hero.projectStatus": "In lavorazione",
        "easywork.hero.projectProgress": "Avanzamento",
        "easywork.hero.projectHours": "Ore erogate",
        "easywork.hero.projectBudget": "Budget",
        "easywork.hero.releaseTitle": "Release · v3.4.3",
        "easywork.hero.releaseStatus": "Deployata",
        "easywork.hero.releaseFlow": "Ticket → PR → tag → deploy",
        "easywork.hero.trust": "Fork OpenSTAManager 2.10 personalizzato · PHP 8.3 · MySQL · Docker · GitOps.",

        "easywork.intro.eyebrow": "Il flusso di lavoro",
        "easywork.intro.title": "Dalle timbrature al rilascio.",
        "easywork.intro.desc": "Easy Work collega persone, commesse, ticket e rilasci: ogni ora registrata alimenta una commessa, ogni ticket collega branch e pull request, ogni release segue lo stesso percorso GitOps.",
        "easywork.intro.watch": "Guarda il flusso",
        "easywork.flow.panel": "Easy Work · flusso end-to-end",
        "easywork.flow.live": "Dati collegati",
        "easywork.flow.s1title": "Persone",
        "easywork.flow.s1sub": "Timbrature, ferie e turni",
        "easywork.flow.s2title": "Commesse",
        "easywork.flow.s2sub": "WBS, budget, ore e avanzamento",
        "easywork.flow.s3title": "Attività",
        "easywork.flow.s3sub": "Richieste, sessioni, PR e release",
        "easywork.flow.s4title": "Rilascio",
        "easywork.flow.s4sub": "Tag, immagine Docker, deploy GitOps",
        "easywork.flow.note": "I dati scorrono senza reinserimenti: le timbrature alimentano le commesse, i ticket collegano branch e pull request, le release aggiornano la pipeline DevOps.",

        "easywork.cap.eyebrow": "Cosa fa Easy Work",
        "easywork.cap.title": "Tutto il flusso aziendale, in un unico sistema.",
        "easywork.cap.desc": "Moduli verticali che condividono le stesse persone, commesse e documenti: le timbrature alimentano le commesse, i ticket collegano codice e release, ordini e asset restano collegati.",
        "easywork.f1.tag": "Presenze e turni",
        "easywork.f1.title": "Timbrature, richieste ferie e turni",
        "easywork.f1.desc": "Timbrature ingresso/uscita con causali, attività esterna e riepilogo giornaliero; richieste ferie e permessi con dipendente, tipo e approvazione; turni, festività, malattie e anagrafica dipendenti.",
        "easywork.f1.panel": "Timbrature",
        "easywork.f1.today": "Oggi",
        "easywork.f1.causeLabel": "Causale",
        "easywork.f1.startLabel": "Inizio turno",
        "easywork.f1.endLabel": "Fine turno",
        "easywork.f1.colDescription": "Descrizione",
        "easywork.f1.colTime": "Ora Timbratura",
        "easywork.f1.done": "Turno di oggi già registrato (entrata e uscita).",
        "easywork.f2.tag": "Commesse e WBS",
        "easywork.f2.title": "Commesse, WBS e avanzamento economico",
        "easywork.f2.desc": "Ogni commessa ha codice, stato, responsabile, date di inizio e fine, ore stimate ed erogate, avanzamento, budget e valore economico. Le righe WBS e sub-WBS tracciano budget, date, ore, avanzamento e stato; repository Gitea, rilasci e allegati restano collegati alla commessa.",
        "easywork.f2.panel": "Commessa · DEMO-01",
        "easywork.f2.status": "In lavorazione",
        "easywork.f2.progress": "Avanzamento",
        "easywork.f2.estimated": "Ore stimate",
        "easywork.f2.delivered": "Ore erogate",
        "easywork.f2.budget": "Budget",
        "easywork.f2.wbs1": "MAN · Manutenzione demo",
        "easywork.f2.wbsDone": "Concluso",
        "easywork.f2.repo": "Repository Gitea",
        "easywork.f2.release": "Release v3.4.3",
        "easywork.f3.tag": "Attività e sviluppo",
        "easywork.f3.title": "Ticket collegati a codice e release",
        "easywork.f3.desc": "Le attività hanno stato, tipo, WBS, cliente, richiesta, descrizione, tecnici e sessioni di lavoro. Il pannello Sviluppo collega repository Gitea, release del ticket, release di commessa, asset e pull request; le sessioni registrano ore, km e tecnico.",
        "easywork.f3.panel": "Attività #1106 · Feature",
        "easywork.f3.status": "Test ticket",
        "easywork.f3.project": "Commessa",
        "easywork.f3.wbs": "WBS",
        "easywork.f3.tech": "Tecnico",
        "easywork.f3.techValue": "Utente Demo",
        "easywork.f3.devTitle": "Sviluppo",
        "easywork.f3.toRelease": "Da rilasciare",
        "easywork.f3.repo": "Repository",
        "easywork.f3.release": "Release",
        "easywork.f3.pr": "Pull request",
        "easywork.f3.session": "Sessioni di lavoro",
        "easywork.f3.hours": "2 sessioni · 12,00 h",
        "easywork.f4.tag": "Acquisti e vendite",
        "easywork.f4.title": "Ordini fornitore e cliente sotto controllo",
        "easywork.f4.desc": "Gli ordini fornitore includono fornitore, commessa, richiesta di acquisto (RDA), invio ordine, condizioni generali di fornitura, righe, IVA, totali, quantità evase e allegati dell'offerta. Gli ordini cliente aggiungono costi, margine e ricarico.",
        "easywork.f4.panel": "Ordine fornitore #9",
        "easywork.f4.orderStatus": "Bozza",
        "easywork.f4.supplierLabel": "Fornitore",
        "easywork.f4.supplier": "Fornitore Demo S.R.L.",
        "easywork.f4.projectLabel": "Commessa",
        "easywork.f4.projectValue": "Commessa demo",
        "easywork.f4.sent": "Ordine inviato",
        "easywork.f4.subtotal": "Imponibile",
        "easywork.f4.vatValue": "IVA",
        "easywork.f4.total": "Totale documento",
        "easywork.f4.margin": "Ordine cliente · Margine 100,00% · Ricarico 0,00%",
        "easywork.f5.tag": "Asset, bandi e documenti",
        "easywork.f5.title": "Attrezzature, gare e archivio documentale",
        "easywork.f5.desc": "Gli asset tracciano matricola, ubicazione, cliente, sede, tecnico assegnato, categoria e documenti collegati. I bandi gestiscono stazione appaltante, tipologia, CUP/CIG, date, contratto, contatti e importi. L'archivio documentale raggruppa i file per categoria con descrizioni e scadenze.",
        "easywork.f5.panel": "Asset · Manutenzione demo",
        "easywork.f5.docs": "22 documenti",
        "easywork.f5.serial": "Matricola",
        "easywork.f5.client": "Cliente",
        "easywork.f5.site": "Sede",
        "easywork.f5.tech": "Tecnico",
        "easywork.f5.clientValue": "Cliente Demo",
        "easywork.f5.siteValue": "Sede Demo",
        "easywork.f5.techValue": "Tecnico Demo",
        "easywork.f5.tender": "Bando · Gara demo",
        "easywork.f5.awarded": "Aggiudicata",
        "easywork.f5.archive": "Gestione documentale",
        "easywork.f5.groups": "3 gruppi",
        "easywork.f6.tag": "Dashboard e integrazioni",
        "easywork.f6.title": "Una dashboard, strumenti collegati e multi-istanza",
        "easywork.f6.desc": "I contatori e i filtri della dashboard mostrano le attività aperte per stato; EasyWork crea ticket e branch su Gitea, pull request e release aggiornano l'attività, Jenkins costruisce e distribuisce le immagini Docker. Una configurazione multi-istanza basata su manifest imposta moduli e impostazioni per cliente senza ricostruire l'immagine.",
        "easywork.f6.panel": "Contatori attività",
        "easywork.f6.open": "Aperte",
        "easywork.f6.inProgress": "Prese in carico",
        "easywork.f6.done": "Completate",
        "easywork.f6.test": "Test",
        "easywork.f6.easywork": "EasyWork → ticket",
        "easywork.f6.gitea": "Gitea → branch & PR",
        "easywork.f6.jenkins": "Jenkins → build & deploy",
        "easywork.f6.manifest": "Manifest istanza · moduli, impostazioni, permessi",

        "easywork.ops.eyebrow": "In pratica",
        "easywork.ops.title": "Come cambia il lavoro, area per area.",
        "easywork.ops.desc": "Dalle persone alle commesse, dai ticket agli ordini fino alle release: ogni area condivide gli stessi dati e alimenta il passo successivo.",
        "easywork.ops.tab1": "Persone e presenze",
        "easywork.ops.tab2": "Commesse e attività",
        "easywork.ops.tab3": "Acquisti e asset",
        "easywork.ops.before": "Prima",
        "easywork.ops.after": "Dopo",
        "easywork.ops.p1title": "Ore e ferie, senza fogli di calcolo.",
        "easywork.ops.p1desc": "Timbrature ingresso/uscita, attività esterna e riepilogo giornaliero; richieste ferie e permessi; turni e festività. Ogni ora è collegata al tecnico e può alimentare le sessioni di commessa.",
        "easywork.ops.p1before": "Ore, ferie e turni tracciati su file separati.",
        "easywork.ops.p1after": "Un unico flusso dalle timbrature alle ore di commessa.",
        "easywork.ops.salesPanel": "Timbrature → commessa",
        "easywork.ops.step1": "Entrata",
        "easywork.ops.step2": "Riepilogo giornaliero",
        "easywork.ops.step3": "Richiesta ferie",
        "easywork.ops.step4": "Ore di commessa",
        "easywork.ops.stepDone": "Fatto",
        "easywork.ops.stepActive": "In corso",
        "easywork.ops.salesNote": "Ogni ora registrata può essere collegata a una sessione di commessa e a un ticket.",
        "easywork.ops.p2title": "Dal ticket alla pull request.",
        "easywork.ops.p2desc": "Ogni attività porta cliente, commessa, WBS, tipo, stato, tecnici, richiesta e descrizione. Il pannello Sviluppo collega repository, release e pull request su Gitea; le sessioni di lavoro registrano ore e distanza.",
        "easywork.ops.p2before": "Ticket, branch e release tracciati separatamente.",
        "easywork.ops.p2after": "Un'unica attività collega codice, ore e release.",
        "easywork.ops.gatePanel": "Flusso attività",
        "easywork.ops.pass1": "Ticket → branch → PR → release",
        "easywork.ops.pass2": "Ore e sessioni tracciate sul ticket",
        "easywork.ops.gateNote": "Gitea e Jenkins mantengono il ticket allineato alla release.",
        "easywork.ops.p3title": "Ordini, asset e bandi nello stesso sistema.",
        "easywork.ops.p3desc": "Gli ordini fornitore e cliente si collegano a commesse e WBS; gli asset tracciano attrezzature, sedi e documenti; i bandi raccolgono stazione appaltante, CUP/CIG, date, contatti e importi; i documenti sono raggruppati per categoria con scadenze.",
        "easywork.ops.p3before": "Ordini, attrezzature e documenti di gara in cartelle separate.",
        "easywork.ops.p3after": "Un'unica fonte per fornitori, asset e gare.",
        "easywork.ops.integrationPanel": "Aree collegate",
        "easywork.ops.nodeWeb": "Acquisti",
        "easywork.ops.nodePos": "Asset e documenti",
        "easywork.ops.nodePartners": "Bandi e commesse",
        "easywork.ops.integrationNote": "Ogni area aggiorna le stesse commesse, contatti e documenti.",

        "easywork.devops.eyebrow": "DevOps",
        "easywork.devops.title": "Dal ticket al deploy, in modo ripetibile.",
        "easywork.devops.desc": "Sviluppo e release producono un'immagine Docker versionata; il deploy promuove la stessa immagine su un ambiente. Ticket, branch, controlli di qualità, tag, GitOps e Traefik rendono ogni rilascio tracciabile e reversibile.",
        "easywork.devops.p1title": "Sviluppo e release",
        "easywork.devops.p1": "Ogni modifica nasce da un ticket su EasyWork, diventa un branch e una pull request su Gitea e viene integrata dopo la revisione. Una release raggruppa le PR integrate sotto un'unica versione semantica: CHANGELOG e versione vengono aggiornati, si crea un tag vX.Y.Z e Jenkins costruisce un'immagine Docker riproducibile, mentre SonarQube analizza il codice.",
        "easywork.devops.p2title": "Deploy e rollback",
        "easywork.devops.p2": "Il deploy è puro GitOps: il maintainer aggiorna il tag immagine nel docker-compose.yaml del repo di deploy e un commit su main attiva Jenkins gitops-deploy, che scarica la nuova immagine e riavvia il container. Traefik la espone in HTTPS tramite label Docker. Il rollback consiste nel ripristinare il tag precedente e ripubblicare.",
        "easywork.devops.p3title": "Configurazione e database",
        "easywork.devops.p3": "La configurazione resta fuori dall'immagine: i file sono montati in sola lettura e i dati persistenti usano named volume. Lo schema del database è versionato come il codice tramite migration, oppure file SQL numerati più schema.sql; nessuna modifica manuale sulla VM e le migration applicate non vengono mai modificate.",
        "easywork.devops.phase1": "Fase 1 · Sviluppo e release",
        "easywork.devops.phase2": "Fase 2 · Deploy",
        "easywork.devops.s1title": "Ticket e branch",
        "easywork.devops.s1desc": "Ogni modifica nasce da un ticket EasyWork. Il branch viene creato automaticamente come feature/<TICKET-ID>-... e aperto come pull request verso il branch di integrazione o main.",
        "easywork.devops.s2title": "Merge e qualità",
        "easywork.devops.s2desc": "Dopo il merge, una pipeline Jenkins esegue la scansione SonarQube. Le issue vengono riviste dallo sviluppatore; la pull request di release raggruppa le modifiche sotto un'unica versione.",
        "easywork.devops.s3title": "Tag semver e build",
        "easywork.devops.s3desc": "Un tag Git vX.Y.Z avvia docker-build: un Dockerfile multi-stage o docker-bake.hcl produce un'immagine caricata nel Gitea Registry con lo stesso tag.",
        "easywork.devops.s4title": "Deploy GitOps",
        "easywork.devops.s4desc": "Il maintainer aggiorna il tag immagine nel docker-compose.yaml del repository gestione-applicativa. Un commit su main attiva gitops-deploy: docker compose pull + up -d.",
        "easywork.devops.s5title": "Traefik e runtime",
        "easywork.devops.s5desc": "Traefik legge le label Docker ed espone l'applicazione in HTTPS; i file di configurazione sono montati in sola lettura e i dati persistenti usano named volume.",
        "easywork.devops.s6title": "Rollback e monitoraggio",
        "easywork.devops.s6desc": "Il rollback ripristina il tag precedente e ripubblica. Portainer mostra log, stato e volumi; ogni modifica strutturale passa sempre da Git.",

        "easywork.tour.eyebrow": "Tour del prodotto",
        "easywork.tour.badge": "Dati di esempio",
        "easywork.tour.title": "Uno sguardo dentro Easy Work.",
        "easywork.tour.desc": "Una selezione di schermate del gestionale, riadattata con lo stile del portfolio e popolata con dati di esempio: nessuna informazione reale di Easy Work, dei suoi clienti o dipendenti.",
        "easywork.tour.s1title": "Timbrature",
        "easywork.tour.s1desc": "Timbrature ingresso/uscita, causali, riepilogo giornaliero e attività esterna.",
        "easywork.tour.s2title": "Ferie e permessi",
        "easywork.tour.s2desc": "Richieste ferie e permessi dei dipendenti con tipo di richiesta.",
        "easywork.tour.s3title": "Commessa e WBS",
        "easywork.tour.s3desc": "Dati commessa, pianificazione, budget, collegamenti e struttura WBS/sub-WBS con ore e avanzamento.",
        "easywork.tour.s4title": "Repository, rilasci e allegati",
        "easywork.tour.s4desc": "Repository Gitea, changelog delle release e allegati raggruppati della commessa.",
        "easywork.tour.s5title": "Gestione documentale",
        "easywork.tour.s5desc": "Schede file con categoria, data, descrizione rich text e allegati raggruppati.",
        "easywork.tour.s6title": "Attività e ticket",
        "easywork.tour.s6desc": "Contatori per stato, filtri e lista ticket colorata per commessa, WBS, cliente e data apertura.",
        "easywork.tour.s7title": "Dettaglio attività",
        "easywork.tour.s7desc": "Cliente, metriche, stato, commessa/WBS, tecnici assegnati, richiesta e descrizione.",
        "easywork.tour.s8title": "Sviluppo, PR e sessioni",
        "easywork.tour.s8desc": "Pannello sviluppo con repository Gitea, release, pull request, sessioni di lavoro e avviso firma cliente.",
        "easywork.tour.s9title": "Elenco ordini fornitore",
        "easywork.tour.s9desc": "Filtri, righe bozza colorate, totali e azioni di gruppo.",
        "easywork.tour.s10title": "Asset",
        "easywork.tour.s10desc": "Scheda asset con matricola, cliente, sede, tecnico, ubicazione e documenti collegati.",
        "easywork.tour.s11title": "Dettaglio ordine fornitore",
        "easywork.tour.s11desc": "Fornitore, commessa, intestazione ordine, righe, IVA, totali, quantità evase e allegati offerta.",
        "easywork.tour.s12title": "Dettaglio ordine cliente",
        "easywork.tour.s12desc": "Cliente, commessa, intestazione ordine, righe, totali, costi, margine, ricarico e allegati.",
        "easywork.tour.s13title": "Bandi",
        "easywork.tour.s13desc": "Scheda bando con stazione appaltante, tipologia, CUP/CIG, date, contratto, contatti e importi.",

        "easywork.menu.eyebrow": "Tutto il gestionale",
        "easywork.menu.badge": "ERP + DevOps",
        "easywork.menu.title": "Otto aree, un unico flusso.",
        "easywork.menu.desc": "Dalle timbrature ai bandi e all'archivio documentale, ogni area condivide persone, commesse e documenti.",
        "easywork.menu.g1title": "Presenze",
        "easywork.menu.g1desc": "Timbrature, ferie, turni e dipendenti.",
        "easywork.menu.g2title": "Commesse",
        "easywork.menu.g2desc": "WBS, budget, avanzamento, repository, rilasci e allegati.",
        "easywork.menu.g3title": "Attività",
        "easywork.menu.g3desc": "Ticket, sviluppo, pull request e sessioni di lavoro.",
        "easywork.menu.g4title": "Acquisti",
        "easywork.menu.g4desc": "Ordini fornitore, richieste di acquisto, totali e allegati.",
        "easywork.menu.g5title": "Vendite",
        "easywork.menu.g5desc": "Ordini cliente, offerte, margini e totali.",
        "easywork.menu.g6title": "Asset",
        "easywork.menu.g6desc": "Attrezzature, ubicazioni, tecnici assegnati e documenti collegati.",
        "easywork.menu.g7title": "Bandi",
        "easywork.menu.g7desc": "Gare pubbliche, stazione appaltante, CUP/CIG, date, contatti e importi.",
        "easywork.menu.g8title": "Documentale e piattaforma",
        "easywork.menu.g8desc": "Archivio documentale, categorie, scadenze allegati e configurazione multi-istanza.",
        "easywork.menu.i1": "Timbrature",
        "easywork.menu.i2": "Richiesta ferie permessi",
        "easywork.menu.i3": "Manutenzione Timbratura",
        "easywork.menu.i4": "Dipendenti",
        "easywork.menu.i5": "Turni e festività",
        "easywork.menu.i6": "Commesse",
        "easywork.menu.i7": "WBS e sub-WBS",
        "easywork.menu.i8": "Budget e avanzamento",
        "easywork.menu.i9": "Repository Gitea",
        "easywork.menu.i10": "Rilasci e changelog",
        "easywork.menu.i11": "Allegati",
        "easywork.menu.i12": "Attività",
        "easywork.menu.i13": "Tipi di attività",
        "easywork.menu.i14": "Board sviluppo",
        "easywork.menu.i15": "Stati attività",
        "easywork.menu.i16": "Pull request",
        "easywork.menu.i17": "Sessioni di lavoro",
        "easywork.menu.i18": "Ordini fornitore",
        "easywork.menu.i19": "Dati appalto",
        "easywork.menu.i20": "Righe e totali",
        "easywork.menu.i21": "Allegati",
        "easywork.menu.i22": "Offerte",
        "easywork.menu.i23": "Ordini cliente",
        "easywork.menu.i24": "Righe e margini",
        "easywork.menu.i25": "Allegati",
        "easywork.menu.i26": "Asset e impianti",
        "easywork.menu.i27": "Documenti collegati",
        "easywork.menu.i28": "Checklist",
        "easywork.menu.i29": "Gare e bandi",
        "easywork.menu.i30": "Partecipazione",
        "easywork.menu.i31": "Documenti",
        "easywork.menu.i32": "Elenco commesse",
        "easywork.menu.i33": "Importi",
        "easywork.menu.i34": "Gestione documentale",
        "easywork.menu.i35": "Categorie documenti",
        "easywork.menu.i36": "Scadenze allegati",
        "easywork.menu.i37": "Brand e multi-istanza",

        "easywork.sec.eyebrow": "Sicurezza e stack",
        "easywork.sec.title": "Un OpenSTAManager personalizzato, pensato per evolvere.",
        "easywork.sec.desc": "Easy Work è un fork di OpenSTAManager 2.10 con moduli personalizzati in overlay, migration versionate, runtime containerizzato e un processo DevOps controllato.",
        "easywork.sec.s1title": "Overlay custom, core pulito",
        "easywork.sec.s1desc": "Il codice personalizzato vive in moduli e overlay dedicati; il core upstream resta intatto e gli aggiornamenti rimangono gestibili.",
        "easywork.sec.s2title": "Container e separazione dei segreti",
        "easywork.sec.s2desc": "Immagine Docker multi-stage con PHP 8.3.36 e Apache, configurazione esterna all'immagine e segreti solo nei repository di deploy o nell'ambiente.",
        "easywork.sec.s3title": "GitOps e tracciabilità",
        "easywork.sec.s3desc": "Ogni release è un tag Git e un'immagine versionata; deploy e rollback passano da Git, con log Jenkins e monitoraggio Portainer.",
        "easywork.sec.stackTitle": "Basato su OpenSTAManager, su misura per Easy Work",
        "easywork.sec.stackDesc": "PHP 8.3.36, OpenSTAManager 2.10.4, componenti Laravel 12, MySQL 8/MariaDB, Apache in Docker, Bootstrap/AdminLTE, Gitea, Jenkins, SonarQube, Portainer, Traefik e GitOps. Configurazione multi-istanza tramite manifest per moduli, impostazioni e permessi.",
        "easywork.sec.link": "Parliamo del progetto",

        "easywork.cta.eyebrow": "Il progetto",
        "easywork.cta.title": "Vuoi approfondire Easy Work?",
        "easywork.cta.desc": "Easy Work è la piattaforma gestionale e il flusso DevOps: un OpenSTAManager personalizzato con commesse, ticket, timbrature, acquisti, asset, bandi e una pipeline di rilascio GitOps. Racconto volentieri architettura, moduli personalizzati e scelte tecniche.",
        "easywork.cta.btn1": "Contattami",
        "easywork.cta.btn2": "Torna al portfolio",

        "easywork.footer.colEasywork": "Easy Work",

        "kairos.nav.overview": "Panoramica",
        "kairos.nav.services": "Servizi",
        "kairos.nav.tour": "Tour",
        "kairos.nav.document": "Documento",
        "kairos.nav.stack": "Stack",
        "kairos.nav.contact": "Contattami",
        "kairos.nav.back": "Torna al portfolio",

        "kairos.hero.eyebrowRole": "Sito corporate, privacy e identità documentale",
        "kairos.hero.title": "Un sito corporate con<br class=\"hidden lg:block\"> la precisione di un sistema.",
        "kairos.hero.lead": "Dal posizionamento al contatto: sito single-page, privacy policy e carta intestata ISO 27001, tutti con la stessa voce.",
        "kairos.hero.sub": "Kairos TechLab progetta sistemi IT e soluzioni di intelligenza artificiale per il mondo finance, la pubblica amministrazione e i grandi player del settore tecnologico. Ho realizzato la sua presenza digitale: sito WordPress personalizzato con navigazione single-page, form di contatto, privacy policy dedicata e carta intestata per il documento di politica ISO/IEC 27001.",
        "kairos.hero.cta1": "Esplora il sito",
        "kairos.hero.cta2": "Vedi il documento",
        "kairos.hero.trust": "Sito single-page WordPress · Privacy e cookie consent · Carta intestata ISO/IEC 27001 · Design responsive.",

        "kairos.intro.eyebrow": "Il percorso",
        "kairos.intro.title": "Dal primo scroll alla richiesta di contatto.",
        "kairos.intro.desc": "Ogni sezione del sito ha un compito preciso: attirare l'attenzione, costruire fiducia, dimostrare competenza e rendere semplice il contatto.",
        "kairos.intro.watch": "Guarda il flusso",
        "kairos.flow.panel": "Kairos TechLab · percorso del visitatore",
        "kairos.flow.live": "Flusso one-page",
        "kairos.flow.s1title": "Hero",
        "kairos.flow.s1sub": "Promessa, settori e due call to action",
        "kairos.flow.s2title": "Chi siamo",
        "kairos.flow.s2sub": "Team, competenza e affidabilità",
        "kairos.flow.s3title": "Servizi",
        "kairos.flow.s3sub": "Quattro aree e competenze finance",
        "kairos.flow.s4title": "Missione e contatti",
        "kairos.flow.s4sub": "Posizionamento, form e privacy",
        "kairos.flow.note": "Il sito accompagna il visitatore dalla promessa iniziale alla richiesta di contatto, tenendo sempre a portata di mano privacy policy, cookie consent e documento ISO 27001.",

        "kairos.cap.eyebrow": "Progetti e servizi",
        "kairos.cap.title": "Dall'infrastruttura all'intelligenza: tutto sotto lo stesso tetto.",
        "kairos.cap.desc": "Quattro aree di offerta raccontate con schede chiare, icone dedicate e un linguaggio concreto, con competenze verticali su AML, segnalazioni di vigilanza e finanza.",
        "kairos.f1.tag": "AI e Finance",
        "kairos.f1.title": "AI per il Finance",
        "kairos.f1.desc": "Modelli predittivi e algoritmi specializzati per risk management, credit scoring, rilevamento frodi e supporto alle decisioni di investimento.",
        "kairos.f2.tag": "Sistemi IT",
        "kairos.f2.title": "Progettazione e integrazione sistemi IT",
        "kairos.f2.desc": "Architetture solide e scalabili, pensate per integrare in modo nativo componenti di intelligenza artificiale senza stravolgere i sistemi esistenti.",
        "kairos.f3.tag": "Consulenza",
        "kairos.f3.title": "Consulenza specialistica",
        "kairos.f3.desc": "Affiancamento diretto ai team tecnici e di business per definire strategie AI driven realistiche, misurabili e coerenti con il quadro normativo.",
        "kairos.f4.tag": "Settore pubblico",
        "kairos.f4.title": "Soluzioni per la Pubblica Amministrazione",
        "kairos.f4.desc": "Sistemi pensati per digitalizzare processi amministrativi complessi, con particolare attenzione a sicurezza, tracciabilità e trasparenza.",

        "kairos.f1.k1": "Rischio",
        "kairos.f1.k2": "Credit scoring",
        "kairos.f1.k3": "Antifrode",
        "kairos.f2.k1": "Architetture",
        "kairos.f2.k2": "Integrazione",
        "kairos.f2.k3": "Componenti AI",
        "kairos.f3.k1": "Strategia",
        "kairos.f3.k2": "Affiancamento",
        "kairos.f3.k3": "Compliance",
        "kairos.f4.k1": "Processi",
        "kairos.f4.k2": "Sicurezza",
        "kairos.f4.k3": "Trasparenza",

        "kairos.fin.eyebrow": "Ambito Finance",
        "kairos.fin.title": "Competenze presenti in azienda.",
        "kairos.fin.desc": "Tre domini collegati tra loro: antiriciclaggio, segnalazioni di vigilanza e finanza. Ogni competenza alimenta la successiva, dall'analisi all'integrazione e manutenzione.",
        "kairos.fin.c1title": "Antiriciclaggio",
        "kairos.fin.c1a": "Analisi dei sistemi per l'antiriciclaggio.",
        "kairos.fin.c1b": "Sviluppo, integrazione e manutenzione di sistemi AML bancario.",
        "kairos.fin.c2title": "Segnalazioni di vigilanza",
        "kairos.fin.c2a": "Analisi normativa per le segnalazioni di vigilanza.",
        "kairos.fin.c2b": "Sviluppo, integrazione e mantenimento dei sistemi di segnalazione.",
        "kairos.fin.c3title": "Finanza e derivati",
        "kairos.fin.c3a": "Analisi dei sistemi di finanza.",
        "kairos.fin.c3b": "Gestione dei derivati.",
        "kairos.fin.c3c": "Sviluppo, integrazione e mantenimento di sistemi in ambito finance.",

        "kairos.mission.eyebrow": "La mission",
        "kairos.mission.title": "Rendere l'intelligenza artificiale uno strumento di precisione, non una moda.",
        "kairos.mission.lead": "La nostra missione è affiancare le organizzazioni più esigenti — a partire dal settore finance — nel trasformare sistemi IT complessi in infrastrutture intelligenti, sicure e realmente utili a chi decide.",
        "kairos.mission.p1label": "Finance",
        "kairos.mission.p1title": "Il nostro punto di partenza",
        "kairos.mission.p1desc": "Supportiamo banche, asset manager e società finanziarie con soluzioni AI pensate per risk, compliance, trading e reportistica — dove ogni errore ha un costo e ogni secondo genera valore.",
        "kairos.mission.p2label": "Pubblica Amministrazione",
        "kairos.mission.p2title": "Il prossimo passo",
        "kairos.mission.p2desc": "Vogliamo portare nella PA la stessa capacità di integrazione tra sistemi legacy e intelligenza artificiale, per processi più trasparenti, efficienti e al servizio del cittadino.",
        "kairos.mission.p3label": "Leader IT",
        "kairos.mission.p3title": "Il nostro orizzonte",
        "kairos.mission.p3desc": "Amiamo diventare partner tecnologici dei principali player del mercato IT, portando competenze verticali e capacità di esecuzione sui progetti ad alta complessità.",
        "kairos.mission.servicesTitle": "I nostri servizi",
        "kairos.mission.s1": "Progettazione e integrazione sistemi IT",
        "kairos.mission.s2": "Consulenza specialistica",
        "kairos.mission.s3": "AI per il Finance",
        "kairos.mission.s4": "Soluzioni per la PA e aziende private",

        "kairos.tour.eyebrow": "Tour del sito",
        "kairos.tour.badge": "Schermate adattate",
        "kairos.tour.title": "Il sito, schermata per schermata.",
        "kairos.tour.desc": "Una selezione delle pagine di Kairos TechLab, ricostruita in HTML e CSS dal vivo con lo stesso linguaggio visivo: bianco, blu notte e dettagli azzurri. Nessuno screenshot originale: tutto è disegnato nel browser.",
        "kairos.tour.s1title": "Home hero",
        "kairos.tour.s1desc": "Promessa iniziale, settori di riferimento, due call to action e il primo blocco Chi siamo su sfondo blu notte.",
        "kairos.tour.s2title": "Chi siamo",
        "kairos.tour.s2desc": "La storia dietro il nome, l'approccio al problema del cliente e tre tessere visive: team, metodo e codice.",
        "kairos.tour.s3title": "Progetti e servizi",
        "kairos.tour.s3desc": "Le quattro aree di offerta in una griglia chiara 2×2: AI per il finance, sistemi IT, consulenza specialistica e pubblica amministrazione.",
        "kairos.tour.s4title": "Ambito Finance",
        "kairos.tour.s4desc": "Il diagramma AML → SDV → Finanza ricostruito come tre schede leggibili, con gli stessi punti del sito.",
        "kairos.tour.s5title": "La Mission",
        "kairos.tour.s5desc": "Il blocco mission su blu notte con le colonne Finance, Pubblica Amministrazione e Leader IT, più la scheda I Nostri Servizi.",
        "kairos.tour.s6title": "Contatti",
        "kairos.tour.s6desc": "Dati aziendali e form di contatto blu notte con nome, email, oggetto, messaggio e pulsante di invio.",
        "kairos.tour.s7title": "Privacy Policy",
        "kairos.tour.s7desc": "La pagina privacy dedicata: banda blu notte, quattro sezioni numerate e pulsante per scaricare il PDF ISO 27001.",
        "kairos.tour.s8title": "Cookie consent e footer",
        "kairos.tour.s8desc": "Il banner di consenso con Accetta, Nega e Preferenze, più il footer blu notte con link legali e copyright.",

        "kairos.menu.eyebrow": "Mappa del sito",
        "kairos.menu.badge": "One-page + pagine legali",
        "kairos.menu.title": "Tutto il sito, in un colpo d'occhio.",
        "kairos.menu.desc": "Dalla hero al footer, passando per le pagine legali e il documento ISO 27001: ogni contenuto ha un posto preciso.",
        "kairos.menu.g1title": "Header",
        "kairos.menu.g1desc": "Identità e navigazione sempre a un clic di distanza.",
        "kairos.menu.i1": "Logo e wordmark",
        "kairos.menu.i2": "Navigazione one-page",
        "kairos.menu.i3": "Header fisso",
        "kairos.menu.i4": "Menu mobile",
        "kairos.menu.g2title": "Hero",
        "kairos.menu.g2desc": "La promessa iniziale, i settori e i pulsanti di conversione.",
        "kairos.menu.i5": "Etichetta eyebrow",
        "kairos.menu.i6": "Titolo",
        "kairos.menu.i7": "Testo introduttivo",
        "kairos.menu.i8": "CTA Scopri le soluzioni",
        "kairos.menu.i9": "CTA Parla con noi",
        "kairos.menu.i10": "Wordmark e tagline",
        "kairos.menu.g3title": "Chi siamo",
        "kairos.menu.g3desc": "La storia dietro il nome e il modo di lavorare del team.",
        "kairos.menu.i11": "Titolo sezione",
        "kairos.menu.i12": "Testo su due colonne",
        "kairos.menu.i13": "Tre tessere visive",
        "kairos.menu.i14": "Chiusura sul metodo",
        "kairos.menu.g4title": "Progetti e servizi",
        "kairos.menu.g4desc": "Le quattro aree di offerta e il diagramma delle competenze finance.",
        "kairos.menu.i15": "AI per il Finance",
        "kairos.menu.i16": "Progettazione e integrazione sistemi IT",
        "kairos.menu.i17": "Consulenza specialistica",
        "kairos.menu.i18": "Soluzioni per la PA",
        "kairos.menu.i19": "Ambito Finance",
        "kairos.menu.i20": "Competenze AML / SDV / Finanza",
        "kairos.menu.g5title": "La Mission",
        "kairos.menu.g5desc": "Il posizionamento e i settori verso cui guarda l'azienda.",
        "kairos.menu.i21": "Dichiarazione di missione",
        "kairos.menu.i22": "Colonna Finance",
        "kairos.menu.i23": "Colonna Pubblica Amministrazione",
        "kairos.menu.i24": "Colonna Leader IT",
        "kairos.menu.i25": "Scheda I Nostri Servizi",
        "kairos.menu.g6title": "Contatti",
        "kairos.menu.g6desc": "Dati aziendali e form per inviare un messaggio.",
        "kairos.menu.i26": "Titolo sezione",
        "kairos.menu.i27": "Sede legale",
        "kairos.menu.i28": "Sedi operative",
        "kairos.menu.i29": "P.IVA ed email",
        "kairos.menu.i30": "Campi del form",
        "kairos.menu.i31": "Pulsante Invia",
        "kairos.menu.g7title": "Privacy e cookie",
        "kairos.menu.g7desc": "Informativa GDPR, gestione del consenso e documento ISO 27001.",
        "kairos.menu.i32": "Privacy Policy in quattro punti",
        "kairos.menu.i33": "Download PDF ISO 27001",
        "kairos.menu.i34": "Banner cookie consent",
        "kairos.menu.i35": "Link Cookie Policy",
        "kairos.menu.i36": "Link Termini e servizi",
        "kairos.menu.g8title": "Footer e documento",
        "kairos.menu.g8desc": "Chiusura del brand, link legali e carta intestata.",
        "kairos.menu.i37": "Wordmark e tagline",
        "kairos.menu.i38": "Link legali",
        "kairos.menu.i39": "Riga di copyright",
        "kairos.menu.i40": "Template carta intestata ISO 27001",

        "kairos.doc.eyebrow": "Documento e carta intestata",
        "kairos.doc.badge": "ISO/IEC 27001:2022",
        "kairos.doc.title": "La politica ISO 27001, su carta intestata.",
        "kairos.doc.desc": "La carta intestata è stata disegnata insieme al sito: logo e tagline in alto a sinistra, marchio a destra, corpo documento leggibile, riga di chiusura e dati societari nel footer. Il PDF completo è scaricabile dalla pagina Privacy.",
        "kairos.doc.c1title": "Intestazione",
        "kairos.doc.c1desc": "Wordmark Kairos TechLab con tagline “Coding a new way” a sinistra, marchio grafico a destra, margini ampi e allineamento pulito.",
        "kairos.doc.c2title": "Corpo documento",
        "kairos.doc.c2desc": "Testo su una colonna con titoli di sezione in maiuscolo, gerarchia chiara tra paragrafi ed elenchi e spaziatura uniforme su tutte e sei le pagine.",
        "kairos.doc.c3title": "Footer legale",
        "kairos.doc.c3desc": "Riga sottile a tutta larghezza con dati societari e sedi su due righe: Kairos TechLab Srl, P.IVA, sito, Roma e Napoli.",
        "kairos.doc.pdf": "Apri il PDF completo",
        "kairos.doc.note": "Documento pubblico · 6 pagine",
        "kairos.doc.tab1": "Pagina 1",
        "kairos.doc.tab2": "Pagina 6",

        "kairos.sec.eyebrow": "Stack e realizzazione",
        "kairos.sec.title": "WordPress, su misura.",
        "kairos.sec.desc": "Il sito è costruito su WordPress con un tema personalizzato, tipografia Jost, navigazione single-page e sezioni disegnate per misura. Privacy, cookie e documento PDF completano l'esperienza.",
        "kairos.sec.s1title": "Sito single-page WordPress",
        "kairos.sec.s1desc": "Un'unica pagina scorrevole con ancore, header fisso e menu mobile: hero, chi siamo, progetti e servizi, mission, contatti e footer, con tipografia Jost e palette blu notte.",
        "kairos.sec.s2title": "Privacy e consenso",
        "kairos.sec.s2desc": "Privacy Policy dedicata in quattro punti con download del PDF ISO 27001; cookie consent con Accetta, Nega, Visualizza le preferenze e link a Cookie Policy e Privacy Policy.",
        "kairos.sec.s3title": "Identità e carta intestata",
        "kairos.sec.s3desc": "Stesso logo, stessa palette e stessa voce su web e carta: carta intestata A4 per la politica ISO/IEC 27001:2022, impaginata con intestazione, corpo e footer legale.",
        "kairos.sec.stackTitle": "Costruito su WordPress, disegnato per Kairos TechLab",
        "kairos.sec.stackDesc": "Tema WordPress personalizzato con tipografia Jost, ancore single-page, layout responsive, form di contatto, cookie consent, pagina privacy dedicata e PDF ISO/IEC 27001 scaricabile. La carta intestata condivide logo, palette e voce tipografica con il sito.",
        "kairos.sec.link": "Parliamo del progetto",

        "kairos.cta.eyebrow": "Il progetto",
        "kairos.cta.title": "Vuoi vedere il sito o parlarne?",
        "kairos.cta.desc": "Kairos TechLab è un sito corporate con layout single-page, pagina privacy dedicata, cookie consent e carta intestata per la politica ISO/IEC 27001. Racconto volentieri design, realizzazione WordPress e impaginazione del documento.",
        "kairos.cta.btn1": "Contattami",
        "kairos.cta.btn2": "Torna al portfolio",
        "kairos.footer.colKairos": "Kairos Tech Lab",

        "esgate.nav.overview": "Panoramica",
        "esgate.nav.capabilities": "Funzionalità",
        "esgate.nav.method": "Metodo",
        "esgate.nav.tour": "Tour",
        "esgate.nav.stack": "Stack",
        "esgate.nav.contact": "Contattami",
        "esgate.nav.back": "Torna al portfolio",

        "esgate.hero.eyebrowRole": "Motore di regole ESG versionato",
        "esgate.hero.title": "Valutazione ESG,<br class=\"hidden lg:block\"> costruita come un motore di regole.",
        "esgate.hero.lead": "Regole versionate, formule parametriche e snapshot immutabili: dal profilo aziendale a un fascicolo tecnico verificabile.",
        "esgate.hero.sub": "ESGATE profila l'azienda, seleziona i KPI ESG applicabili, qualifica le evidenze a supporto e produce un report scaricabile e riproducibile. Non è una certificazione, un rating pubblico né un sostituto della rendicontazione ESRS/CSRD: ogni output dichiara i propri limiti.",
        "esgate.hero.cta1": "Scopri come funziona",
        "esgate.hero.cta2": "Esplora il metodo",
        "esgate.hero.trust": "Regole versionate · Trigger tri-stato · Punteggio decimale half-up · Gate di emissione · Snapshot immutabili.",

        "esgate.intro.eyebrow": "Il flusso",
        "esgate.intro.title": "Dal profilo aziendale al report verificabile.",
        "esgate.intro.desc": "ESGATE è un motore di regole versionato: dato il profilo dell'impresa, il perimetro e il periodo, seleziona i KPI applicabili, qualifica le evidenze, applica formule parametriche e genera un fascicolo riproducibile.",
        "esgate.intro.watch": "Guarda il flusso",
        "esgate.flow.panel": "ESGATE · flusso di valutazione",
        "esgate.flow.live": "Flusso versionato",
        "esgate.flow.s1title": "Profilo aziendale",
        "esgate.flow.s1sub": "Perimetro, NACE, trigger, Privacy e IA",
        "esgate.flow.s2title": "Catalogo KPI",
        "esgate.flow.s2sub": "1.309 KPI, famiglie, pesi, evidenze L1–L6",
        "esgate.flow.s3title": "Calcolo e controlli",
        "esgate.flow.s3sub": "Decimali half-up, criticità, gate di emissione",
        "esgate.flow.s4title": "Report e snapshot",
        "esgate.flow.s4sub": "Indici SOV, classi, versioni immutabili",
        "esgate.flow.note": "Stessa azienda, perimetro, periodo, dati, evidenze, regole e configurazione: verificatori diversi devono produrre lo stesso risultato tecnico. Ogni valutazione conserva uno snapshot immutabile di ciò che è stato usato.",

        "esgate.cap.eyebrow": "Cosa fa ESGATE",
        "esgate.cap.title": "Un motore di regole, non un questionario.",
        "esgate.cap.desc": "Nessun numero, soglia o regola vive nel codice sorgente: tutto arriva da configurazione versionata. Quando una decisione è ancora aperta, ESGATE lo dichiara invece di colmare il vuoto.",
        "esgate.f1.tag": "Profilo e perimetro",
        "esgate.f1.title": "Profilo ESG e perimetro",
        "esgate.f1.desc": "Identità, classificazione NACE, trigger regolatori, geografia, catena del valore e 19 blocchi Privacy e IA. Il profilo guida le domande: lo stesso input viene raccolto una sola volta.",
        "esgate.f1.k1": "NACE Rev. 2.1",
        "esgate.f1.k2": "19 blocchi",
        "esgate.f1.k3": "Multi-sede",
        "esgate.f2.tag": "Catalogo KPI",
        "esgate.f2.title": "Catalogo KPI versionato",
        "esgate.f2.desc": "1.309 KPI dalla Libreria v4.0, organizzati in famiglie, moduli e livelli di evidenza L1–L6. Le misure descrittive restano visibili senza entrare nel punteggio.",
        "esgate.f2.k1": "1.309 KPI",
        "esgate.f2.k2": "Famiglie",
        "esgate.f3.tag": "Applicabilità",
        "esgate.f3.title": "Attivazione tri-stato",
        "esgate.f3.desc": "Ogni trigger restituisce Vero, Falso o Da verificare. Un campo vuoto non equivale mai a “sempre attivo”: il Non applicabile deriva solo da un Falso accertato.",
        "esgate.f3.k1": "Vero",
        "esgate.f3.k2": "Falso",
        "esgate.f3.k3": "Da verificare",
        "esgate.f4.tag": "Punteggio",
        "esgate.f4.title": "Pesi e punteggio ESGATE",
        "esgate.f4.desc": "Pesi base N/G/C, fattori di esposizione, normalizzazione per modulo (Base 50, Settoriale 30, Condizionati 10), aritmetica decimale e un solo arrotondamento half-up sul valore finale.",
        "esgate.f4.k1": "Base 50",
        "esgate.f4.k2": "Settoriale 30",
        "esgate.f4.k3": "Condizionati 10",
        "esgate.f5.tag": "Evidenze e gate",
        "esgate.f5.title": "Evidenze e gate di emissione",
        "esgate.f5.desc": "Le prove si valutano su pertinenza, periodo, perimetro e sufficienza. Le criticità bloccanti operano in parallelo al punteggio; sei condizioni devono essere superate prima di emettere un report completo.",
        "esgate.f5.k1": "Revisore OK",
        "esgate.f5.k2": "Criticità bloccanti",
        "esgate.f5.k3": "6 condizioni",
        "esgate.f6.tag": "Report e storico",
        "esgate.f6.title": "Report, snapshot e versioni",
        "esgate.f6.desc": "Quattro indici SOV, classi ESGATE, report leggibile e fascicolo scaricabile. Ogni versione emessa conserva uno snapshot immutabile JSON + HTML; le rettifiche creano una nuova versione collegata.",
        "esgate.f6.k1": "4 indici SOV",
        "esgate.f6.k3": "Nessuna sovrascrittura",

        "esgate.facts.f1": "KPI nel catalogo versionato",
        "esgate.facts.f2": "Regole di attivazione, tutte eseguibili",
        "esgate.facts.f3": "Blocchi del profilo Privacy e IA",
        "esgate.facts.f4": "Condizioni per un report completo",

        "esgate.method.eyebrow": "Il metodo",
        "esgate.method.title": "Regole fuori dal codice, risultati dentro uno snapshot.",
        "esgate.method.desc": "La metodologia è ancora in corso di ratifica: ogni soglia, peso e regola vive in configurazione versionata. Dove una decisione è aperta, ESGATE segnala “configurazione incompleta” invece di inventare un valore.",
        "esgate.method.tab1": "Applicabilità tri-stato",
        "esgate.method.tab2": "Pesi e punteggio",
        "esgate.method.tab3": "Evidenze e gate",
        "esgate.method.before": "Prima",
        "esgate.method.after": "Dopo",
        "esgate.method.p1title": "Nessun campo vuoto vale sì.",
        "esgate.method.p1desc": "Ogni regola di attivazione restituisce esattamente uno di tre stati: Vero, Falso o Da verificare. Il Non applicabile deriva solo da un Falso accertato; un documento mancante non rende mai un KPI non applicabile.",
        "esgate.method.p1before": "Risposte vuote trattate come “sempre attive” o come esenzione.",
        "esgate.method.p1after": "Ogni KPI è istanziato una sola volta; tutte le cause di attivazione sono registrate.",
        "esgate.method.p1cardTitle": "Valutazione dei trigger",
        "esgate.method.p1cardNote": "Un campo vuoto non equivale a sì: resta “Da verificare” finché il fatto non è confermato.",
        "esgate.method.p2title": "Un punteggio. Un solo arrotondamento.",
        "esgate.method.p2desc": "I pesi si normalizzano dopo l'attivazione, mai prima. Ogni famiglia di KPI conta una volta; i moduli si riallocano quando inattivi. Tutta l'aritmetica è decimale, con un solo arrotondamento half-up sul risultato mostrato.",
        "esgate.method.p2before": "Fogli di calcolo manuali, arrotondamenti in virgola mobile, pesi nascosti.",
        "esgate.method.p2after": "Classe assegnata sullo stesso valore mostrato nel report.",
        "esgate.method.p2cardTitle": "Composizione del punteggio",
        "esgate.method.p2cardNote": "Un solo arrotondamento half-up sul valore finale; i valori intermedi mostrati non rientrano in alcuna somma.",
        "esgate.method.p3title": "Un report completo se lo deve guadagnare.",
        "esgate.method.p3desc": "Il report parziale è sempre scaricabile; il report completo si emette solo quando tutte e sei le condizioni sono OK: copertura, prove essenziali, nessun blocco aperto, approvazione del revisore, configurazione completa e perimetro identificato.",
        "esgate.method.p3before": "Evidenze mancanti o problemi aperti ignorati per pubblicare un punteggio.",
        "esgate.method.p3after": "Le criticità bloccanti fermano l'emissione anche con un punteggio alto.",
        "esgate.method.p3cardTitle": "Gate di emissione · SOV §10.2",
        "esgate.method.p3cardNote": "Ogni versione emessa è immutabile; una rettifica apre una nuova versione collegata alla precedente.",

        "esgate.tour.eyebrow": "Tour del prodotto",
        "esgate.tour.badge": "Dati di esempio",
        "esgate.tour.title": "Dentro il back office ESGATE.",
        "esgate.tour.desc": "Una selezione di schermate ESGATE, ricostruite in HTML e CSS dal vivo con dati demo: nessuna azienda, persona, partita IVA, email o valutazione reale.",
        "esgate.tour.s1title": "Dashboard",
        "esgate.tour.s1desc": "Gauge Punteggio ESGATE, quattro indici SOV, moduli di punteggio e report leggibile con le lacune.",
        "esgate.tour.s2title": "Anagrafica",
        "esgate.tour.s2desc": "Elenco di aziende, sedi, revisori e fornitori filtrato per ruolo, con filtro rapido e colonne configurabili.",
        "esgate.tour.s3title": "Utenti e permessi",
        "esgate.tour.s3desc": "Gruppi di ruoli con conteggi utenti, account abilitati, permessi API, tema e modulo iniziale.",
        "esgate.tour.s4title": "Catalogo KPI",
        "esgate.tour.s4desc": "Perché compare ogni domanda, avvisi di configurazione incompleta, requisiti di evidenza e base di intensità.",
        "esgate.tour.s5title": "Profilo aziendale",
        "esgate.tour.s5desc": "Identità e perimetro: forma giuridica, ruolo nel gruppo, periodo di rendicontazione, sedi, paesi e valuta funzionale.",
        "esgate.tour.s6title": "Permessi del gruppo",
        "esgate.tour.s6desc": "Utenti del gruppo revisore e matrice dei permessi modulo per modulo.",
        "esgate.tour.s7title": "Dashboard azienda",
        "esgate.tour.s7desc": "Sedi collegate, revisori, fornitori principali, utenti aziendali e deroghe al metodo in un'unica vista.",
        "esgate.tour.s8title": "Impostazioni",
        "esgate.tour.s8desc": "Impostazioni ricercabili con sezioni ad accordion: aggiornamenti, formati anagrafica, moduli e sicurezza.",
        "esgate.tour.s9title": "Recupero password",
        "esgate.tour.s9desc": "Scheda di recupero self-service: username ed email registrata con istruzioni e note chiare.",
        "esgate.tour.s10title": "Registrazione",
        "esgate.tour.s10desc": "Creazione utenza pubblica con tipo profilo e campi obbligatori di identità e perimetro.",
        "esgate.tour.s11title": "Report e validazione",
        "esgate.tour.s11desc": "Le sei condizioni di emissione, azioni per report parziale e completo, versioni emesse e criticità.",

        "esgate.menu.eyebrow": "Mappa completa del back office",
        "esgate.menu.badge": "8 aree · 40+ funzioni",
        "esgate.menu.title": "Otto aree, un unico flusso di valutazione.",
        "esgate.menu.desc": "Dal profilo aziendale allo snapshot emesso, ogni area condivide le stesse regole versionate, gli stessi ruoli e la stessa tracciabilità.",
        "esgate.menu.g1title": "Dashboard",
        "esgate.menu.g1desc": "La valutazione a colpo d'occhio, dal punteggio alle lacune.",
        "esgate.menu.i1": "Gauge Punteggio ESGATE",
        "esgate.menu.i2": "Indici di sintesi SOV",
        "esgate.menu.i3": "Moduli di punteggio",
        "esgate.menu.i4": "Report leggibile e lacune",
        "esgate.menu.i5": "Sedi collegate",
        "esgate.menu.g2title": "Profilo aziendale",
        "esgate.menu.g2desc": "Identità, perimetro e fatti che guidano le domande.",
        "esgate.menu.i6": "Elenco anagrafiche",
        "esgate.menu.i7": "Identità e perimetro",
        "esgate.menu.i8": "Classificazione NACE e dimensione",
        "esgate.menu.i9": "Trigger regolatori",
        "esgate.menu.i10": "Geografia e sedi",
        "esgate.menu.i11": "Catena del valore e blocchi Privacy e IA",
        "esgate.menu.g3title": "Catalogo KPI",
        "esgate.menu.g3desc": "Indicatori versionati, applicabilità e requisiti di evidenza.",
        "esgate.menu.i12": "Report KPI per azienda e periodo",
        "esgate.menu.i13": "“Perché vedi queste domande”",
        "esgate.menu.i14": "KPI applicabili e famiglie",
        "esgate.menu.i15": "Evidenze L1–L6 e controlli revisore",
        "esgate.menu.i16": "Misure, intensità e fasce di confronto",
        "esgate.menu.i17": "Avvisi di configurazione incompleta",
        "esgate.menu.g4title": "Calcolo e report",
        "esgate.menu.g4desc": "Dai pesi alla versione emessa e immutabile.",
        "esgate.menu.i18": "Pesi normalizzati",
        "esgate.menu.i19": "Punteggi di modulo e riallocazione",
        "esgate.menu.i20": "Quattro indici SOV",
        "esgate.menu.i21": "Classi ESGATE",
        "esgate.menu.i22": "Versioni report e rettifiche",
        "esgate.menu.i23": "Snapshot immutabile JSON + HTML",
        "esgate.menu.g5title": "Ruoli e permessi",
        "esgate.menu.g5desc": "Nove gruppi, autorizzazioni esplicite e accesso per modulo.",
        "esgate.menu.i24": "Azienda e sede",
        "esgate.menu.i25": "Certificatore / revisore",
        "esgate.menu.i26": "Fornitore (solo su invito)",
        "esgate.menu.i27": "Lettore e compilatore",
        "esgate.menu.i28": "Amministratore e responsabile metodologico",
        "esgate.menu.i29": "Matrice permessi per modulo",
        "esgate.menu.g6title": "Partner e autorizzazioni",
        "esgate.menu.g6desc": "Sedi, revisori, fornitori e utenti aziendali.",
        "esgate.menu.i30": "Sedi collegate e approvazioni",
        "esgate.menu.i31": "Autorizzazione e assegnazione revisore",
        "esgate.menu.i32": "Fornitori principali e scheda U/N",
        "esgate.menu.i33": "Link invito fornitore e condivisione",
        "esgate.menu.i34": "Utenti della mia azienda",
        "esgate.menu.g7title": "Metodo e deroghe",
        "esgate.menu.g7desc": "Richieste, approvazioni e piena tracciabilità.",
        "esgate.menu.i35": "Richieste di deroga al metodo",
        "esgate.menu.i36": "Autorizza, respingi, revoca",
        "esgate.menu.i37": "Storico deroghe",
        "esgate.menu.i38": "Registro operazioni e log tecnici",
        "esgate.menu.g8title": "Amministrazione",
        "esgate.menu.g8desc": "Impostazioni piattaforma, aggiornamenti, backup e ricerca globale.",
        "esgate.menu.i39": "Impostazioni ricercabili",
        "esgate.menu.i40": "Aggiornamenti e canale pre-release",
        "esgate.menu.i41": "Backup",
        "esgate.menu.i42": "Impostazioni API",
        "esgate.menu.i43": "Registrazione e recupero password",

        "esgate.sec.eyebrow": "Sicurezza e stack",
        "esgate.sec.title": "Regole fuori dal codice, evidenze dentro il fascicolo.",
        "esgate.sec.desc": "ESGATE estende OpenSTAManager con moduli dedicati, migrazioni idempotenti e configurazione versionata. Ogni output è riproducibile, limitato e tracciabile.",
        "esgate.sec.s1title": "Regole fuori dal codice",
        "esgate.sec.s1desc": "Nessuna soglia, peso, valore ammesso o formula vive nel codice sorgente: tutto arriva da configurazione versionata. Quando una decisione è aperta, ESGATE segnala “configurazione incompleta” invece di scegliere un valore predefinito.",
        "esgate.sec.s2title": "Aritmetica decimale e immutabilità",
        "esgate.sec.s2desc": "Nessun numero in virgola mobile: aritmetica decimale controllata, nessun arrotondamento intermedio, un solo arrotondamento half-up sul valore finale. Le librerie pubblicate sono in sola lettura e ogni valutazione conserva uno snapshot congelato di profilo, regole, dizionari e formule.",
        "esgate.sec.s3title": "Ruoli, log e gate di emissione",
        "esgate.sec.s3desc": "Nove gruppi di ruoli con permessi per modulo, due registri separati (operazioni di merito e accessi tecnici), criticità bloccanti indipendenti dal punteggio e un gate che rilascia il report completo solo con tutte e sei le condizioni OK.",
        "esgate.sec.stackTitle": "Costruito su OpenSTAManager, disegnato per ESGATE",
        "esgate.sec.stackDesc": "Tabelle dedicate esgate_* e moduli personalizzati per catalogo KPI e profilo aziendale, migrazioni idempotenti, PHP 8.3 e MySQL/MariaDB in Docker dietro Apache. Libreria di punteggio, configurazione e documenti SOV sono versionati insieme alla valutazione. ESGATE è uno strumento di valutazione tecnica: non è un ente di certificazione, un rating pubblico né un sostituto della rendicontazione legale.",
        "esgate.sec.link": "Parliamo del progetto",

        "esgate.cta.eyebrow": "Il progetto",
        "esgate.cta.title": "Vuoi approfondire ESGATE?",
        "esgate.cta.desc": "ESGATE è un motore di regole ESG versionato: profilo aziendale, catalogo KPI, attivazione tri-stato, punteggio parametrico, valutazione delle evidenze, gate di emissione e snapshot immutabili del report. Racconto volentieri architettura, motore di regole e modello di versionamento.",
        "esgate.cta.btn1": "Contattami",
        "esgate.cta.btn2": "Torna al portfolio",
        "esgate.footer.colEsgate": "ESGATE",

        "akerus.nav.overview": "Panoramica",
        "akerus.nav.capabilities": "Funzionalità",
        "akerus.nav.method": "Come funziona",
        "akerus.nav.tour": "Tour",
        "akerus.nav.backoffice": "Back office",
        "akerus.nav.stack": "Stack",
        "akerus.nav.contact": "Contattami",
        "akerus.nav.back": "Torna al portfolio",

        "akerus.hero.eyebrowRole": "Registri di conduzione e manutenzione impianti",
        "akerus.hero.title": "Ogni lettura,<br class=\"hidden lg:block\"> firmata e tracciabile.",
        "akerus.hero.lead": "Registri di conduzione digitali, piani di manutenzione, presidi e richieste di intervento per un impianto di depurazione.",
        "akerus.hero.sub": "Akerus trasforma i registri cartacei in una scheda condivisa e guidata dalla data: gli operatori inseriscono letture e note ora per ora, la firma congela i dati in uno snapshot e una richiesta diventa un intervento straordinario senza reinserire nulla. Intorno ai registri, impianti, componenti, schede e voci di manutenzione, interventi programmati, collaudi e report PDF A3 restano in un unico sistema.",
        "akerus.hero.cta1": "Scopri come funziona",
        "akerus.hero.cta2": "Esplora il flusso",
        "akerus.hero.trust": "Registri di conduzione · Firme e snapshot · Interventi programmati · Manutenzione impianti · Report PDF A3.",

        "akerus.intro.eyebrow": "Il flusso operativo",
        "akerus.intro.title": "Dalla lettura oraria al report firmato.",
        "akerus.intro.desc": "Il registro è il centro del flusso: operatori, letture e note alimentano la firma, la firma congela i dati e tutto ciò che richiede un'azione diventa un intervento tracciato.",
        "akerus.intro.watch": "Guarda il flusso",
        "akerus.flow.panel": "Akerus · flusso operativo",
        "akerus.flow.live": "Registro condiviso",
        "akerus.flow.s1title": "Scheda del giorno",
        "akerus.flow.s1sub": "Modello, data, gruppi, campi e ore",
        "akerus.flow.s2title": "Compilazione condivisa",
        "akerus.flow.s2sub": "Operatori, righe assegnate, celle bloccate",
        "akerus.flow.s3title": "Firma e snapshot",
        "akerus.flow.s3sub": "Dati congelati, modifiche bloccate, storico",
        "akerus.flow.s4title": "Report e azione",
        "akerus.flow.s4sub": "PDF A3, recap mensile, intervento straordinario",
        "akerus.flow.note": "Ogni lettura resta legata all'operatore, all'ora e all'impianto. Quando un valore è fuori soglia o serve un intervento, la richiesta nasce dalla scheda con un riferimento diretto al registro di origine.",

        "akerus.cap.eyebrow": "Cosa fa Akerus",
        "akerus.cap.title": "Registro di conduzione, piano di manutenzione e lavoro sul campo nello stesso posto.",
        "akerus.cap.desc": "Sei aree costruite attorno al vero ciclo operativo di un impianto di depurazione: registro, firma, intervento, manutenzione, asset e collaudi.",
        "akerus.f1.tag": "Registri di conduzione",
        "akerus.f1.title": "Registri di conduzione modellati",
        "akerus.f1.desc": "Quattro modelli pronti — digestori (Linea A/B), centrifuga, essiccamento e richiesta intervento — con gruppi, codici tecnici, unità, soglie Min/Max, ore, letture, contatori e totalizzatori configurabili.",
        "akerus.f2.tag": "Compilazione condivisa",
        "akerus.f2.title": "Compilazione condivisa per turno",
        "akerus.f2.desc": "Gli operatori lavorano sulla stessa scheda giornaliera nelle 24 ore. La riga viene assegnata a chi la salva per primo, le celle compilate da altri diventano in sola lettura e i valori pre-firma restano bloccati.",
        "akerus.f3.tag": "Firma",
        "akerus.f3.title": "Firma con snapshot immutabile",
        "akerus.f3.desc": "Più operatori possono firmare la scheda; ogni firma conserva uno snapshot di letture, turni e soglie. Le righe firmate si bloccano, le soglie non sono più modificabili e report e note usano solo valori firmati.",
        "akerus.f4.tag": "Interventi",
        "akerus.f4.title": "Dal registro all'intervento",
        "akerus.f4.desc": "Una richiesta aperta nel registro diventa un intervento straordinario collegato alla scheda di origine, con ore, materiali, spese, CIG/CUP, priorità, sessione e firma del responsabile con data.",
        "akerus.f5.tag": "Asset e presidi",
        "akerus.f5.title": "Impianti, componenti e presidi",
        "akerus.f5.desc": "Anagrafica impianti con matricola, cliente, sede, categoria, tecnico e ubicazione; componenti e storico; schede manutenzione con frequenze e ricambi; presidi con tecnici e giorni.",
        "akerus.f6.tag": "Manutenzione e report",
        "akerus.f6.title": "Piani di manutenzione, collaudi e PDF A3",
        "akerus.f6.desc": "Interventi programmati generati da contratti, impianti, giorno mensile preferito e festivi; collaudi biennali-normativi e per interventi invasivi con prossime scadenze; report PDF A3 automatici e recap mensili.",
        "akerus.facts.f1": "Modelli di registro: digestori, centrifuga, essiccamento, richiesta",
        "akerus.facts.f2": "Turni condivisi con letture Linea A / B",
        "akerus.facts.f3": "Snapshot immutabile per ogni firma",
        "akerus.facts.f4": "Report PDF A3 generati automaticamente",

        "akerus.method.eyebrow": "Come funziona",
        "akerus.method.title": "La logica della carta, senza la carta.",
        "akerus.method.desc": "Il registro mantiene la struttura del modulo cartaceo — modelli, gruppi, righe e colonne — e aggiunge quello che la carta non può fare: turni condivisi, validazione in tempo reale, firme con snapshot e report automatici.",
        "akerus.method.tab1": "Compilazione condivisa",
        "akerus.method.tab2": "Firma e blocco",
        "akerus.method.tab3": "Dal registro all'intervento",
        "akerus.method.before": "Prima",
        "akerus.method.after": "Dopo",
        "akerus.method.p1title": "La scheda del giorno, condivisa tra operatori.",
        "akerus.method.p1desc": "Ogni modello ha gruppi, ore e campi tecnici con soglie Min/Max. Il primo operatore che salva una riga la possiede; i colleghi vedono le celle compilate in sola lettura e lavorano sulle ore rimanenti.",
        "akerus.method.p1before": "Un modulo cartaceo per turno, trascritto poi in un foglio di calcolo.",
        "akerus.method.p1after": "Una scheda condivisa per data, con proprietario e blocchi su ogni riga.",
        "akerus.method.p1cardTitle": "Turni condivisi · 22/12/2026",
        "akerus.method.p1cardNote": "La scheda si comporta come un modulo cartaceo, ma ogni cella sa chi l'ha scritta e quando.",
        "akerus.method.p2title": "La firma congela il dato.",
        "akerus.method.p2desc": "Ogni firma dell'operatore conserva uno snapshot di letture, turni e soglie di quel momento. Le righe firmate si bloccano, la modifica delle soglie viene disabilitata e report e note includono solo valori firmati.",
        "akerus.method.p2before": "Una firma autografa che non congela ciò che è stato scritto.",
        "akerus.method.p2after": "Uno snapshot verificabile e righe bloccate dopo ogni firma.",
        "akerus.method.p2cardTitle": "Firme e snapshot",
        "akerus.method.p2cardNote": "Lo snapshot congelato resiste a qualsiasi modifica successiva: è la prova di ciò che era registrato al momento della firma.",
        "akerus.method.p3title": "Dal registro all'intervento tracciato.",
        "akerus.method.p3desc": "Quando una lettura richiede un'azione, dal registro si crea direttamente un intervento straordinario con la scheda di origine come riferimento. La manutenzione programmata segue contratti, impianti, giorni preferiti e festivi, con limite giornaliero.",
        "akerus.method.p3before": "Una nota sulla carta, una telefonata, una richiesta ricopiata da zero.",
        "akerus.method.p3after": "Un intervento collegato con ore, materiali, costi e firma del responsabile.",
        "akerus.method.p3cardTitle": "Dal registro all'intervento",
        "akerus.method.p3cardNote": "Lo stesso intervento alimenta avanzamento lavori, costi, report PDF e il successivo piano di manutenzione.",

        "akerus.tour.eyebrow": "Tour del prodotto",
        "akerus.tour.badge": "Dati di esempio",
        "akerus.tour.title": "Dentro il back office dell'impianto.",
        "akerus.tour.desc": "Una selezione delle schermate EasyWork / Akerus, ricostruite in HTML e CSS con dati demo: nessun impianto, persona, sezione, matricola o intervento reale.",
        "akerus.tour.s1title": "Dashboard e calendario di pianificazione",
        "akerus.tour.s1desc": "Widget operativi, filtri per stato e squadra e calendario settimanale con promemoria degli interventi.",
        "akerus.tour.s2title": "Interventi straordinari",
        "akerus.tour.s2desc": "Elenco colorato degli interventi con sezione, codice macchina, impianto, componente, attività principale e stato.",
        "akerus.tour.s3title": "Schede manutenzione",
        "akerus.tour.s3desc": "Categorie asset, schede manutenzione e codici ricambio in un unico elenco ricercabile.",
        "akerus.tour.s4title": "Registro digestori",
        "akerus.tour.s4desc": "Schede Linea A e Linea B con codici tecnici raggruppati, unità, soglie Min/Max e celle di lettura orarie.",
        "akerus.tour.s5title": "Contatori, note di turno e totalizzatori",
        "akerus.tour.s5desc": "Contatori mattina, pomeriggio e notte, note di fine turno e totalizzatori orari prima di salvare e firmare.",
        "akerus.tour.s6title": "Registro essiccamento",
        "akerus.tour.s6desc": "Scheda trasposta del comparto essiccamento: codici, descrizioni, unità, soglie e colonne orarie.",
        "akerus.tour.s7title": "Sezioni impianto",
        "akerus.tour.s7desc": "Albero gerarchico dell'impianto, dalle sezioni di trattamento fino a ogni sotto-sezione.",
        "akerus.tour.s8title": "Categorie asset",
        "akerus.tour.s8desc": "Gruppi asset con colore, note, apparati associati e blocco dell'eliminazione quando sono collegati impianti.",
        "akerus.tour.s9title": "Quaderno macchina",
        "akerus.tour.s9desc": "Dettagli impianto, ultimo intervento straordinario, allegati e stampa del quaderno macchina.",
        "akerus.tour.s10title": "Richiesta intervento",
        "akerus.tour.s10desc": "Modulo di richiesta dal registro con tipo di lavoro, descrizione, firma del richiedente e interventi inseriti nella giornata.",
        "akerus.tour.s11title": "Scheda registro PDF A3",
        "akerus.tour.s11desc": "Scheda A3 stampabile con carta intestata Akerus, soglie, colonne orarie e spazi per le firme.",

        "akerus.menu.eyebrow": "Mappa completa del back office",
        "akerus.menu.badge": "8 aree · 40+ funzioni",
        "akerus.menu.title": "Tutti i processi dell'impianto, nello stesso flusso.",
        "akerus.menu.desc": "Dal registro di conduzione alla manutenzione, ai collaudi e all'amministrazione: ogni area condivide gli stessi impianti, componenti, contratti e tracciabilità.",
        "akerus.menu.g1title": "Registri di conduzione",
        "akerus.menu.g1desc": "Modelli, gruppi, campi e letture orarie.",
        "akerus.menu.i1": "Schede per data e modello",
        "akerus.menu.i2": "Modelli digestori, centrifuga, essiccamento, richiesta",
        "akerus.menu.i3": "Gruppi, codici tecnici e unità",
        "akerus.menu.i4": "Soglie Min/Max per campo",
        "akerus.menu.i5": "Ore, letture, contatori giornalieri",
        "akerus.menu.i6": "Totalizzatori e note per turno",
        "akerus.menu.g2title": "Compilazione e firme",
        "akerus.menu.g2desc": "Turni condivisi, blocchi, snapshot e stampe.",
        "akerus.menu.i7": "Compilazione oraria condivisa",
        "akerus.menu.i8": "Assegnazione righe e blocchi",
        "akerus.menu.i9": "Valori pre-firma",
        "akerus.menu.i10": "Firme multiple e snapshot",
        "akerus.menu.i11": "Schede e stampe PDF A3",
        "akerus.menu.g3title": "Interventi",
        "akerus.menu.g3desc": "Richieste, interventi programmati e straordinari tracciati.",
        "akerus.menu.i12": "Richieste di intervento",
        "akerus.menu.i13": "Interventi programmati",
        "akerus.menu.i14": "Interventi straordinari dai registri",
        "akerus.menu.i15": "Ore, materiali e spese",
        "akerus.menu.i16": "CIG, CUP e dati appalto",
        "akerus.menu.i17": "Firma responsabile e data",
        "akerus.menu.g4title": "Manutenzione",
        "akerus.menu.g4desc": "Schede, frequenze, piani e presidi.",
        "akerus.menu.i18": "Schede manutenzione",
        "akerus.menu.i19": "Voci manutenzione e frequenze",
        "akerus.menu.i20": "Programmi di manutenzione",
        "akerus.menu.i21": "Programmazione automatica",
        "akerus.menu.i22": "Presidi e tecnici",
        "akerus.menu.i23": "Storico interventi per impianto",
        "akerus.menu.g5title": "Impianti e asset",
        "akerus.menu.g5desc": "Anagrafica impianti, componenti, ricambi e misure.",
        "akerus.menu.i24": "Anagrafica impianti",
        "akerus.menu.i25": "Categorie e tipologie impianto",
        "akerus.menu.i26": "Componenti impianto e storico",
        "akerus.menu.i27": "Schede macchina e ricambi",
        "akerus.menu.i28": "Misure e monitoraggio",
        "akerus.menu.g6title": "Collaudi e scadenze",
        "akerus.menu.g6desc": "Collaudi normativi e prossime scadenze.",
        "akerus.menu.i29": "Collaudi biennali-normativi",
        "akerus.menu.i30": "Collaudi per interventi invasivi",
        "akerus.menu.i31": "Date ultimo e prossimo collaudo",
        "akerus.menu.i32": "Stato rilascio impianto",
        "akerus.menu.i33": "Scadenze e promemoria",
        "akerus.menu.g7title": "Contratti e amministrazione",
        "akerus.menu.g7desc": "Avanzamento lavori, contratti e gestionale.",
        "akerus.menu.i34": "Avanzamento commesse e SAL",
        "akerus.menu.i35": "Contratti e clienti",
        "akerus.menu.i36": "Preventivi e ordini",
        "akerus.menu.i37": "Fatture e acquisti",
        "akerus.menu.i38": "Report e statistiche",
        "akerus.menu.g8title": "Accessi e piattaforma",
        "akerus.menu.g8desc": "Gruppi, permessi e amministrazione OpenSTAManager.",
        "akerus.menu.i39": "Gruppi e permessi",
        "akerus.menu.i40": "Ruolo capo squadra amministratore",
        "akerus.menu.i41": "Regole workflow interventi",
        "akerus.menu.i42": "Anagrafiche e zone",
        "akerus.menu.i43": "Amministrazione OpenSTAManager",

        "akerus.sec.eyebrow": "Sicurezza e stack",
        "akerus.sec.title": "Un OpenSTAManager personalizzato, costruito attorno all'impianto.",
        "akerus.sec.desc": "Moduli e tabelle dedicati estendono OpenSTAManager senza toccarne il core: registri, piani di manutenzione, collaudi, impianti e interventi condividono clienti, contratti, articoli e permessi.",
        "akerus.sec.s1title": "Moduli custom su OpenSTAManager",
        "akerus.sec.s1desc": "Moduli dedicati per registri di conduzione, presidi, schede manutenzione, programmi di manutenzione, interventi programmati e impianti, con tabelle osm_* e my_* e migrazioni versionate e idempotenti.",
        "akerus.sec.s2title": "Dati congelati e blocchi per ruolo",
        "akerus.sec.s2desc": "Snapshot salvati alla firma, righe e soglie bloccate, valori di altri operatori in sola lettura, tabelle storiche separate e permessi per gruppo, incluso il ruolo capo squadra amministratore.",
        "akerus.sec.s3title": "Automazione, pianificazione e PDF A3",
        "akerus.sec.s3desc": "Programmazione automatica dai piani di manutenzione con giorno mensile preferito, festivi e limite giornaliero; template PDF A3 per i registri e recap mensile degli interventi generati dai dati registrati.",
        "akerus.sec.stackTitle": "Costruito su OpenSTAManager, su misura per le operazioni d'impianto",
        "akerus.sec.stackDesc": "PHP e MySQL/MariaDB su Bootstrap/AdminLTE, esteso con moduli dedicati, tabelle storiche per campi, totalizzatori e contatori, script di programmazione automatica, template PDF A3 e permessi granulari per gruppo. Impianti, contratti, articoli, fatture e interventi restano nello stesso gestionale.",
        "akerus.sec.link": "Parliamo del progetto",

        "akerus.cta.eyebrow": "Il progetto",
        "akerus.cta.title": "Vuoi approfondire Akerus?",
        "akerus.cta.desc": "Akerus digitalizza registri di conduzione, firme, piani di manutenzione, presidi e richieste di intervento di un impianto di depurazione. Racconto volentieri architettura, registri condivisi, snapshot e flusso di manutenzione.",
        "akerus.cta.btn1": "Contattami",
        "akerus.cta.btn2": "Torna al portfolio",
        "akerus.footer.colAkerus": "Akerus",

        "process.eyebrow": "Metodo",
        "process.title": "Un sito web è essenziale per la tua attività.",
        "process.link": "Inizia un progetto",
        "process.intro": "Aumenta le possibilità di vendere i tuoi prodotti e servizi. Ecco i principali vantaggi dell'essere online.",
        "process.s1title": "Vantaggi dell'essere online",
        "process.s1tag": "Perché ti serve un sito web?",
        "process.s1panel": "Presenza online",
        "process.s1badge": "7 vantaggi",
        "process.s2panel": "Lavoro manuale",
        "process.s2badge": "5 problemi",
        "process.s1i1": "Monitora le tue statistiche",
        "process.s1i2": "Comprendi l'impatto del tuo sito",
        "process.s1i3": "Dai credibilità alla tua attività",
        "process.s1i4": "Digitalizza la tua attività",
        "process.s1i5": "Monetizza il tuo sito",
        "process.s1i6": "Posizionati su Google",
        "process.s1i7": "Supporta il tuo progetto online",
        "process.s2title": "Problemi comuni",
        "process.s2tag": "Gestisci un'attività di servizi?",
        "process.s2i1": "Acquisti di prodotti in ritardo",
        "process.s2i2": "Cancellazioni dell'ultimo minuto",
        "process.s2i3": "Disponibilità del personale sovrapposte",
        "process.s2i4": "Calendario appuntamenti dispersivo",
        "process.s2i5": "Prenotazioni sparse tra i social",
        "process.s3titleA": "Tutto",
        "process.s3titleB": "automatizzato",
        "process.s3tag": "Pronto ad automatizzare?",
        "process.s3webSub": "Appuntamenti e acquisti",
        "process.s3site": "Sito web",
        "process.s3siteSub": "Clienti da social, telefono e web",
        "process.s3manual": "Prenotazione manuale",
        "process.s3manualSub": "Niente più caos dell'ultimo minuto",




        "suite.eyebrow": "Piattaforma gestionale",
        "suite.title": "Una piattaforma. Ogni processo.",
        "suite.link": "Parliamo del tuo progetto",
        "suite.desc": "Un gestionale modulare: anagrafiche, vendite, magazzino, interventi e report in un unico posto.",
        "suite.tab1": "Anagrafiche &amp; CRM",
        "suite.tab2": "Vendite &amp; Acquisti",
        "suite.tab3": "Magazzino &amp; Asset",
        "suite.tab4": "Interventi &amp; Commesse",
        "suite.tab5": "Report &amp; Compliance",
        "suite.sideCustomers": "Clienti",
        "suite.sideSales": "Vendite &amp; acquisti",
        "suite.sideInventory": "Magazzino",
        "suite.sideWorkorders": "Interventi",
        "suite.sideReports": "Report",
        "suite.userRole": "Amministratore",
        "suite.breadcrumb": "Dashboard / Operazioni",
        "suite.synced": "Sincronizzato 100%",
        "suite.custDesc": "Aziende, contatti e storico in un'unica scheda.",
        "suite.custActiveBadge": "128 attivi",
        "suite.kpiActive": "Clienti attivi",
        "suite.kpiOpp": "Opportunità aperte",
        "suite.kpiResp": "Risposta media",
        "suite.colCustomer": "Cliente",
        "suite.colCity": "Città",
        "suite.colContact": "Contatto",
        "suite.colStatus": "Stato",
        "suite.cityMilan": "Milano (MI)",
        "suite.cityRome": "Roma (RM)",
        "suite.cityTurin": "Torino (TO)",
        "suite.cityNaples": "Napoli (NA)",
        "suite.stActive": "Attivo",
        "suite.salesDesc": "Dal preventivo alla fattura, un unico flusso documentale.",
        "suite.flowQuote": "Preventivo",
        "suite.flowOrder": "Ordine",
        "suite.flowNote": "DDT",
        "suite.flowInvoice": "Fattura",
        "suite.colDocument": "Documento",
        "suite.colAmount": "Importo",
        "suite.stDraft": "Bozza",
        "suite.stConfirmed": "Confermato",
        "suite.stShipped": "Spedito",
        "suite.stInvoiced": "Fatturato",
        "suite.salesNote": "Documenti collegati: ogni passaggio mantiene sincronizzati prezzi, quantità e dati cliente.",
        "suite.invDesc": "Giacenze, lotti e numeri di serie sotto controllo.",
        "suite.invBadge": "Seriale · Lotto · Scadenza",
        "suite.invSerial": "S/N 0042 · Magazzino A",
        "suite.invHours": "Ore operative rimanenti",
        "suite.invCycles": "Cicli rimanenti",
        "suite.colItem": "Articolo",
        "suite.colWarehouse": "Magazzino",
        "suite.colOnHand": "Disponibili",
        "suite.colReorder": "Riordino",
        "suite.itemSeal": "Kit guarnizioni",
        "suite.itemBearing": "Cuscinetto 6204",
        "suite.itemFilter": "Cartuccia filtro",
        "suite.low": "12 · Basso",
        "suite.invNote": "Usa le frecce per aggiornare la vita residua — i valori lampeggiano in blu.",
        "suite.woDesc": "Pianifica, assegna e monitora ogni attività.",
        "suite.wo1": "Linea A · Manutenzione preventiva",
        "suite.wo1meta": "M. Verdi · Oggi 14:00",
        "suite.stScheduled": "Pianificato",
        "suite.wo2": "Packaging · Aggiornamento linea",
        "suite.wo2meta": "L. Bianchi · Domani 09:00",
        "suite.stInProgress": "In corso",
        "suite.wo3": "Magazzino · Inventario",
        "suite.wo3meta": "S. Viola · 09 Giu",
        "suite.stDone": "Completato",
        "suite.repDesc": "KPI, export e audit trail.",
        "suite.repStock": "Report giacenze mensile",
        "suite.repStatement": "Estratto conto cliente",
        "suite.repSales": "Vendite per cliente",
        "suite.compGdpr": "Audit log GDPR",
        "suite.stVerified": "Verificato",
        "suite.compRbac": "Accessi basati su ruoli",
        "suite.stEnabled": "Attivo",
        "suite.compRetention": "Conservazione documenti",
        "suite.stOnFile": "Archiviato",
        "suite.compBackup": "Backup &amp; ripristino",
        "suite.stTested": "Testato",



        "contact.eyebrow": "Contatti",
        "contact.title": "Costruiamo qualcosa insieme.",
        "contact.sub": "Che si tratti di un progetto, una collaborazione o un semplice saluto, mi farebbe piacere sentirti.",
        "contact.placeholder": "Raccontami il tuo progetto",

        "footer.stripTitle": "Hai un progetto in mente?",
        "footer.stripSub": "Parliamo della tua prossima piattaforma.",
        "footer.email": "Email",
        "footer.desc": "Sviluppatore Software &amp; Progettista di Sistemi IT con base a Napoli, Italia.",
        "footer.find": "Trovami su",
        "footer.and": "e",
        "footer.col1": "Progetti",
        "footer.col4": "Contatti",
        "footer.col5": "Sito",
        "footer.rights": "© 2026 Alex Di Paolo. Tutti i diritti riservati.",
        "footer.cookies": "Preferenze cookie",
        "footer.top": "Torna su",

        "cookie.title": "Cookie e Privacy",
        "cookie.text": "Questo portfolio utilizza cookie analitici anonimi (Google Analytics) per capire come i visitatori usano il sito. Nessun dato personale viene archiviato o venduto. Quando decidi di contattarmi — con il tuo numero di telefono su <a href=\"https://wa.me/393314643804\" target=\"_blank\" rel=\"noopener noreferrer\">WhatsApp</a> o il tuo indirizzo email — i tuoi dati sono usati solo per risponderti.",
        "cookie.accept": "Accetta tutto",
        "cookie.necessary": "Solo necessari",
        "cookie.manage": "Gestisci preferenze",
        "cookie.prefsTitle": "Preferenze cookie",
        "cookie.prefsIntro": "Scegli quali cookie consentire. I cookie necessari sono sempre attivi perché il sito non può funzionare senza di essi.",
        "cookie.reqName": "Necessari",
        "cookie.reqDesc": "Necessari per il funzionamento del sito e per ricordare la tua scelta.",
        "cookie.always": "Sempre attivi",
        "cookie.anaName": "Analitici",
        "cookie.anaDesc": "Statistiche anonime (Google Analytics 4) su come i visitatori usano il portfolio. Nessun dato personale viene raccolto.",
        "cookie.save": "Salva preferenze",
        "theme.toLight": "Passa al tema chiaro",
        "theme.toDark": "Passa al tema scuro",
        "lang.action": "Passa all'inglese"
    };

    // English labels for the programmatic buttons (HTML default is English,
    // but the label must be restored when switching back from Italian).
    var EN_EXTRA = {
        "theme.toLight": "Switch to light theme",
        "theme.toDark": "Switch to dark theme",
        "lang.action": "Switch to Italian"
    };

    // All elements with data-i18n, captured once (the DOM is static).
    var els = Array.prototype.slice.call(document.querySelectorAll("[data-i18n]"));
    // Remember each element's original (English) HTML on first run so we can
    // restore it exactly, including nested markup like the "&" in titles.
    els.forEach(function (el) {
        if (el.dataset.i18nEn === undefined) el.dataset.i18nEn = el.innerHTML;
    });

    var langBtn = document.getElementById("langBtn");
    var langFlag = document.getElementById("langFlag");

    function t(key) {
        var lang = currentLang();
        if (lang === "it") return IT[key] || key;
        return EN_EXTRA[key] || key;
    }

    function currentLang() {
        return document.documentElement.getAttribute("lang") === "it" ? "it" : "en";
    }

    /**
     * @description Applies a language: swaps every [data-i18n] element,
     *   updates <html lang>, the flag and the accessible labels.
     * @param {string} lang - "it" or "en".
     * @returns {void} Nothing.
     */
    function applyLang(lang) {
        if (lang !== "it") lang = "en";
        document.documentElement.setAttribute("lang", lang);
        els.forEach(function (el) {
            var key = el.getAttribute("data-i18n");
            if (lang === "it" && IT[key] !== undefined) {
                // innerHTML (not textContent) because cookie.text contains a link
                // and several strings contain "&amp;". All strings are authored
                // in this file, so no untrusted content is injected.
                el.innerHTML = IT[key];
            } else {
                el.innerHTML = el.dataset.i18nEn;
            }
        });
        if (langFlag) langFlag.textContent = lang === "it" ? "🇮🇹" : "🇬🇧";
        if (langBtn) langBtn.setAttribute("aria-label", t("lang.action"));
        // Refresh the theme toggle label in the new language.
        if (window.__applyTheme) window.__applyTheme(document.documentElement.getAttribute("data-theme") || "dark");
        // Refresh dynamic approval labels (card + panel) in the new language.
        if (window.__refreshApprovals) window.__refreshApprovals();
        // Refresh the Athena product page dynamic labels, if present.
        if (window.__refreshAthenaFeature) window.__refreshAthenaFeature();
        if (window.__refreshAthenaSuggestion) window.__refreshAthenaSuggestion();
        if (document.documentElement.dataset.page === "athena") {
            document.title = lang === "it"
                ? "Athena — Piattaforma multi-tenant per abbonamenti e accessi museali | Alex Di Paolo"
                : "Athena — Multi-tenant Museum Pass & Access Platform | Alex Di Paolo";
        }
        if (document.documentElement.dataset.page === "skyfly") {
            document.title = lang === "it"
                ? "SkyFly - Gestionale verticale per ricambi aeronautici | Alex Di Paolo"
                : "SkyFly - Vertical ERP for Aeronautical Spare Parts | Alex Di Paolo";
        }
        if (document.documentElement.dataset.page === "easywork") {
            document.title = lang === "it"
                ? "Easy Work - Piattaforma gestionale e flusso DevOps | Alex Di Paolo"
                : "Easy Work - Business Management Platform & DevOps Workflow | Alex Di Paolo";
        }
        if (document.documentElement.dataset.page === "akerus") {
            document.title = lang === "it"
                ? "Akerus - Registri di conduzione e manutenzione impianti | Alex Di Paolo"
                : "Akerus - Digital Operating Logs & Plant Maintenance | Alex Di Paolo";
        }
        if (document.documentElement.dataset.page === "esgate") {
            document.title = lang === "it"
                ? "ESGATE - Motore di regole ESG e fascicolo verificabile | Alex Di Paolo"
                : "ESGATE - ESG Rule Engine & Verifiable Assessment | Alex Di Paolo";
        }
        if (document.documentElement.dataset.page === "kairos") {
            document.title = lang === "it"
                ? "Kairos Tech Lab - Sito corporate, privacy e carta intestata ISO 27001 | Alex Di Paolo"
                : "Kairos Tech Lab - Corporate Website, Privacy & ISO 27001 Letterhead | Alex Di Paolo";
        }
        try {
            localStorage.setItem(STORAGE_KEY, lang);
        } catch (e) {
            // Ignore storage errors: the language still applies to this session.
        }
    }

    function readLang() {
        try {
            return localStorage.getItem(STORAGE_KEY) === "it" ? "it" : "en";
        } catch (e) {
            return "en";
        }
    }

    // Expose a tiny API for debugging.
    window.__i18n = { t: t, apply: applyLang, current: currentLang };

    if (langBtn) {
        langBtn.addEventListener("click", function () {
            applyLang(currentLang() === "en" ? "it" : "en");
        });
    }

    // Apply the saved (or default English) language on boot.
    applyLang(readLang());
})();
