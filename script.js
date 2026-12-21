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

    ["home", "projects", "process", "contact"].forEach((id) => {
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
        rows.forEach((row) => {
            row.addEventListener("click", () => {
                rows.forEach((r) => {
                    const on = r === row;
                    r.classList.toggle("is-active", on);
                    r.setAttribute("aria-pressed", String(on));
                });
                if (moduleLabel && row.dataset.moduleLabel) {
                    moduleLabel.textContent = row.dataset.moduleLabel;
                }
            });
        });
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
        "p2.desc": "Piattaforma multilivello che centralizza vendite, gestione e controllo accessi per i servizi museali.",
        "p3.desc": "Piattaforma cloud all-in-one per la digitalizzazione dei processi aziendali, con app web e mobile native.",
        "p4.desc": "Moduli software per la digitalizzazione di registri operativi e richieste di intervento nella depurazione delle acque.",
        "p5.desc": "Sistema gestionale end-to-end per il commercio internazionale di ricambi aeronautici.",
        "p6.desc": "Sito corporate WordPress con navigazione single-page e modulo di contatto completamente personalizzato.",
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
