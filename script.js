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
            var qrLang = document.documentElement.getAttribute("lang");
            if (qrLang === "it") {
                btn.setAttribute("aria-label", zoomed ? "Riduci QR Museum Pass" : "Ingrandisci QR Museum Pass");
            } else if (qrLang === "es") {
                btn.setAttribute("aria-label", zoomed ? "Reducir QR Museum Pass" : "Ampliar QR Museum Pass");
            } else {
                btn.setAttribute("aria-label", zoomed ? "Shrink QR Museum Pass" : "Zoom Museum Pass QR");
            }
        });
    });

    // Easy Work approval demo: every .approval-toggle works inside its own
    // [data-approval-demo] scope (card + deep-dive panel), updating the label
    // lines and the [data-status-pill] pill in the active language.
    function approvalStrings(approved) {
        var lang = document.documentElement.getAttribute("lang");
        if (lang === "it") {
            return approved
                ? { text: "Approvato dal manager", sub: "09 giu · 10:12", pill: "In attesa" }
                : { text: "Manager non approvato", sub: "09 giu · 10:14 · Rifiutato", pill: "Rifiutato" };
        }
        if (lang === "es") {
            return approved
                ? { text: "Aprobado por el manager", sub: "09 jun · 10:12", pill: "Pendiente" }
                : { text: "El manager no aprobó", sub: "09 jun · 10:14 · Rechazado", pill: "Rechazado" };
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

    // Akerus hero showcase: toggle the signed state, hide/show the frozen-data
    // panel and keep the intervention pills in sync as a mini checklist.
    function akerusUiStrings() {
        var lang = document.documentElement.getAttribute("lang");
        if (lang === "it") {
            return {
                signed: "✓ Firmato · snapshot 10:42",
                unsigned: "Non firmato",
                ready: "Intervento pronto per la chiusura",
                progress: function (done, all) { return done + " di " + all + " passi completati"; }
            };
        }
        if (lang === "es") {
            return {
                signed: "✓ Firmado · snapshot 10:42",
                unsigned: "Sin firmar",
                ready: "Intervención lista para el cierre",
                progress: function (done, all) { return done + " de " + all + " pasos completados"; }
            };
        }
        return {
            signed: "✓ Signed · snapshot 10:42",
            unsigned: "Not signed",
            ready: "Intervention ready for closure",
            progress: function (done, all) { return done + " of " + all + " steps completed"; }
        };
    }

    document.querySelectorAll("[data-akerus-sign]").forEach((btn) => {
        btn.addEventListener("click", () => {
            const next = btn.getAttribute("aria-pressed") !== "true";
            const ui = akerusUiStrings();
            btn.setAttribute("aria-pressed", String(next));
            btn.classList.toggle("is-green", next);
            btn.classList.toggle("is-red", !next);
            btn.textContent = next ? ui.signed : ui.unsigned;
            const scope = btn.closest(".akerus-register");
            const panel = scope && scope.querySelector("[data-akerus-sign-panel]");
            if (panel) panel.hidden = !next;
        });
    });

    // Akerus method tabs: selectable shift slots and hoverable detail rows.
    document.querySelectorAll(".akerus-shift-grid").forEach((grid) => {
        const cells = Array.from(grid.querySelectorAll("[data-akerus-shift]"));
        cells.forEach((cell) => {
            cell.addEventListener("click", () => {
                cells.forEach((c) => {
                    const on = c === cell;
                    c.classList.toggle("is-selected", on);
                    c.setAttribute("aria-pressed", String(on));
                });
            });
        });
    });
    document.querySelectorAll(".akerus-method-row").forEach((row) => {
        if (!row.hasAttribute("tabindex")) row.setAttribute("tabindex", "0");
    });

    document.querySelectorAll("[data-akerus-flow-status]").forEach((status) => {
        const scope = status.closest(".akerus-side-card") || document;
        const steps = Array.from(scope.querySelectorAll("[data-akerus-step]"));
        const sync = () => {
            steps.forEach((btn) => {
                const on = btn.getAttribute("aria-pressed") === "true";
                if (!btn.dataset.label) btn.dataset.label = btn.textContent.replace(/^✓\s*/, "");
                btn.classList.toggle("is-blue", on);
                btn.textContent = (on ? "✓ " : "") + btn.dataset.label;
            });
            const done = steps.filter((b) => b.getAttribute("aria-pressed") === "true").length;
            const all = steps.length;
            const ui = akerusUiStrings();
            status.textContent = done === all ? ui.ready : ui.progress(done, all);
            status.classList.toggle("is-done", done === all);
        };
        steps.forEach((btn) => {
            btn.addEventListener("click", () => {
                const on = btn.getAttribute("aria-pressed") === "true";
                btn.setAttribute("aria-pressed", String(!on));
                sync();
            });
        });
        sync();
    });

    window.__refreshAkerus = function () {
        const ui = akerusUiStrings();
        document.querySelectorAll("[data-akerus-sign]").forEach((btn) => {
            btn.textContent = btn.getAttribute("aria-pressed") === "true" ? ui.signed : ui.unsigned;
        });
        document.querySelectorAll("[data-akerus-flow-status]").forEach((status) => {
            const scope = status.closest(".akerus-side-card") || document;
            const steps = Array.from(scope.querySelectorAll("[data-akerus-step]"));
            const done = steps.filter((b) => b.getAttribute("aria-pressed") === "true").length;
            const all = steps.length;
            status.textContent = done === all ? ui.ready : ui.progress(done, all);
            status.classList.toggle("is-done", done === all);
        });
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

    // Easy Work card demos: clock-in toggle, work-hours stepper and order status toggle.
    document.querySelectorAll("[data-easywork-clock]").forEach((btn) => {
        btn.addEventListener("click", () => {
            const on = btn.getAttribute("aria-pressed") !== "true";
            const scope = btn.closest("article") || document;
            btn.setAttribute("aria-pressed", String(on));
            btn.classList.toggle("is-green", on);
            btn.classList.toggle("is-soft", !on);
            const spans = btn.querySelectorAll("[data-i18n]");
            if (spans.length >= 2) {
                spans[0].hidden = on;
                spans[1].hidden = !on;
            }
            scope.querySelectorAll("[data-easywork-clock-rows], [data-easywork-clock-msg]").forEach((el) => {
                el.hidden = !on;
            });
        });
    });

    document.querySelectorAll("[data-easywork-hours]").forEach((box) => {
        const valueEl = box.querySelector(".easywork-hours-value");
        if (!valueEl) return;
        const step = parseFloat(box.dataset.step || "1");
        const min = parseFloat(box.dataset.min || "0");
        const max = parseFloat(box.dataset.max || "9999");
        const decimals = parseInt(box.dataset.decimals || "0", 10);
        const unit = box.dataset.unit || "";
        let current = parseFloat(box.dataset.value || "0");
        box.querySelectorAll(".sky-btn").forEach((btn) => {
            btn.addEventListener("click", (e) => {
                e.stopPropagation();
                const dir = parseInt(btn.dataset.dir || "1", 10);
                current = Math.min(max, Math.max(min, current + dir * step));
                box.dataset.value = String(current);
                valueEl.textContent = current.toFixed(decimals) + unit;
                valueEl.classList.remove("bump");
                void valueEl.offsetWidth;
                valueEl.classList.add("bump");
                window.setTimeout(() => valueEl.classList.remove("bump"), window.__CONFIG.bumpMs);
            });
        });
    });



    // SkyFly dashboard and cards: metric steppers, status toggles, selectable rows,
    // calendar days, workflow steps and connected tools.
    document.querySelectorAll("[data-skyfly-metric]").forEach((metric) => {
        const valueEl = metric.querySelector(".skyfly-metric-value");
        if (!valueEl) return;
        const step = parseFloat(metric.dataset.step || "1");
        const min = parseFloat(metric.dataset.min || "0");
        const max = parseFloat(metric.dataset.max || "9999");
        const decimals = parseInt(metric.dataset.decimals || "0", 10);
        const prefix = metric.dataset.prefix || "";
        const unit = metric.dataset.unit || "";
        let current = parseFloat(metric.dataset.value || "0");
        metric.querySelectorAll(".skyfly-step-btn").forEach((btn) => {
            btn.addEventListener("click", (e) => {
                e.stopPropagation();
                const dir = parseInt(btn.dataset.dir || "1", 10);
                current = Number(Math.min(max, Math.max(min, current + dir * step)).toFixed(decimals));
                metric.dataset.value = String(current);
                valueEl.textContent = prefix + current.toFixed(decimals) + unit;
                valueEl.classList.remove("bump");
                void valueEl.offsetWidth;
                valueEl.classList.add("bump");
                window.setTimeout(() => valueEl.classList.remove("bump"), window.__CONFIG.bumpMs);
            });
        });
    });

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

    document.querySelectorAll("[data-skyfly-pick]").forEach((row) => {
        const toggle = () => {
            const on = row.getAttribute("aria-pressed") !== "true";
            row.setAttribute("aria-pressed", String(on));
            row.classList.toggle("is-picked", on);
            const box = row.querySelector(".skyfly-check");
            if (box) box.textContent = on ? "☑" : "☐";
        };
        row.addEventListener("click", toggle);
        row.addEventListener("keydown", (e) => {
            if (e.key === " " || e.key === "Enter") {
                e.preventDefault();
                toggle();
            }
        });
    });

    document.querySelectorAll("[data-skyfly-tag]").forEach((btn) => {
        btn.addEventListener("click", () => {
            const on = btn.getAttribute("aria-pressed") !== "true";
            btn.setAttribute("aria-pressed", String(on));
            btn.classList.toggle("is-blue", on);
        });
    });

    document.querySelectorAll(".skyfly-cal-grid").forEach((grid) => {
        const days = Array.from(grid.querySelectorAll("[data-skyfly-day]"));
        days.forEach((day) => {
            day.addEventListener("click", () => {
                const was = day.classList.contains("is-selected");
                days.forEach((d) => {
                    d.classList.remove("is-selected");
                    d.setAttribute("aria-pressed", "false");
                });
                if (!was) {
                    day.classList.add("is-selected");
                    day.setAttribute("aria-pressed", "true");
                }
            });
        });
    });

    document.querySelectorAll("[data-skyfly-step]").forEach((step) => {
        step.addEventListener("click", () => {
            const group = step.closest("ol") || document;
            group.querySelectorAll("[data-skyfly-step]").forEach((s) => {
                const on = s === step;
                s.classList.toggle("is-active", on);
                s.setAttribute("aria-current", on ? "step" : "false");
            });
        });
    });

    document.querySelectorAll("[data-skyfly-tool]").forEach((row) => {
        row.addEventListener("click", () => {
            const on = row.getAttribute("aria-pressed") !== "true";
            row.setAttribute("aria-pressed", String(on));
            row.classList.toggle("is-active", on);
        });
    });

    // ESGATE method cards: trigger state cycling, selectable scoring rows and
    // a six-condition emission gate that updates the card status.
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

    window.__refreshEsgate = function () {
        const cycles = esgateCycleLabels();
        const classes = ["is-true", "is-false", "is-unknown"];
        document.querySelectorAll("[data-esgate-cycle]").forEach((row) => {
            const state = row.querySelector(".esgate-state");
            if (!state) return;
            const idx = classes.findIndex((cls) => state.classList.contains(cls));
            if (idx >= 0) state.textContent = cycles[idx];
        });
        const gates = esgateGateStatusLabels();
        document.querySelectorAll("[data-esgate-gate-status]").forEach((status) => {
            status.textContent = status.classList.contains("is-true") ? gates[0] : gates[1];
        });
    };

    // ESGATE dashboard counters: up/down steppers with thousands formatting.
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
        const playLabel = playBtn ? playBtn.querySelector("[data-i18n]") : null;
        const watchKey = playLabel ? playLabel.getAttribute("data-i18n") : "";
        const stopKey = watchKey.replace(/\.watch$/, ".stop");
        let timer = null;
        let current = 0;

        function setStep(index) {
            current = index;
            steps.forEach((step, i) => {
                step.classList.toggle("is-active", i === index);
                step.classList.toggle("is-done", i < index);
            });
        }

        // Swap the button label (Watch the flow / Stop the flow) and keep the
        // active key + English fallback in sync so later language switches match.
        function setPlayLabel(playing) {
            if (!playLabel) return;
            var lang = document.documentElement.getAttribute("lang");
            var key = playing ? stopKey : watchKey;
            var en = playing ? "Stop the flow" : "Watch the flow";
            var it = playing ? "Ferma il flusso" : "Guarda il flusso";
            var es = playing ? "Detener el flujo" : "Ver el flujo";
            playLabel.setAttribute("data-i18n", key);
            playLabel.dataset.i18nEn = en;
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
    }

    // Audit suggestion widget: accept or dismiss the MFA suggestion.
    const suggestion = document.querySelector("[data-athena-suggestion]");
    if (suggestion) {
        const result = suggestion.querySelector("[data-suggestion-result]");
        const actions = Array.from(suggestion.querySelectorAll("[data-suggestion-action]"));

        function suggestionText(action) {
            const lang = document.documentElement.getAttribute("lang");
            if (lang === "it") {
                return action === "enable"
                    ? "MFA attiva per tutti gli operatori."
                    : "Suggerimento rimandato.";
            }
            if (lang === "es") {
                return action === "enable"
                    ? "MFA activado para todos los operadores."
                    : "Sugerencia descartada.";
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
        "hero.lead": "Software Developer and IT System Designer.",
        "hero.sub": "Gestisco l'intero ciclo di vita (SDLC) di ecosistemi web complessi in ambienti professionali e realizzo piattaforme gestionali su misura che uniscono robustezza strutturale, scalabilità, capacità di integrarsi ed eccellente esperienza utente.",
        "hero.cta1": "Vedi i progetti",
        "hero.cta2": "Contattami",

        "projects.eyebrow": "Progetti",
        "p1.desc": "Un assistente intelligente che legge le richieste di assistenza, le assegna al team più adatto e mette in evidenza quelle più urgenti.",
        "p2.desc": "Una soluzione completa per gestire gli abbonamenti museali, dalla vendita e dal rinnovo fino all'ingresso in museo, con un'esperienza semplice e curata per ogni visitatore.",
        "p3.desc": "Tutto il lavoro quotidiano in un unico posto: presenze, commesse, ordini e documenti, con un'esperienza fluida su web e mobile.",
        "p4.desc": "Dai registri cartacei a un registro condiviso: letture, firme e interventi di manutenzione per gli impianti di depurazione, con ogni passaggio chiaro e semplice da seguire.",
        "p5.desc": "Un gestionale su misura per il commercio internazionale di ricambi aeronautici: preventivi, ordini e spedizioni in un unico percorso, fino alla consegna.",
        "p6.desc": "Un sito istituzionale chiaro e curato: identità, servizi e recapiti, con attenzione alla riservatezza e un'immagine coordinata anche nella carta intestata.",
        "p6.btn": "Contatti",
        "p7.desc": "Un percorso chiaro per valutare la sostenibilità dell'azienda: raccoglie i dati, li verifica con criteri condivisi e produce un report trasparente e verificabile.",
        "card.tagMuseum": "Abbonamenti",
        "card.museumPass": "Pass museale",
        "card.validAdult": "Valido · Adulto",
        "card.museumNetwork": "Musei della città",
        "card.validTime": "Oggi · 12:30",
        "card.turinTime": "Torino · 12:30",
        "card.accessGranted": "Accesso consentito",
        "card.leaveRequest": "Richiesta ferie",
        "card.leaveDates": "3 giorni · 12–14 giu",
        "card.hrReview": "Revisione HR in attesa",
        "card.awaitingApproval": "In attesa di approvazione",
        "card.tagWater": "Registri",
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

        "athena.nav.overview": "Presentazione",
        "athena.nav.journey": "Flusso operativo",
        "athena.nav.capabilities": "Architettura funzionale",
        "athena.nav.operations": "Scenari operativi",
        "athena.nav.stack": "Infrastruttura tecnologica",
        "athena.nav.project": "Approfondimenti",
        "athena.stack.eyebrow": "Infrastruttura tecnologica",
        "athena.stack.title": "Tecnologie consolidate, strato per strato.",
        "athena.stack.desc": "Dal database ai tablet nei musei: ogni livello di Athena è costruito su tecnologie consolidate e documentate.",
        "athena.stack.catBackend": "Backend &amp; dati",
        "athena.stack.catFrontend": "Frontend &amp; dispositivi",
        "athena.stack.catSecurity": "Sicurezza &amp; API",
        "athena.stack.roleLaravel": "Framework backend",
        "athena.stack.rolePhp": "Linguaggio server",
        "athena.stack.roleMysql": "Database relazionale",
        "athena.stack.roleApache": "Web server",
        "athena.stack.roleBlade": "Motore di template",
        "athena.stack.roleVue": "UI reattiva",
        "athena.stack.techTablet": "Tablet Android",
        "athena.stack.roleTablet": "Dispositivo nei musei",
        "athena.stack.techOffline": "Sincronizzazione offline",
        "athena.stack.roleOffline": "Ingressi offline, sincronizzati",
        "athena.stack.roleOauth": "Autenticazione",
        "athena.stack.roleRest": "API per partner e app",
        "athena.stack.roleOpenapi": "Documentazione API",
        "athena.stack.roleRbac": "Permessi di ruolo",
        "athena.stack.roleMultitenant": "Dati per organizzazione",
        "athena.stack.techAudit": "Log di audit",
        "athena.stack.roleAudit": "Log di audit applicativi",
        "athena.stack.techRate": "Rate limiting",
        "athena.stack.roleRate": "Limiti di traffico per utente",
        "athena.stack.techTokens": "Rotazione token",
        "athena.stack.roleTokens": "Token partner con scadenza",
        "athena.nav.contact": "Contattami",
        "athena.nav.back": "Torna al portfolio",

        "athena.hero.eyebrowRole": "Piattaforma multi-tenant per abbonamenti e accessi museali",
        "athena.hero.title": "Dalla vendita all'ingresso in museo,<br class=\"hidden lg:block\"> tutto in un'unica piattaforma.",
        "athena.hero.lead": "Vendite, abbonamenti e controllo accessi per organizzazioni museali.",
        "athena.hero.sub": "Athena è la piattaforma multi-tenant che collega punti vendita, musei, e-commerce, app mobile e partner B2B. Prodotti, tariffe, rinnovi, voucher, ingressi e report restano allineati in tempo reale, con un forte isolamento dei dati per ogni organizzazione.",
        "athena.hero.cta1": "Scopri come funziona",
        "athena.hero.cta2": "Parliamo del progetto",
        "athena.hero.panelTitle": "Dashboard",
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
        "athena.hero.trust": "Utilizzata da <a href=\"https://abbonamentomusei.it/\" target=\"_blank\" rel=\"noopener noreferrer\" class=\"font-medium text-primary underline underline-offset-2 transition-opacity hover:opacity-70\">Associazione Abbonamento Musei</a> e <a href=\"https://turismotorino.org/it\" target=\"_blank\" rel=\"noopener noreferrer\" class=\"font-medium text-primary underline underline-offset-2 transition-opacity hover:opacity-70\">Torino Turismo e Provincia</a>.",
        "athena.pass.title": "Abbonamento Musei",

        "athena.intro.eyebrow": "Flusso operativo",
        "athena.intro.title": "Dal catalogo all'ingresso in museo.",
        "athena.intro.desc": "Athena accompagna ogni abbonamento lungo tutto il suo ciclo di vita: configurazione di prodotti e tariffe, vendita o rinnovo, emissione della card, registrazione degli ingressi e reportistica.",
        "athena.intro.watch": "Guarda il flusso",
        "athena.intro.stop": "Ferma il flusso",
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

        "athena.cap.eyebrow": "Architettura funzionale",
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
        "athena.f3.desc": "Voucher di rinnovo, codice amico, codici promozionali, gift e attività prenotabili: Athena valida i codici, applica i vincoli di utilizzo e traccia vendite, riscatti e storni.",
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
        "athena.f6.desc": "API REST documentate in OpenAPI, autenticazione OAuth2 e token dedicati per ogni partner. Athena dialoga con e-commerce, app mobile, piattaforme OTA, CRM e servizi esterni.",
        "athena.f6.panel": "Integrazioni",
        "athena.f6.connected": "Collegato",
        "athena.f6.web": "E-commerce",
        "athena.f6.webMsg": "Nuovo ordine ricevuto.",
        "athena.f6.app": "Athena",
        "athena.f6.appMsg": "Vendita registrata, card emessa.",
        "athena.f6.mobile": "App mobile",
        "athena.f6.mobileMsg": "Abbonamento aggiornato.",



        "athena.ops.eyebrow": "Scenari operativi",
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
        "athena.ops.p3after": "API REST, OAuth2, token dedicati e monitoraggio centralizzato.",
        "athena.ops.integrationPanel": "Sistemi collegati",
        "athena.ops.nodeWeb": "E-commerce",
        "athena.ops.nodePos": "App mobile",
        "athena.ops.nodePartners": "Partner, OTA e CRM",
        "athena.ops.integrationNote": "Ogni integrazione ha token, scope e limiti di traffico dedicati.",



        "athena.cta.eyebrow": "Approfondimenti",
        "athena.cta.title": "Vuoi approfondire Athena?",
        "athena.cta.desc": "Athena nasce in Netcaring come piattaforma multi-tenant per il settore museale. Possiamo parlare di architettura, integrazioni e scelte tecniche: contattami o sfoglia il resto del portfolio.",
        "athena.cta.btn1": "Contattami",
        "athena.cta.btn2": "Torna al portfolio",



        "skyfly.nav.overview": "Presentazione",
        "skyfly.nav.journey": "Flusso operativo",
        "skyfly.nav.capabilities": "Architettura funzionale",
        "skyfly.nav.operations": "Scenari operativi",
        "skyfly.nav.stack": "Infrastruttura tecnologica",
        "skyfly.nav.project": "Approfondimenti",
        "skyfly.nav.contact": "Contattami",
        "skyfly.nav.back": "Torna al portfolio",
        "skyfly.stack.eyebrow": "Infrastruttura tecnologica",
        "skyfly.stack.title": "Tecnologie consolidate, strato per strato.",
        "skyfly.stack.desc": "Dal database ai documenti di trasporto: ogni livello di SkyFly è costruito su tecnologie consolidate e documentate.",
        "skyfly.stack.catBackend": "Backend &amp; dati",
        "skyfly.stack.rolePhp": "Linguaggio server",
        "skyfly.stack.roleEloquent": "Modelli e accesso ai dati",
        "skyfly.stack.roleMysql": "Database relazionale",
        "skyfly.stack.roleApache": "Web server",
        "skyfly.stack.catFrontend": "Frontend &amp; interfaccia",
        "skyfly.stack.roleBootstrap": "Componenti interfaccia",
        "skyfly.stack.roleAdminlte": "Tema back office",
        "skyfly.stack.roleJquery": "DOM &amp; Ajax",
        "skyfly.stack.roleDatatables": "Tabelle interattive",
        "skyfly.stack.catDocuments": "Documenti &amp; pianificazione",
        "skyfly.stack.roleFullcalendar": "Turni e pianificazione",
        "skyfly.stack.roleChartjs": "Dashboard e grafici",
        "skyfly.stack.roleMpdf": "Report e documenti PDF",
        "skyfly.stack.roleCkeditor": "Editor di testo",
        "skyfly.stack.catDelivery": "Rilascio &amp; sicurezza",
        "skyfly.stack.roleDocker": "Container e runtime",
        "skyfly.stack.roleOpenapi": "API REST documentate",
        "skyfly.stack.roleOauth": "Accesso con provider",
        "skyfly.stack.roleCsfixer": "Stile del codice",

        "skyfly.hero.eyebrowRole": "Gestionale verticale per ricambi aeronautici",
        "skyfly.hero.title": "Il tuo trading di ricambi aeronautici,<br class=\"hidden lg:block\"> in un unico gestionale.",
        "skyfly.hero.lead": "Vendite, acquisti, magazzino, documenti e scadenze in un'unica piattaforma verticale.",
        "skyfly.hero.sub": "SkyFly è il gestionale verticale per il commercio internazionale di ricambi aeronautici. Personalizzato per SkyFly, riunisce anagrafiche, articoli, DDT, preventivi, ordini, fatture e documenti in un unico flusso di lavoro.",
        "skyfly.hero.cta1": "Scopri come funziona",
        "skyfly.hero.cta2": "Parliamo del progetto",
        "skyfly.hero.panelTitle": "Dashboard",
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
        "skyfly.hero.trust": "Utilizzato da <a href=\"https://www.sky-fly.it/\" target=\"_blank\" rel=\"noopener noreferrer\" class=\"font-medium text-primary underline underline-offset-2 transition-opacity hover:opacity-70\">SkyFly</a>.",

        "skyfly.intro.eyebrow": "Flusso operativo",
        "skyfly.intro.title": "Dal preventivo alla fattura.",
        "skyfly.intro.desc": "SkyFly segue ogni lavoro dall'inizio alla fine: anagrafiche clienti e fornitori, articoli, DDT, ordini e fatture, tutti collegati tra loro.",
        "skyfly.intro.watch": "Guarda il flusso",
        "skyfly.intro.stop": "Ferma il flusso",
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

        "skyfly.cap.eyebrow": "Architettura funzionale",
        "skyfly.cap.title": "Tutto il ciclo del trading, in un unico sistema.",
        "skyfly.cap.desc": "Moduli verticali che condividono le stesse anagrafiche, gli stessi articoli e gli stessi documenti: nessun dato duplicato, nessun reinserimento, ogni passaggio collegato al successivo.",
        "skyfly.f1.tag": "Vendite e preventivi",
        "skyfly.f1.title": "Preventivi, ordini cliente e fatture di vendita",
        "skyfly.f1.desc": "Preventivi, ordini cliente e fatture di vendita vivono in un flusso unico: componi il preventivo con righe, sconti e IVA, seguine lo stato e trasformalo in ordine, DDT e infine fattura. Filtri, azioni di gruppo, esportazione e stampa restano sempre a portata di mano.",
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
        "skyfly.f2.desc": "Ogni ordine fornitore parte dal fornitore e cresce attorno a lui: condizioni di spedizione, Incoterms, valuta, condizioni generali di fornitura e note interne. Righe, sconti, IVA e quantità evase restano allineate a fatture di acquisto e DDT man mano che la merce si muove.",
        "skyfly.f2.panel": "Ordine fornitore · Bozza",
        "skyfly.f2.statusConfirmed": "Confermato",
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
        "skyfly.f3.desc": "DDT in uscita e in entrata raccontano l'intero viaggio della merce: aspetto dei beni, causale di trasporto, tipo di spedizione, porto, Incoterms, vettore, data, peso, volume e valuta. Righe, totali e allegati non si separano mai dal documento.",
        "skyfly.f3.panel": "DDT in uscita · Bozza",
        "skyfly.f3.statusShipped": "Spedito",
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
        "skyfly.f4.desc": "Ogni Part Number ha la propria identità: categoria, marca, modello, condizione, serial number, ubicazione, garanzia, peso, volume e unità di misura. Prezzi di acquisto e vendita, listino fornitore, sconti e ultimi 20 prezzi ne costruiscono lo storico completo.",
        "skyfly.f4.panel": "Articolo · PN-DEMO-001",
        "skyfly.f4.active": "Attivo",
        "skyfly.f4.brandModel": "Marca Demo · Modello Demo",
        "skyfly.f4.category": "Aviation",
        "skyfly.f4.condition": "Overhauled",
        "skyfly.f4.conditionNew": "Nuovo",
        "skyfly.f4.serial": "Serial number",
        "skyfly.f4.grossWeight": "Peso lordo",
        "skyfly.f4.volume": "Volume",
        "skyfly.f4.purchase": "Acquisto",
        "skyfly.f4.listPrice": "Prezzo di listino",
        "skyfly.f4.sale": "Vendita",
        "skyfly.f4.lastPrices": "Ultimi 20 prezzi di acquisto e vendita",
        "skyfly.f5.tag": "Anagrafiche e documenti",
        "skyfly.f5.title": "Un'unica scheda per clienti, fornitori e documenti",
        "skyfly.f5.desc": "La stessa anagrafica può essere cliente, fornitore, entrambi o tecnico, con dati fiscali, sede legale, condizioni di pagamento, banca, IVA, conti e informazioni aggiuntive. E ogni file trova posto nell'archivio documentale, con categorie, descrizioni rich text e allegati PDF.",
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
        "skyfly.f6.desc": "La dashboard raccoglie i documenti aperti e dispone DDT, preventivi, ordini e fatture su un calendario condiviso. I promemoria tengono d'occhio le scadenze, gli import portano i dati per modulo e le tabelle di configurazione mantengono Incoterms, condizioni, spedizioni e valute a un clic.",
        "skyfly.f6.panel": "Dicembre 2026",
        "skyfly.f6.reminder": "Note · Chiama fornitore",
        "skyfly.f6.import": "Import · Articoli",
        "skyfly.f6.tables": "Tabelle · Incoterms · Conditions · Valute",
        "skyfly.f6.holiday": "Natale",

        "skyfly.ops.eyebrow": "Scenari operativi",
        "skyfly.ops.title": "Come cambia il lavoro, area per area.",
        "skyfly.ops.desc": "Dalle vendite agli acquisti, al magazzino e ai documenti: ogni ufficio lavora sugli stessi dati, con i propri permessi.",
        "skyfly.ops.tab1": "Vendite",
        "skyfly.ops.tab2": "Acquisti e magazzino",
        "skyfly.ops.tab3": "Controllo e strumenti",
        "skyfly.ops.before": "Prima",
        "skyfly.ops.after": "Dopo",
        "skyfly.ops.p1title": "Dal preventivo alla fattura, senza reinserire dati.",
        "skyfly.ops.p1desc": "Un preventivo diventa ordine, l'ordine diventa DDT e infine fattura, senza mai ricopiare gli stessi dati. Quantità, totali e stati si aggiornano lungo il percorso, così ogni ufficio guarda la stessa fotografia.",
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
        "skyfly.ops.p2desc": "Ordini fornitore, movimenti di merce e schede articolo lavorano come un'unica catena: dati fornitore, condizioni di spedizione, Incoterms e valuta seguono l'ordine, i DDT tracciano il trasporto e si collegano alle fatture, mentre ogni articolo conserva pesi, volumi e prezzi.",
        "skyfly.ops.p2before": "Movimenti di merce su carta e prezzi aggiornati a mano.",
        "skyfly.ops.p2after": "Ordini fornitore, DDT e fatture collegati agli stessi articoli.",
        "skyfly.ops.gatePanel": "Flusso documenti",
        "skyfly.ops.pass1": "Ordine → DDT → fattura di acquisto",
        "skyfly.ops.pass2": "Quantità evasa tracciata su ogni riga",
        "skyfly.ops.gateNote": "Pesi, volumi e Incoterms viaggiano con ogni documento.",
        "skyfly.ops.p3title": "Tutta l'attività in un'unica dashboard.",
        "skyfly.ops.p3desc": "Un'unica dashboard mostra DDT, preventivi, ordini e fatture aperti e li colloca su un calendario. Note e promemoria mettono in evidenza le scadenze, mentre l'archivio documentale e gli strumenti di import completano il back office attorno agli stessi dati.",
        "skyfly.ops.p3before": "Scadenze e documenti sparsi tra email e cartelle.",
        "skyfly.ops.p3after": "Dashboard, calendario, promemoria e archivio in un unico posto.",
        "skyfly.ops.integrationPanel": "Strumenti collegati",
        "skyfly.ops.nodeWeb": "Dashboard e calendario",
        "skyfly.ops.nodePos": "Gestione documentale",
        "skyfly.ops.nodePartners": "Import e tabelle",
        "skyfly.ops.integrationNote": "Ogni strumento lavora sugli stessi documenti e anagrafiche.",




        "skyfly.cta.eyebrow": "Approfondimenti",
        "skyfly.cta.title": "Vuoi approfondire SkyFly?",
        "skyfly.cta.desc": "SkyFly nasce in Netcaring per il commercio internazionale di ricambi aeronautici. Racconto volentieri architettura, moduli personalizzati e scelte tecniche.",
        "skyfly.cta.btn1": "Contattami",
        "skyfly.cta.btn2": "Torna al portfolio",


        "easywork.nav.overview": "Presentazione",
        "easywork.nav.journey": "Flusso operativo",
        "easywork.nav.capabilities": "Architettura funzionale",
        "easywork.nav.operations": "Scenari operativi",
        "easywork.nav.flow": "Processo di rilascio",
        "easywork.nav.stack": "Infrastruttura tecnologica",
        "easywork.nav.project": "Approfondimenti",
        "easywork.nav.contact": "Contattami",
        "easywork.nav.back": "Torna al portfolio",

        "easywork.hero.eyebrowRole": "Piattaforma gestionale",
        "easywork.hero.title": "Dalle timbrature al rilascio,<br class=\"hidden lg:block\"> tutto in un unico sistema.",
        "easywork.hero.lead": "Commesse, ticket, sessioni di lavoro, acquisti, asset, bandi e documenti — collegati in un'unica piattaforma.",
        "easywork.hero.sub": "Easy Work è la piattaforma gestionale che digitalizza i processi aziendali: ore e ferie, commesse e WBS, ticket di sviluppo, ordini fornitore e cliente, asset, bandi e archivio documentale — con un flusso controllato dalla richiesta al rilascio.",
        "easywork.hero.cta1": "Scopri come funziona",
        "easywork.hero.cta2": "Parliamo del progetto",
        "easywork.hero.panelTitle": "Dashboard",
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
        "easywork.hero.projectTitle": "Commessa · Demo",
        "easywork.hero.projectStatus": "In lavorazione",
        "easywork.hero.projectProgress": "Avanzamento",
        "easywork.hero.projectHours": "Ore erogate",
        "easywork.hero.projectBudget": "Budget",
        "easywork.hero.trust": "Utilizzata da <a href=\"https://www.netcaring.it/\" target=\"_blank\" rel=\"noopener noreferrer\" class=\"font-medium text-primary underline underline-offset-2 transition-opacity hover:opacity-70\">Netcaring</a>.",

        "easywork.intro.eyebrow": "Flusso operativo",
        "easywork.intro.title": "Dalle timbrature al rilascio.",
        "easywork.intro.desc": "Easy Work collega persone, commesse, ticket e rilasci: ogni ora registrata alimenta una commessa, ogni ticket collega branch e pull request, ogni release segue lo stesso percorso controllato.",
        "easywork.intro.watch": "Guarda il flusso",
        "easywork.intro.stop": "Ferma il flusso",
        "easywork.flow.panel": "Easy Work · flusso end-to-end",
        "easywork.flow.live": "Dati collegati",
        "easywork.flow.s1title": "Persone",
        "easywork.flow.s1sub": "Timbrature, ferie e turni",
        "easywork.flow.s2title": "Commesse",
        "easywork.flow.s2sub": "WBS, budget, ore e avanzamento",
        "easywork.flow.s3title": "Attività",
        "easywork.flow.s3sub": "Richieste, sessioni, PR e release",
        "easywork.flow.s4title": "Rilascio",
        "easywork.flow.s4sub": "Rilascio versionato, deploy controllato",
        "easywork.flow.note": "I dati scorrono senza reinserimenti: le timbrature alimentano le commesse, i ticket collegano branch e pull request, le release tracciano ciò che va online.",

        "easywork.cap.eyebrow": "Architettura funzionale",
        "easywork.cap.title": "Tutto il flusso aziendale, in un unico sistema.",
        "easywork.cap.desc": "Moduli verticali che condividono le stesse persone, commesse e documenti: le timbrature alimentano le commesse, i ticket collegano codice e release, ordini e asset restano collegati.",
        "easywork.f1.tag": "Presenze e turni",
        "easywork.f1.title": "Timbrature, richieste ferie e turni",
        "easywork.f1.desc": "Presenze, attività esterne e riepilogo giornaliero convivono in un'unica vista, insieme a ferie, permessi, turni e festività. Ogni ora fa capo al dipendente giusto e ogni richiesta segue un percorso di approvazione chiaro, mentre l'anagrafica raccoglie turni, malattie e dati di ciascuno.",
        "easywork.f1.panel": "Timbrature",
        "easywork.f1.today": "Oggi",
        "easywork.f1.causeLabel": "Causale",
        "easywork.f1.startLabel": "Inizio turno",
        "easywork.f1.endLabel": "Fine turno",
        "easywork.f1.colDescription": "Descrizione",
        "easywork.f1.colTime": "Ora Timbratura",
        "easywork.f1.done": "Turno di oggi già registrato (entrata e uscita).",
        "easywork.f1.clock": "Timbra",
        "easywork.f1.clocked": "Timbrato",
        "easywork.f2.tag": "Commesse e WBS",
        "easywork.f2.title": "Commesse, WBS e avanzamento economico",
        "easywork.f2.desc": "Ogni commessa riunisce in un'unica vista responsabile, tempi, ore, budget e avanzamento. Il lavoro è organizzato in fasi semplici che mantengono aggiornati date, costi e stato, mentre documenti, rilasci e allegati restano sempre a portata di mano.",
        "easywork.f2.panel": "Commessa demo",
        "easywork.f2.status": "In lavorazione",
        "easywork.f2.progress": "Avanzamento",
        "easywork.f2.estimated": "Ore stimate",
        "easywork.f2.delivered": "Ore erogate",
        "easywork.f2.budget": "Budget",
        "easywork.f2.wbs1": "MAN · Manutenzione demo",
        "easywork.f2.wbsDone": "Concluso",
        "easywork.f2.repo": "Repository",
        "easywork.f2.release": "Release v3.4.3",
        "easywork.f3.tag": "Attività e sviluppo",
        "easywork.f3.title": "Ticket collegati a codice e release",
        "easywork.f3.desc": "Ogni attività nasce da una richiesta chiara e resta collegata a cliente, commessa e responsabile lungo tutto il percorso. Dal pannello Sviluppo si passa senza soluzione di continuità a repository, rilasci e pull request, mentre le sessioni di lavoro registrano ore, chilometri e tecnico.",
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
        "easywork.f3.sessions": "2 sessioni",
        "easywork.f4.tag": "Acquisti e vendite",
        "easywork.f4.title": "Ordini fornitore e cliente sotto controllo",
        "easywork.f4.desc": "Ordini fornitore e ordini cliente seguono lo stesso filo: dalla richiesta di acquisto all'invio, fino a righe, IVA, totali e quantità evase. L'ordine fornitore conserva condizioni e allegati dell'offerta, mentre quello cliente aggiunge costi, margine e ricarico per mostrare subito la redditività.",
        "easywork.f4.panel": "Ordine fornitore #9",
        "easywork.f4.orderStatus": "Bozza",
        "easywork.f4.orderStatusDone": "Completato",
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
        "easywork.f5.desc": "Attrezzature, bandi e documenti hanno ciascuno il proprio spazio ma restano collegati tra loro. Gli asset seguono matricola, sede, cliente e tecnico assegnato; i bandi raccolgono stazione appaltante, date, importi e contatti; l'archivio organizza i file per categoria, con descrizioni e scadenze sempre a portata di mano.",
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
        "easywork.f6.desc": "La dashboard offre una lettura immediata di ciò che è aperto, mentre ticket, branch, pull request e release tengono ogni attività aggiornata passo dopo passo. Ogni cliente può inoltre attivare moduli e impostazioni in autonomia, senza dover ricostruire la piattaforma.",
        "easywork.f6.panel": "Contatori attività",
        "easywork.f6.open": "Aperte",
        "easywork.f6.inProgress": "Prese in carico",
        "easywork.f6.done": "Completate",
        "easywork.f6.test": "Test",
        "easywork.f6.easywork": "EasyWork → ticket",
        "easywork.f6.gitea": "Ticket → branch e PR",
        "easywork.f6.jenkins": "Controlli → build e deploy",
        "easywork.f6.manifest": "Configurazione istanza · moduli, impostazioni, permessi",

        "easywork.ops.eyebrow": "Scenari operativi",
        "easywork.ops.title": "Come cambia il lavoro, area per area.",
        "easywork.ops.desc": "Dalle persone alle commesse, dai ticket agli ordini fino alle release: ogni area condivide gli stessi dati e alimenta il passo successivo.",
        "easywork.ops.tab1": "Persone e presenze",
        "easywork.ops.tab2": "Commesse e attività",
        "easywork.ops.tab3": "Acquisti e asset",
        "easywork.ops.before": "Prima",
        "easywork.ops.after": "Dopo",
        "easywork.ops.p1title": "Ore e ferie, senza fogli di calcolo.",
        "easywork.ops.p1desc": "Timbrature, attività esterne e riepilogo giornaliero sono raccolti in un'unica vista, insieme a ferie, permessi, turni e festività. Ogni ora resta collegata al tecnico di riferimento e può alimentare direttamente le sessioni di commessa.",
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
        "easywork.ops.p2desc": "Ogni attività riunisce cliente, commessa, responsabile e richiesta in un unico punto, con stato e descrizione sempre aggiornati. Il pannello Sviluppo collega repository, rilasci e pull request, mentre le sessioni di lavoro registrano ore e chilometri.",
        "easywork.ops.p2before": "Ticket, branch e release tracciati separatamente.",
        "easywork.ops.p2after": "Un'unica attività collega codice, ore e release.",
        "easywork.ops.gatePanel": "Flusso attività",
        "easywork.ops.pass1": "Ticket → branch → PR → release",
        "easywork.ops.pass2": "Ore e sessioni tracciate sul ticket",
        "easywork.ops.gateNote": "Branch e release mantengono il ticket allineato al lavoro svolto.",
        "easywork.ops.p3title": "Ordini, asset e bandi nello stesso sistema.",
        "easywork.ops.p3desc": "Ordini fornitore e cliente si collegano direttamente a commesse e WBS, così costi e quantità restano sotto controllo. Nello stesso ambiente convivono asset con sedi e documenti, bandi con date, contatti e importi, e un archivio organizzato per categoria con le relative scadenze.",
        "easywork.ops.p3before": "Ordini, attrezzature e documenti di gara in cartelle separate.",
        "easywork.ops.p3after": "Un'unica fonte per fornitori, asset e gare.",
        "easywork.ops.integrationPanel": "Aree collegate",
        "easywork.ops.nodeWeb": "Acquisti",
        "easywork.ops.nodePos": "Asset e documenti",
        "easywork.ops.nodePartners": "Bandi e commesse",
        "easywork.ops.integrationNote": "Ogni area aggiorna le stesse commesse, contatti e documenti.",

        "easywork.devops.eyebrow": "Processo di rilascio",
        "easywork.devops.title": "Dal ticket al rilascio, in modo ripetibile.",
        "easywork.devops.desc": "Ogni modifica segue lo stesso percorso: ticket, branch, revisione, controlli, versione e rilascio controllato. Ogni passo è tracciabile e reversibile.",
        "easywork.devops.p1title": "Sviluppo e rilascio",
        "easywork.devops.p1": "Ogni modifica nasce da un ticket su Easy Work, diventa un branch e una pull request e viene integrata dopo la revisione. Una release raggruppa le modifiche sotto un'unica versione e aggiorna il changelog.",
        "easywork.devops.p2title": "Deploy e rollback",
        "easywork.devops.p2": "Il deploy promuove una versione sull'ambiente in modo ripetibile. Il rollback riporta alla versione precedente, con log e stato sempre disponibili.",
        "easywork.devops.p3title": "Configurazione e dati",
        "easywork.devops.p3": "La configurazione resta separata dall'applicazione e i dati persistenti vengono preservati. Le modifiche al database sono versionate passo per passo, così gli aggiornamenti sono prevedibili e verificabili.",




        "easywork.stack.eyebrow": "Infrastruttura tecnologica",
        "easywork.stack.title": "Tecnologie consolidate, strato per strato.",
        "easywork.stack.desc": "Dal database al back office: ogni livello di Easy Work è costruito su tecnologie consolidate e documentate.",
        "easywork.stack.catBackend": "Backend &amp; dati",
        "easywork.stack.roleEloquent": "Modelli e accesso ai dati",
        "easywork.stack.rolePhp": "Linguaggio server",
        "easywork.stack.roleMysql": "Database relazionale",
        "easywork.stack.roleApache": "Web server",
        "easywork.stack.catFrontend": "Frontend &amp; interfacce",
        "easywork.stack.roleBootstrap": "Componenti interfaccia",
        "easywork.stack.roleJquery": "DOM &amp; Ajax",
        "easywork.stack.roleDatatables": "Tabelle interattive",
        "easywork.stack.roleCalendar": "Turni e pianificazione",
        "easywork.stack.catDelivery": "Rilascio &amp; container",
        "easywork.stack.roleDocker": "Container e runtime",
        "easywork.stack.roleJenkins": "Pipeline build e deploy",
        "easywork.stack.roleGitea": "Repository e pull request",
        "easywork.stack.roleGitops": "Deploy controllato",
        "easywork.stack.catSecurity": "Sicurezza &amp; qualità",
        "easywork.stack.roleOauth": "Accesso con provider",
        "easywork.stack.roleOpenapi": "API REST documentate",
        "easywork.stack.roleCsfixer": "Stile del codice",
        "easywork.stack.roleCodeql": "Analisi statica JS",
        "easywork.cta.eyebrow": "Approfondimenti",
        "easywork.cta.title": "Vuoi approfondire Easy Work?",
        "easywork.cta.desc": "Easy Work è la piattaforma gestionale: commesse, ticket, timbrature, acquisti, asset, bandi e un flusso di rilascio controllato in un unico sistema. Possiamo parlare di architettura, moduli personalizzati e scelte tecniche.",
        "easywork.cta.btn1": "Contattami",
        "easywork.cta.btn2": "Torna al portfolio",


        "kairos.nav.overview": "Presentazione",
        "kairos.nav.journey": "Flusso operativo",
        "kairos.nav.tour": "Scenari operativi",
        "kairos.nav.delivery": "Progetto esecutivo",
        "kairos.nav.stack": "Infrastruttura tecnologica",
        "kairos.nav.project": "Approfondimenti",
        "kairos.nav.contact": "Contattami",
        "kairos.nav.back": "Torna al portfolio",

        "kairos.hero.eyebrowRole": "Sito corporate, privacy e identità documentale",
        "kairos.hero.title": "Un sito corporate con<br class=\"hidden lg:block\"> la precisione di un sistema.",
        "kairos.hero.lead": "Un sito che accompagna il visitatore con una voce sola, dal primo sguardo fino al contatto.",
        "kairos.hero.sub": "Kairos Tech Lab progetta sistemi IT e soluzioni di intelligenza artificiale per il mondo finance, la pubblica amministrazione e i grandi player del settore tecnologico. Ho realizzato la sua presenza digitale: un sito WordPress personalizzato con navigazione single-page e form di contatto e una privacy policy dedicata.",
        "kairos.hero.cta1": "Scopri come funziona",
        "kairos.hero.cta2": "Parliamo del progetto",
        "kairos.hero.panelTitle": "Sito web",
        "kairos.hero.panelLive": "Online",
        "kairos.hero.statSections": "Sezioni",
        "kairos.hero.statLegal": "Pagine legali",
        "kairos.hero.statPdf": "Pagine PDF",
        "kairos.hero.structureTitle": "Struttura della pagina",
        "kairos.hero.structureNote": "Una pagina, cinque ancore",
        "kairos.hero.row1": "Hero · promessa, settori e call to action",
        "kairos.hero.row1tag": "Apertura",
        "kairos.hero.row2": "Chi siamo · storia, approccio e team",
        "kairos.hero.row2tag": "Fiducia",
        "kairos.hero.row3": "Servizi · quattro aree e competenze finance",
        "kairos.hero.row3tag": "Offerta",
        "kairos.hero.row4": "Mission · posizionamento e orizzonti",
        "kairos.hero.row4tag": "Visione",
        "kairos.hero.row5": "Contatti · form, privacy e consenso",
        "kairos.hero.row5tag": "Contatto",
        "kairos.hero.privacyTitle": "Privacy e consenso",
        "kairos.hero.privacy1": "Raccolta dati",
        "kairos.hero.privacy2": "Protezione",
        "kairos.hero.privacy3": "Trasparenza",
        "kairos.hero.privacy4": "Documentazione",
        "kairos.hero.privacyCookie": "Consenso cookie",
        "kairos.hero.docTitle": "Carta intestata",
        "kairos.hero.trust": "Utilizzato da <a href=\"https://kairostechlab.it/\" target=\"_blank\" rel=\"noopener noreferrer\" class=\"font-medium text-primary underline underline-offset-2 transition-opacity hover:opacity-70\">Kairos Tech Lab</a>.",

        "kairos.intro.eyebrow": "Flusso operativo",
        "kairos.intro.title": "Dal primo scroll alla richiesta di contatto.",
        "kairos.intro.desc": "Ogni sezione del sito ha un compito preciso: attirare l'attenzione, costruire fiducia, dimostrare competenza e rendere semplice il contatto.",
        "kairos.intro.watch": "Guarda il flusso",
        "kairos.intro.stop": "Ferma il flusso",
        "kairos.flow.panel": "Kairos Tech Lab · percorso del visitatore",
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

        "kairos.tour.eyebrow": "Scenari operativi",
        "kairos.tour.badge": "Schermate adattate",
        "kairos.tour.title": "Il sito, schermata per schermata.",
        "kairos.tour.desc": "Una selezione delle pagine di Kairos Tech Lab, ricostruita in HTML e CSS dal vivo con lo stesso linguaggio visivo: bianco, blu notte e dettagli azzurri. Nessuno screenshot originale: tutto è disegnato nel browser.",
        "kairos.tour.s1title": "Home",
        "kairos.tour.s1desc": "Promessa iniziale, settori di riferimento, due call to action e il primo blocco Chi siamo su sfondo blu notte.",
        "kairos.tour.s2title": "Chi siamo",
        "kairos.tour.s2desc": "La storia dietro il nome, l'approccio al problema del cliente e tre tessere visive: team, metodo e codice.",
        "kairos.tour.s3title": "Progetti e servizi",
        "kairos.tour.s3desc": "Le quattro aree di offerta in una griglia chiara 2×2: AI per il finance, sistemi IT, consulenza specialistica e pubblica amministrazione.",
        "kairos.tour.s5title": "La Mission",
        "kairos.tour.s5desc": "Il blocco mission su blu notte con le colonne Finance, Pubblica Amministrazione e Leader IT, più la scheda I Nostri Servizi.",
        "kairos.tour.s6title": "Contatti",
        "kairos.tour.s6desc": "Dati aziendali e form di contatto blu notte con nome, email, oggetto, messaggio e pulsante di invio.",
        "kairos.tour.s7title": "Privacy Policy",
        "kairos.tour.s7desc": "La pagina privacy dedicata: banda blu notte, quattro sezioni numerate e pulsante per scaricare il PDF ISO 27001.",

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
        "kairos.doc.c1tag": "Identità",
        "kairos.doc.c2tag": "Impaginazione",
        "kairos.doc.c3tag": "Dati societari",
        "kairos.doc.c1m1": "Wordmark + tagline",
        "kairos.doc.c1m2": "Marchio e margini",
        "kairos.doc.c2m1": "Titoli di sezione",
        "kairos.doc.c2m2": "Paragrafi",
        "kairos.doc.c2m3": "Elenchi",
        "kairos.doc.c3m1": "Ragione sociale",
        "kairos.doc.c3m2": "P.IVA",
        "kairos.doc.c3m3": "Sedi",
        "kairos.doc.c3m3v": "Roma · Napoli",
        "kairos.doc.c3m3d": "Sede legale a Roma, sede operativa a Napoli",
        "kairos.doc.c1title": "Intestazione",
        "kairos.doc.c1desc": "Wordmark Kairos Tech Lab con tagline “Coding a new way” a sinistra, marchio grafico a destra, margini ampi e allineamento pulito.",
        "kairos.doc.c2title": "Corpo documento",
        "kairos.doc.c2desc": "Testo su una colonna con titoli di sezione in maiuscolo, gerarchia chiara tra paragrafi ed elenchi e spaziatura uniforme su tutte e sei le pagine.",
        "kairos.doc.c3title": "Footer legale",
        "kairos.doc.c3desc": "Riga sottile a tutta larghezza con dati societari e sedi su due righe: Kairos Tech Lab Srl, P.IVA, sito, Roma e Napoli.",
        "kairos.doc.pdf": "Apri il PDF completo",
        "kairos.doc.note": "Documento pubblico · 6 pagine",
        "kairos.doc.tab1": "Pagina 1",
        "kairos.doc.tab2": "Pagina 6",

        "kairos.stack.eyebrow": "Infrastruttura tecnologica",
        "kairos.stack.title": "Tecnologie consolidate, strato per strato.",
        "kairos.stack.desc": "Dal CMS ai plugin di privacy e form: ogni livello del sito Kairos Tech Lab è costruito su strumenti consolidati e documentati.",
        "kairos.stack.catPlatform": "Piattaforma",
        "kairos.stack.roleWordpress": "Gestione contenuti",
        "kairos.stack.catTheme": "Interfaccia",
        "kairos.stack.roleTheme": "Layout e stile su misura",
        "kairos.stack.roleGutenberg": "Editor a blocchi",
        "kairos.stack.roleJost": "Tipografia",
        "kairos.stack.roleSwiper": "Slider e transizioni",
        "kairos.stack.roleOnepage": "Navigazione a ancore",
        "kairos.stack.roleResponsive": "Layout adattivo",
        "kairos.stack.catPlugins": "Privacy &amp; documenti",
        "kairos.stack.roleWpforms": "Form di contatto",
        "kairos.stack.roleComplianz": "Consenso cookie",
        "kairos.stack.rolePrivacy": "Pagina dedicata",
        "kairos.stack.roleBeyondseo": "SEO e dati strutturati",
        "kairos.stack.roleIso": "Documento e carta intestata",
        "kairos.sec.eyebrow": "Progetto esecutivo",
        "kairos.sec.title": "WordPress, su misura.",
        "kairos.sec.desc": "Il sito è costruito su WordPress con un tema personalizzato, tipografia Jost, navigazione single-page e sezioni disegnate per misura. Privacy, cookie e documento PDF completano l'esperienza.",
        "kairos.sec.s1title": "Sito single-page WordPress",
        "kairos.sec.s1desc": "Il sito vive in un'unica pagina scorrevole, dove ogni sezione accompagna naturalmente alla successiva. Header fisso e menu mobile rendono la navigazione immediata, mentre tipografia e colori restano coerenti dall'inizio alla fine.",
        "kairos.sec.s2title": "Privacy e consenso",
        "kairos.sec.s2desc": "Privacy e consenso fanno parte del progetto, non sono un'aggiunta: un'informativa chiara spiega come vengono trattati i dati, le preferenze sui cookie si gestiscono in qualsiasi momento e il documento ISO 27001 resta a un clic di distanza.",
        "kairos.sec.s3title": "Identità e carta intestata",
        "kairos.sec.s3desc": "Web e carta parlano la stessa lingua: logo, palette e tono di voce passano sulla carta intestata della politica ISO/IEC 27001, dove intestazione, testo e dati societari seguono un'impaginazione pulita e leggibile.",
        "kairos.sec.stackTitle": "Costruito su WordPress, disegnato per Kairos Tech Lab",
        "kairos.sec.stackDesc": "Tema WordPress personalizzato con tipografia Jost, ancore single-page, layout responsive, form di contatto, cookie consent, pagina privacy dedicata e PDF ISO/IEC 27001 scaricabile. La carta intestata condivide logo, palette e voce tipografica con il sito.",
        "kairos.sec.link": "Parliamo del progetto",

        "kairos.cta.eyebrow": "Approfondimenti",
        "kairos.cta.title": "Vuoi vedere il sito o parlarne?",
        "kairos.cta.desc": "Kairos Tech Lab è un sito corporate con layout single-page, pagina privacy dedicata, cookie consent e carta intestata per la politica ISO/IEC 27001. Racconto volentieri design, realizzazione WordPress e impaginazione del documento.",
        "kairos.cta.btn1": "Contattami",
        "kairos.cta.btn2": "Torna al portfolio",

        "esgate.nav.overview": "Presentazione",
        "esgate.nav.journey": "Flusso operativo",
        "esgate.nav.capabilities": "Architettura funzionale",
        "esgate.nav.method": "Scenari operativi",
        "esgate.nav.stack": "Infrastruttura tecnologica",
        "esgate.nav.project": "Approfondimenti",
        "esgate.nav.contact": "Contattami",
        "esgate.nav.back": "Torna al portfolio",

        "esgate.hero.eyebrowRole": "Motore di regole ESG versionato",
        "esgate.hero.title": "Valutazione ESG,<br class=\"hidden lg:block\"> costruita come un motore di regole.",
        "esgate.hero.lead": "Regole versionate, formule parametriche e snapshot immutabili: dal profilo aziendale a un fascicolo tecnico verificabile.",
        "esgate.hero.sub": "ESGATE profila l'azienda, seleziona i KPI ESG applicabili, qualifica le evidenze a supporto e produce un report scaricabile e riproducibile. Non è una certificazione, un rating pubblico né un sostituto della rendicontazione ESRS/CSRD: ogni output dichiara i propri limiti.",
        "esgate.hero.cta1": "Scopri come funziona",
        "esgate.hero.cta2": "Parliamo del progetto",
        "esgate.hero.trust": "Utilizzata da <a href=\"https://www.netcaring.it/\" target=\"_blank\" rel=\"noopener noreferrer\" class=\"font-medium text-primary underline underline-offset-2 transition-opacity hover:opacity-70\">Netcaring</a>.",
        "esgate.hero.panelTitle": "Dashboard",
        "esgate.hero.statKpi": "KPI nel catalogo",
        "esgate.hero.statRules": "Regole attive",
        "esgate.hero.statBlocks": "Blocchi del profilo",
        "esgate.hero.pathTitle": "Percorso di valutazione",
        "esgate.hero.pathNote": "Dal profilo allo snapshot",
        "esgate.hero.step1title": "Profilo aziendale",
        "esgate.hero.step1sub": "Perimetro, NACE e trigger regolatori",
        "esgate.hero.step1tag": "Profilo",
        "esgate.hero.step2title": "Catalogo KPI",
        "esgate.hero.step2sub": "1.309 indicatori versionati",
        "esgate.hero.step2tag": "KPI",
        "esgate.hero.step3title": "Attivazione",
        "esgate.hero.step3sub": "Vero, falso o da verificare",
        "esgate.hero.step3tag": "Regole",
        "esgate.hero.step4title": "Punteggio",
        "esgate.hero.step4sub": "Pesi, moduli e un solo arrotondamento",
        "esgate.hero.step4tag": "Calcolo",
        "esgate.hero.step5title": "Report e snapshot",
        "esgate.hero.step5sub": "Gate di emissione e versioni immutabili",
        "esgate.hero.step5tag": "Esito",
        "esgate.hero.rulesTitle": "Regole versionate",
        "esgate.hero.rule1": "Nessuna soglia nel codice",
        "esgate.hero.rule2": "Attivazione tri-stato",
        "esgate.hero.rule2tag": "Regole",
        "esgate.hero.rule3": "Pesi normalizzati per modulo",
        "esgate.hero.rule3tag": "Pesi",
        "esgate.hero.rule4": "Un solo arrotondamento half-up",
        "esgate.hero.rule4tag": "Calcolo",
        "esgate.hero.snapTitle": "Snapshot immutabile",
        "esgate.hero.snap1": "Standard SOV",
        "esgate.hero.snap2": "Libreria KPI",
        "esgate.hero.snap3": "Configurazione",
        "esgate.hero.snap4": "Formato",

        "esgate.intro.eyebrow": "Flusso operativo",
        "esgate.intro.title": "Dal profilo aziendale al report verificabile.",
        "esgate.intro.desc": "ESGATE è un motore di regole versionato: dato il profilo dell'impresa, il perimetro e il periodo, seleziona i KPI applicabili, qualifica le evidenze, applica formule parametriche e genera un fascicolo riproducibile.",
        "esgate.intro.watch": "Guarda il flusso",
        "esgate.intro.stop": "Ferma il flusso",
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

        "esgate.cap.eyebrow": "Architettura funzionale",
        "esgate.cap.title": "Un motore di regole, non un questionario.",
        "esgate.cap.desc": "Nessun numero, soglia o regola vive nel codice sorgente: tutto arriva da configurazione versionata. Quando una decisione è ancora aperta, ESGATE lo dichiara invece di colmare il vuoto.",
        "esgate.f1.tag": "Profilo e perimetro",
        "esgate.f1.title": "Profilo ESG e perimetro",
        "esgate.f1.desc": "Ogni valutazione parte dall'azienda: identità, classificazione NACE, trigger regolatori, geografia e catena del valore vengono raccolti una volta sola e guidano le domande successive. Lo stesso profilo, dalla Privacy all'IA, non chiede mai due volte gli stessi dati.",
        "esgate.f1.k1": "NACE Rev. 2.1",
        "esgate.f1.k2": "19 blocchi",
        "esgate.f1.k3": "Multi-sede",
        "esgate.f2.tag": "Catalogo KPI",
        "esgate.f2.title": "Catalogo KPI versionato",
        "esgate.f2.desc": "Il catalogo KPI è la spina dorsale della valutazione: 1.309 indicatori dalla Libreria v4.0, organizzati per famiglia, modulo e livello di evidenza. Le misure descrittive restano visibili a chi legge senza mai pesare sul punteggio.",
        "esgate.f2.k1": "1.309 KPI",
        "esgate.f2.k2": "Famiglie",
        "esgate.f3.tag": "Applicabilità",
        "esgate.f3.title": "Attivazione tri-stato",
        "esgate.f3.desc": "Ogni regola di attivazione risponde con uno di tre stati — Vero, Falso o Da verificare. Un campo vuoto non viene mai letto come «sempre attivo»: il Non applicabile nasce solo da un Falso accertato, e ciò che resta aperto rimane segnalato con chiarezza.",
        "esgate.f3.k1": "Vero",
        "esgate.f3.k2": "Falso",
        "esgate.f3.k3": "Da verificare",
        "esgate.f4.tag": "Punteggio",
        "esgate.f4.title": "Pesi e punteggio ESGATE",
        "esgate.f4.desc": "I pesi prendono forma dopo l'attivazione: pesi base N/G/C, fattori di esposizione e normalizzazione per modulo costruiscono il punteggio. Tutta l'aritmetica è decimale e sul valore finale viene applicato un solo arrotondamento half-up, così il risultato è sempre riproducibile.",
        "esgate.f4.k1": "Base 50",
        "esgate.f4.k2": "Settoriale 30",
        "esgate.f4.k3": "Condizionati 10",
        "esgate.f5.tag": "Evidenze e gate",
        "esgate.f5.title": "Evidenze e gate di emissione",
        "esgate.f5.desc": "Le evidenze sono valutate su pertinenza, periodo, perimetro e sufficienza, e le criticità bloccanti convivono con il punteggio. Il report completo si emette solo quando tutte e sei le condizioni sono soddisfatte, così un punteggio alto non può mai nascondere un problema aperto.",
        "esgate.f5.k1": "Revisore OK",
        "esgate.f5.k2": "Criticità bloccanti",
        "esgate.f5.k3": "6 condizioni",
        "esgate.f6.tag": "Report e storico",
        "esgate.f6.title": "Report, snapshot e versioni",
        "esgate.f6.desc": "Il risultato è un report leggibile con quattro indici SOV e classi ESGATE, accompagnato da un fascicolo scaricabile. Ogni versione emessa congela uno snapshot immutabile JSON + HTML; le rettifiche creano semplicemente una nuova versione collegata.",
        "esgate.f6.k1": "4 indici SOV",
        "esgate.f6.k3": "Nessuna sovrascrittura",

        "esgate.facts.f1": "KPI nel catalogo versionato",
        "esgate.facts.f2": "Regole di attivazione, tutte eseguibili",
        "esgate.facts.f3": "Blocchi del profilo Privacy e IA",
        "esgate.facts.f4": "Condizioni per un report completo",

        "esgate.method.eyebrow": "Scenari operativi",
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


        "esgate.stack.eyebrow": "Infrastruttura tecnologica",
        "esgate.stack.title": "Tecnologie consolidate, strato per strato.",
        "esgate.stack.desc": "Dal database al report verificabile: ogni livello di ESGATE è costruito su tecnologie consolidate e documentate.",
        "esgate.stack.catBackend": "Backend &amp; dati",
        "esgate.stack.rolePhp": "Linguaggio server",
        "esgate.stack.roleEloquent": "Modelli e accesso ai dati",
        "esgate.stack.roleMysql": "Database relazionale",
        "esgate.stack.roleApache": "Web server",
        "esgate.stack.catFrontend": "Frontend &amp; interfaccia",
        "esgate.stack.roleBootstrap": "Componenti interfaccia",
        "esgate.stack.roleAdminlte": "Tema back office",
        "esgate.stack.roleJquery": "DOM &amp; Ajax",
        "esgate.stack.roleDatatables": "Tabelle interattive",
        "esgate.stack.catDocuments": "Documenti &amp; pianificazione",
        "esgate.stack.roleFullcalendar": "Turni e pianificazione",
        "esgate.stack.roleChartjs": "Dashboard e grafici",
        "esgate.stack.roleMpdf": "Report e documenti PDF",
        "esgate.stack.roleCkeditor": "Editor di testo",
        "esgate.stack.catDelivery": "Rilascio &amp; sicurezza",
        "esgate.stack.roleDocker": "Container e runtime",
        "esgate.stack.roleOpenapi": "API REST documentate",
        "esgate.stack.roleOauth": "Accesso con provider",
        "esgate.stack.roleCodeql": "Analisi statica JS",
        "esgate.cta.eyebrow": "Approfondimenti",
        "esgate.cta.title": "Vuoi approfondire ESGATE?",
        "esgate.cta.desc": "ESGATE è un motore di regole ESG versionato: profilo aziendale, catalogo KPI, attivazione tri-stato, punteggio parametrico, valutazione delle evidenze, gate di emissione e snapshot immutabili del report. Racconto volentieri architettura, motore di regole e modello di versionamento.",
        "esgate.cta.btn1": "Contattami",
        "esgate.cta.btn2": "Torna al portfolio",

        "akerus.nav.overview": "Presentazione",
        "akerus.nav.journey": "Flusso operativo",
        "akerus.nav.capabilities": "Architettura funzionale",
        "akerus.nav.method": "Scenari operativi",
        "akerus.nav.stack": "Infrastruttura tecnologica",
        "akerus.nav.project": "Approfondimenti",
        "akerus.nav.contact": "Contattami",
        "akerus.nav.back": "Torna al portfolio",
        "akerus.stack.eyebrow": "Infrastruttura tecnologica",
        "akerus.stack.title": "Tecnologie consolidate, strato per strato.",
        "akerus.stack.desc": "Dal database alle firme in campo: ogni livello di Akerus è costruito su tecnologie consolidate e documentate.",
        "akerus.stack.catBackend": "Backend &amp; dati",
        "akerus.stack.rolePhp": "Linguaggio server",
        "akerus.stack.roleMysql": "Database relazionale",
        "akerus.stack.roleApache": "Web server",
        "akerus.stack.roleEloquent": "Modelli e accesso ai dati",
        "akerus.stack.catFrontend": "Frontend &amp; interfaccia",
        "akerus.stack.roleBootstrap": "Componenti interfaccia",
        "akerus.stack.roleAdminlte": "Tema back office",
        "akerus.stack.roleJquery": "DOM &amp; Ajax",
        "akerus.stack.roleDatatables": "Tabelle interattive",
        "akerus.stack.catDocuments": "Documenti &amp; pianificazione",
        "akerus.stack.roleFullcalendar": "Turni e pianificazione",
        "akerus.stack.roleSignature": "Acquisizione firme",
        "akerus.stack.roleMpdf": "Report e registri PDF",
        "akerus.stack.roleChartjs": "Dashboard e grafici",
        "akerus.stack.catQuality": "Qualità &amp; sicurezza",
        "akerus.stack.roleCodeception": "Test automatici",
        "akerus.stack.roleCsfixer": "Stile del codice",
        "akerus.stack.roleValidation": "Validazione input",
        "akerus.stack.roleCsrf": "Protezione CSRF opzionale",

        "akerus.hero.eyebrowRole": "Registri di conduzione e manutenzione impianti",
        "akerus.hero.title": "Ogni lettura,<br class=\"hidden lg:block\"> firmata e tracciabile.",
        "akerus.hero.lead": "Registri di conduzione digitali, piani di manutenzione, presidi e richieste di intervento per un impianto di depurazione.",
        "akerus.hero.sub": "Akerus trasforma i registri cartacei in una scheda condivisa e guidata dalla data: gli operatori inseriscono letture e note ora per ora, la firma congela i dati in uno snapshot e una richiesta diventa un intervento straordinario senza reinserire nulla. Intorno ai registri, impianti, componenti, schede e voci di manutenzione, interventi programmati, collaudi e report PDF restano in un unico sistema.",
        "akerus.hero.cta1": "Scopri come funziona",
        "akerus.hero.cta2": "Parliamo del progetto",
        "akerus.hero.trust": "Utilizzata da <span class=\"font-medium text-primary\">Akerus S.c.a.r.l.</span>",

        "akerus.intro.eyebrow": "Flusso operativo",
        "akerus.intro.title": "Dalla lettura oraria al report firmato.",
        "akerus.intro.desc": "Il registro è il centro del flusso: operatori, letture e note alimentano la firma, la firma congela i dati e tutto ciò che richiede un'azione diventa un intervento tracciato.",
        "akerus.intro.watch": "Guarda il flusso",
        "akerus.intro.stop": "Ferma il flusso",
        "akerus.flow.panel": "Akerus · flusso operativo",
        "akerus.flow.live": "Registro condiviso",
        "akerus.flow.s1title": "Scheda del giorno",
        "akerus.flow.s1sub": "Modello, data, gruppi, campi e ore",
        "akerus.flow.s2title": "Compilazione condivisa",
        "akerus.flow.s2sub": "Operatori, righe assegnate, celle bloccate",
        "akerus.flow.s3title": "Firma e snapshot",
        "akerus.flow.s3sub": "Dati congelati, modifiche bloccate, storico",
        "akerus.flow.s4title": "Report e azione",
        "akerus.flow.s4sub": "PDF, recap mensile, intervento straordinario",
        "akerus.flow.note": "Ogni lettura resta legata all'operatore, all'ora e all'impianto. Quando un valore è fuori soglia o serve un intervento, la richiesta nasce dalla scheda con un riferimento diretto al registro di origine.",

        "akerus.cap.eyebrow": "Architettura funzionale",
        "akerus.cap.title": "Registro di conduzione, piano di manutenzione e lavoro sul campo nello stesso posto.",
        "akerus.cap.desc": "Sei aree costruite attorno al vero ciclo operativo di un impianto di depurazione: registro, firma, intervento, manutenzione, asset e collaudi.",
        "akerus.f1.tag": "Registri di conduzione",
        "akerus.f1.title": "Registri di conduzione modellati",
        "akerus.f1.desc": "Ogni impianto parte da un registro già pronto: digestori, centrifuga, essiccamento o richiesta intervento. Gruppi, codici tecnici, unità, soglie e contatori si adattano all'impianto senza dover ricostruire il modello.",
        "akerus.f2.tag": "Compilazione condivisa",
        "akerus.f2.title": "Compilazione condivisa per turno",
        "akerus.f2.desc": "Tutto il team lavora sulla stessa scheda giornaliera, lungo le 24 ore. Ogni riga appartiene a chi la salva per primo, le celle compilate dagli altri si aprono in sola lettura e i valori restano bloccati fino alla firma.",
        "akerus.f3.tag": "Firma",
        "akerus.f3.title": "Firma con snapshot immutabile",
        "akerus.f3.desc": "Uno o più operatori possono firmare la scheda e ogni firma congela letture, turni e soglie in uno snapshot dedicato. Dopo la firma le righe non si modificano più e i report usano solo i valori firmati.",
        "akerus.f4.tag": "Interventi",
        "akerus.f4.title": "Dal registro all'intervento",
        "akerus.f4.desc": "Una richiesta aperta nel registro diventa un intervento straordinario, senza perdere il legame con la scheda di origine. Ore, materiali, spese, CIG/CUP, priorità, sessione e firma del responsabile accompagnano il lavoro passo dopo passo.",
        "akerus.f5.tag": "Asset e presidi",
        "akerus.f5.title": "Impianti, componenti e presidi",
        "akerus.f5.desc": "Impianti, componenti e presidi convivono con il proprio storico: matricole, clienti, sedi, tecnici e ubicazioni restano collegati a schede di manutenzione, frequenze e ricambi.",
        "akerus.f6.tag": "Manutenzione e report",
        "akerus.f6.title": "Piani di manutenzione, collaudi e PDF",
        "akerus.f6.desc": "Gli interventi programmati nascono automaticamente da contratti, impianti, giorno mensile preferito e festivi, mentre i collaudi normativi e per interventi invasivi tengono d'occhio le prossime scadenze. A chiusura arrivano da soli i report PDF e i recap mensili.",
        "akerus.facts.f1": "Modelli di registro: digestori, centrifuga, essiccamento, richiesta",
        "akerus.facts.f2": "Turni condivisi con letture Linea A / B",
        "akerus.facts.f3": "Snapshot immutabile per ogni firma",
        "akerus.facts.f4": "Report PDF generati automaticamente",

        "akerus.method.eyebrow": "Scenari operativi",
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
        "akerus.tour.s11title": "Scheda registro PDF",
        "akerus.tour.s11desc": "Scheda PDF stampabile con carta intestata Akerus, soglie, colonne orarie e spazi per le firme.",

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
        "akerus.menu.i11": "Schede e stampe PDF",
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
        "akerus.sec.s3title": "Automazione, pianificazione e PDF",
        "akerus.sec.s3desc": "Programmazione automatica dai piani di manutenzione con giorno mensile preferito, festivi e limite giornaliero; template PDF per i registri e recap mensile degli interventi generati dai dati registrati.",
        "akerus.sec.stackTitle": "Costruito su OpenSTAManager, su misura per le operazioni d'impianto",
        "akerus.sec.stackDesc": "PHP e MySQL/MariaDB su Bootstrap/AdminLTE, esteso con moduli dedicati, tabelle storiche per campi, totalizzatori e contatori, script di programmazione automatica, template PDF e permessi granulari per gruppo. Impianti, contratti, articoli, fatture e interventi restano nello stesso gestionale.",
        "akerus.sec.link": "Parliamo del progetto",

        "akerus.cta.eyebrow": "Approfondimenti",
        "akerus.cta.title": "Vuoi approfondire Akerus?",
        "akerus.cta.desc": "Akerus digitalizza registri di conduzione, firme, piani di manutenzione, presidi e richieste di intervento di un impianto di depurazione. Racconto volentieri architettura, registri condivisi, snapshot e flusso di manutenzione.",
        "akerus.cta.btn1": "Contattami",
        "akerus.cta.btn2": "Torna al portfolio",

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
        "suite.desc": "Un gestionale modulare: anagrafiche, acquisti &amp; vendite, magazzino, commesse, report e tanti altri moduli in un unico posto.",
        "suite.tab1": "Anagrafiche",
        "suite.tab2": "Acquisti &amp; Vendite",
        "suite.tab3": "Magazzino",
        "suite.tab4": "Commesse",
        "suite.tab5": "Report",
        "suite.sideCustomers": "Anagrafiche",
        "suite.sideSales": "Acquisti &amp; Vendite",
        "suite.sideInventory": "Magazzino",
        "suite.sideWorkorders": "Commesse",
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
        "contact.sub": "Che si tratti di un progetto, una collaborazione o una proposta, mi farebbe piacere sentirti.",
        "contact.placeholder": "Raccontami il tuo progetto",

        "footer.stripTitle": "Hai un progetto in mente?",
        "footer.stripSub": "Parliamo della tua prossima piattaforma.",
        "footer.email": "Email",
        "footer.desc": "Sviluppatore Software &amp; Progettista di Sistemi IT con base a Napoli, Italia.",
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
        "lang.action": "Passa allo spagnolo"
    };

    /**
     * Spanish strings keyed by the same data-i18n keys as IT.
     * Generated from the Italian copy and reviewed for product terminology.
     */
    var ES = {
        "nav.home": "Inicio",
        "nav.projects": "Proyectos",
        "nav.process": "Método",
        "nav.contact": "Contactos",
        "nav.cv": "CV",
        "hero.eyebrowName": "Alex Di Paolo",
        "hero.eyebrowRole": "Software Developer y IT System Designer",
        "hero.title": "Software que hace crecer<br class=\"hidden lg:block\"> tu negocio.",
        "hero.lead": "Software Developer and IT System Designer.",
        "hero.sub": "Administro todo el ciclo de vida (SDLC) de ecosistemas web complejos en entornos profesionales y creo plataformas de gestión a medida que combinan robustez estructural, escalabilidad, capacidad de integrarse y una excelente experiencia de usuario.",
        "hero.cta1": "Ver los proyectos",
        "hero.cta2": "Contáctame",
        "projects.eyebrow": "Proyectos",
        "p1.desc": "Un asistente inteligente que lee las solicitudes de asistencia, las dirige al equipo adecuado y destaca primero las más urgentes.",
        "p2.desc": "Una solución completa para gestionar los abonos museísticos, desde la venta y la renovación hasta el acceso al museo, con una experiencia sencilla y cuidada para cada visitante.",
        "p3.desc": "Todo el trabajo diario en un único lugar: fichajes, órdenes de trabajo, pedidos y documentos, con una experiencia fluida en web y móvil.",
        "p4.desc": "De los registros en papel a un registro compartido: lecturas, firmas y trabajos de mantenimiento para plantas depuradoras, con cada paso claro y fácil de seguir.",
        "p5.desc": "Un sistema de gestión a medida para el comercio internacional de repuestos aeronáuticos: presupuestos, pedidos y envíos en un único recorrido, hasta la entrega.",
        "p6.desc": "Un sitio corporativo claro y cuidado: identidad, servicios y datos de contacto, con atención a la privacidad y una imagen coordinada que se extiende al membrete.",
        "p6.btn": "Contactos",
        "p7.desc": "Un camino claro para evaluar la sostenibilidad de la empresa: recoge los datos, los contrasta con criterios compartidos y genera un informe transparente y verificable.",
        "card.tagMuseum": "Abonos",
        "card.museumPass": "Pase de museo",
        "card.validAdult": "Válido · Adulto",
        "card.museumNetwork": "Museos de la ciudad",
        "card.validTime": "Hoy · 12:30",
        "card.turinTime": "Turín · 12:30",
        "card.accessGranted": "Acceso permitido",
        "card.leaveRequest": "Solicitud de vacaciones",
        "card.leaveDates": "3 días · 12–14 de junio",
        "card.hrReview": "Revisión de recursos humanos pendiente",
        "card.awaitingApproval": "En espera de aprobación",
        "card.tagWater": "Registros",
        "card.plantReading": "Lectura del sistema #1042",
        "card.signed": "Firmado",
        "card.phLine": "pH · Línea A",
        "card.operator": "Operador · Alex Di Paolo",
        "card.dateTime": "09 de junio 14:22",
        "card.pdfReport": "Informe PDF generado",
        "card.engine": "Motor AutoTriage",
        "card.t1title": "La impresora no funciona · Plan 3",
        "card.t1sub": "Clasificado como hardware",
        "card.t1detail": "Asignación automática a la cola de hardware · 98% de confianza",
        "card.high": "Alta",
        "card.t2title": "Se requiere acceso VPN",
        "card.t2sub": "Clasificado como TI / Acceso",
        "card.t2detail": "Listo para aprobación automática · 94% de confianza",
        "card.medium": "Media",
        "card.t3title": "Restablecer contraseña",
        "card.t3sub": "Clasificado como cuenta",
        "card.t3detail": "Todo automatizado · Enlace de autoservicio enviado",
        "card.low": "Baja",
        "card.triageSummary": "Resumen de triaje",
        "card.live": "En vivo",
        "card.tickets": "Ticket",
        "card.autoResolved": "Corregido automáticamente",
        "card.catItAccess": "ES / Acceso",
        "card.avgConfidence": "Confianza media 96% · cada decisión explicada.",
        "card.tagAviation": "Aviación",
        "card.llp": "Componente de vida limitada",
        "card.timeRemaining": "Tiempo restante",
        "card.cyclesRemaining": "Ciclos restantes",
        "card.earItar": "Cumple con EAR/ITAR",
        "card.esgAssessment": "Evaluación ESG",
        "card.environment": "Ambiente",
        "card.social": "Social",
        "card.dossier": "Dossier técnico · KPIs versionados",
        "athena.nav.overview": "Presentación",
        "athena.nav.journey": "Flujo operativo",
        "athena.nav.capabilities": "Arquitectura funcional",
        "athena.nav.operations": "Escenarios operativos",
        "athena.nav.stack": "Infraestructura tecnológica",
        "athena.nav.project": "Perspectivas",
        "athena.stack.eyebrow": "Infraestructura tecnológica",
        "athena.stack.title": "Tecnologías consolidadas, capa a capa.",
        "athena.stack.desc": "Desde bases de datos hasta tabletas en museos: cada nivel de Athena se basa en tecnologías probadas y documentadas.",
        "athena.stack.catBackend": "Backend y datos",
        "athena.stack.catFrontend": "Interfaz y dispositivos",
        "athena.stack.catSecurity": "Seguridad y API",
        "athena.stack.roleLaravel": "Marcos de fondo",
        "athena.stack.rolePhp": "Idioma del servidor",
        "athena.stack.roleMysql": "Base de datos relacional",
        "athena.stack.roleApache": "Servidores web",
        "athena.stack.roleBlade": "Motor de plantillas",
        "athena.stack.roleVue": "Interfaz de usuario responsiva",
        "athena.stack.techTablet": "Tabletas Android",
        "athena.stack.roleTablet": "Dispositivo en museos",
        "athena.stack.techOffline": "Sincronización sin conexión",
        "athena.stack.roleOffline": "Entradas sincronizadas y sin conexión",
        "athena.stack.roleOauth": "Autenticación",
        "athena.stack.roleRest": "API para socios y aplicaciones",
        "athena.stack.roleOpenapi": "Documentación API",
        "athena.stack.roleRbac": "Permisos de rol",
        "athena.stack.roleMultitenant": "Datos por organización",
        "athena.stack.techAudit": "Registros de auditoría",
        "athena.stack.roleAudit": "Registros de auditoría de aplicaciones",
        "athena.stack.techRate": "Limitación de velocidad",
        "athena.stack.roleRate": "Límites de tráfico por usuario",
        "athena.stack.techTokens": "Rotación de tokens",
        "athena.stack.roleTokens": "Token de socio vencido",
        "athena.nav.contact": "Contáctame",
        "athena.nav.back": "Volver al portafolio",
        "athena.hero.eyebrowRole": "Plataforma multiinquilino para suscripciones y acceso a museos",
        "athena.hero.title": "De la venta a la entrada al museo,<br class=\"hidden lg:block\"> todo en una sola plataforma.",
        "athena.hero.lead": "Ventas, suscripciones y control de accesos para entidades museísticas.",
        "athena.hero.sub": "Athena es la plataforma multiinquilino que conecta tiendas, museos, comercio electrónico, aplicaciones móviles y socios B2B. Productos, tarifas, renovaciones, vales, admisiones e informes permanecen alineados en tiempo real, con un fuerte aislamiento de datos para cada organización.",
        "athena.hero.cta1": "Descubra cómo funciona",
        "athena.hero.cta2": "Hablemos del proyecto",
        "athena.hero.panelTitle": "Paneles de control",
        "athena.hero.panelLive": "En vivo",
        "athena.hero.statSales": "Abonos vendidos hoy",
        "athena.hero.statEntries": "Entradas registradas",
        "athena.hero.statChannels": "Canales vinculados",
        "athena.hero.feedTitle": "Actividad en tiempo real",
        "athena.hero.feedUpdated": "Actualizado ahora",
        "athena.hero.feed1": "Suscripción #01842 · Acceso registrado",
        "athena.hero.feed2": "Renovación completada · Punto de venta",
        "athena.hero.feed3": "Bono canjeado · Actividades",
        "athena.hero.feed4": "Tableta sincronizada · Ubicación del museo",
        "athena.hero.syncTitle": "Modo tableta y fuera de línea",
        "athena.hero.syncDesc": "Las tabletas de los museos registran las entradas incluso sin conexión y las sincronizan con Athena al final del turno.",
        "athena.hero.trust": "Utilizado por <a href=\"https://abbonamentomusei.it/\" target=\"_blank\" rel=\"noopener noreferrer\" class=\"font-medium text-primary underline underline-offset-2 transition-opacity hover:opacity-70\">Asociación de Suscripción a Museos</a> y <a href=\"https://turismotorino.org/it\" target=\"_blank\" rel=\"noopener noreferrer\" class=\"font-medium text-primary underline underline-offset-2 transition-opacity hover:opacity-70\">Torino Turismo e Provincia</a>.",
        "athena.pass.title": "Suscripción al museo",
        "athena.intro.eyebrow": "Flujo operativo",
        "athena.intro.title": "Del catálogo a la entrada al museo.",
        "athena.intro.desc": "Athena acompaña cada suscripción durante todo su ciclo de vida: configuración de productos y tarifas, venta o renovación, emisión de tarjeta, registro de entrada y elaboración de informes.",
        "athena.intro.watch": "Ver el flujo",
        "athena.intro.stop": "Detener el flujo",
        "athena.flow.panel": "Athena · flujo de un extremo a otro",
        "athena.flow.live": "API y sincronización",
        "athena.flow.s1title": "Catalogar",
        "athena.flow.s1sub": "Productos, rutas y tarifas",
        "athena.flow.s2title": "Venta",
        "athena.flow.s2sub": "Backoffice, comercio electrónico, API",
        "athena.flow.s3title": "Tarjeta",
        "athena.flow.s3sub": "Física o virtual, con QR",
        "athena.flow.s4title": "Acceso",
        "athena.flow.s4sub": "Tableta, reglas e informes",
        "athena.flow.note": "Las API conectan backoffice, comercio electrónico, aplicaciones y socios B2B; Las tabletas en los museos sincronizan las entradas incluso después de un turno fuera de línea.",
        "athena.cap.eyebrow": "Arquitectura funcional",
        "athena.cap.title": "Todos los procesos de la red de museos, en un único sistema.",
        "athena.cap.desc": "Módulos conectados entre sí, configurables por organización y accesibles según rol: cada área trabaja con los mismos datos, sin duplicidades ni pasos manuales.",
        "athena.f1.tag": "Ventas",
        "athena.f1.title": "Ventas y renovaciones en todos los canales",
        "athena.f1.desc": "Backoffice, e-commerce, agencias y partners API trabajan en un mismo catálogo de productos, rutas y tarifas. Nuevas suscripciones, renovaciones, duplicados, obsequios y actividades siguen un flujo guiado hasta el pago, recibo y factura.",
        "athena.f1.panel": "Canales de venta",
        "athena.f1.backoffice": "Oficina administrativa",
        "athena.f1.ecommerce": "Comercio electrónico",
        "athena.f1.agencies": "Agencias y revendedores",
        "athena.f1.app": "Aplicación móvil",
        "athena.f1.partners": "Socios B2B",
        "athena.f1.tablet": "Museos de tabletas",
        "athena.f1.today": "ventas hoy",
        "athena.f2.tag": "Suscriptores y tarjetas",
        "athena.f2.title": "Abonados, abonos y tarjetas en un solo lugar",
        "athena.f2.desc": "Datos maestros, renovaciones, duplicados, ampliaciones y fusiones de cuentas. El almacén de tarjetas rastrea tarjetas físicas y virtuales, lotes, números de serie y códigos QR, mientras que la asociación con la suscripción es un paso guiado.",
        "athena.f2.panel": "Ficha del abonado",
        "athena.f2.active": "Activo",
        "athena.f2.plan": "Suscripción Museo · Piamonte",
        "athena.f2.row1": "Tarjeta virtual · NCC73401842",
        "athena.f2.row2": "Renovación 12 meses · exp. 31/12/2027",
        "athena.f2.row3": "Ampliaciones y fusiones de cuentas",
        "athena.f3.tag": "Vales y actividades",
        "athena.f3.title": "Vales, regalos y actividades sin hojas de cálculo",
        "athena.f3.desc": "Vales de renovación, códigos de amigo, códigos promocionales, obsequios y actividades reservables: Athena valida códigos, aplica restricciones de uso y realiza un seguimiento de ventas, canjes y cancelaciones.",
        "athena.f3.panel": "Vale",
        "athena.f3.valid": "Válido",
        "athena.f3.codeNote": "Código asociado al NIF del titular",
        "athena.f3.r1": "Bono de renovación y código amigo",
        "athena.f3.uses1": "1 uso",
        "athena.f3.r2": "Actividades y reservas",
        "athena.f3.seats3": "3 asientos",
        "athena.f3.r3": "Cancelación y reactivación de pistas",
        "athena.f4.tag": "Acceso y tabletas",
        "athena.f4.title": "Control de acceso en museos, incluso offline",
        "athena.f4.desc": "Registro de entradas desde la web y tabletas Android: la aplicación dedicada funciona sobre una base de datos local, continúa validando las suscripciones sin conexión y sincroniza las entradas al final del turno. Las reglas de acceso y anti-passback permanecen centralizadas.",
        "athena.f4.panel": "Tableta del museo · Sala A",
        "athena.f4.online": "Sincronizado",
        "athena.f4.scan": "Suscripción de escaneo",
        "athena.f4.mode": "Aplicación para Android · base de datos local",
        "athena.f4.row1": "Suscripción #01842 · Acceso registrado",
        "athena.f4.row2": "Suscripción #01839 · Acceso registrado",
        "athena.f4.row3": "Cola sin conexión · 12 entradas sincronizadas",
        "athena.f4.note": "Reglas de acceso y anti-passback aplicadas centralmente.",
        "athena.f5.tag": "Informes y contabilidad",
        "athena.f5.title": "Números siempre al día, cuentas en orden",
        "athena.f5.desc": "Informes de cierre, cobros, accesos, actividades, bonos, abonados y tarjetas utilizadas. Los documentos contables, recibos y facturas de varias unidades de negocio surgen directamente de los datos de ventas, sin conciliaciones manuales.",
        "athena.f5.panel": "Informes y contabilidad",
        "athena.f5.updated": "Actualizado",
        "athena.f5.kpiRevenue": "Recoge hoy",
        "athena.f5.kpiEntries": "Entradas",
        "athena.f5.r1": "Informes de cierre y cobro",
        "athena.f5.r2": "Recibos y documentos contables",
        "athena.f5.r3": "Facturas multi-BU",
        "athena.f5.ready": "Listo",
        "athena.f5.issued": "Emitido",
        "athena.f6.tag": "Integraciones y API",
        "athena.f6.title": "Un ecosistema abierto, conectado vía API",
        "athena.f6.desc": "API REST documentada en OpenAPI, autenticación OAuth2 y tokens dedicados para cada socio. Athena se comunica con comercio electrónico, aplicaciones móviles, plataformas OTA, CRM y servicios externos.",
        "athena.f6.panel": "Integraciones",
        "athena.f6.connected": "Conectado",
        "athena.f6.web": "Comercio electrónico",
        "athena.f6.webMsg": "Nuevo pedido recibido.",
        "athena.f6.app": "Athena",
        "athena.f6.appMsg": "Venta registrada, tarjeta emitida.",
        "athena.f6.mobile": "Aplicación móvil",
        "athena.f6.mobileMsg": "Suscripción actualizada.",
        "athena.ops.eyebrow": "Escenarios operativos",
        "athena.ops.title": "Cómo cambia el trabajo, zona por zona.",
        "athena.ops.desc": "Desde tiendas hasta museos y socios técnicos: cada rol ve solo lo que necesita y trabaja con los mismos datos.",
        "athena.ops.tab1": "Puntos de venta",
        "athena.ops.tab2": "Museos y accesos",
        "athena.ops.tab3": "Socios y API",
        "athena.ops.before": "Antes",
        "athena.ops.after": "Después",
        "athena.ops.p1title": "Una venta guiada, del cliente al recibo.",
        "athena.ops.p1desc": "El operador sigue un flujo paso a paso: datos del titular, producto y tarifa, accesorios, facturación, pago y asociación de tarjetas. Athena controla la disponibilidad, reglas y permisos mientras el operador trabaja.",
        "athena.ops.p1before": "Formularios separados, datos reintroducidos a mano y controles manuales en tarjetas.",
        "athena.ops.p1after": "Un único flujo guiado con validaciones en tiempo real, recibos en PDF y envío de correo electrónico.",
        "athena.ops.salesPanel": "Flujo de ventas",
        "athena.ops.step1": "Propietario y privacidad",
        "athena.ops.step2": "Producto, tarifa y accesorios",
        "athena.ops.step3": "Facturación y pago",
        "athena.ops.step4": "Tarjeta y recibo",
        "athena.ops.stepDone": "Hecho",
        "athena.ops.stepActive": "En curso",
        "athena.ops.salesNote": "Los recibos y facturas se generan directamente a partir de la venta, listos para imprimir o enviar por correo electrónico.",
        "athena.ops.p2title": "Entradas rastreadas, incluso cuando la red no está disponible.",
        "athena.ops.p2desc": "Los operadores registran los accesos desde la web o tableta. La aplicación de Android funciona con una copia local de los datos, valida las suscripciones y sincroniza las entradas al servidor al final del turno; Las reglas de acceso y anti-passback permanecen centralizadas.",
        "athena.ops.p2before": "Grabaciones escasas, dispositivos desalineados e informes retrasados.",
        "athena.ops.p2after": "Tabletas sincronizadas, reglas centrales e informes de acceso actualizados.",
        "athena.ops.gatePanel": "Validación · Sala A",
        "athena.ops.pass1": "Suscripción #01842 · Tarjeta virtual",
        "athena.ops.pass2": "Suscripción #01839 · Pase de socio",
        "athena.ops.gateNote": "La validación en línea y fuera de línea permanecen alineadas: la cola fuera de línea se sincroniza con el servidor al final del turno.",
        "athena.ops.p3title": "Integraciones seguras, sin trabajos puntuales.",
        "athena.ops.p3desc": "Cada socio tiene credenciales dedicadas, alcance limitado y un contrato de API versionado. Los tokens que caducan y rotan, la limitación de tasas y los registros de auditoría protegen las transacciones entre Athena, el comercio electrónico, las aplicaciones y los sistemas de terceros.",
        "athena.ops.p3before": "Intercambios frágiles, tokens compartidos e integraciones difíciles de monitorear.",
        "athena.ops.p3after": "API REST, OAuth2, tokens dedicados y monitoreo centralizado.",
        "athena.ops.integrationPanel": "Sistemas conectados",
        "athena.ops.nodeWeb": "Comercio electrónico",
        "athena.ops.nodePos": "Aplicación móvil",
        "athena.ops.nodePartners": "Socios, OTA y CRM",
        "athena.ops.integrationNote": "Cada integración tiene tokens, alcances y límites de tráfico dedicados.",
        "athena.cta.eyebrow": "Perspectivas",
        "athena.cta.title": "¿Quieres saber más sobre Athena?",
        "athena.cta.desc": "Athena nació en Netcaring como una plataforma multiinquilino para el sector museístico. Podemos hablar de arquitectura, integraciones y opciones técnicas: contáctame o explora el resto del portafolio.",
        "athena.cta.btn1": "Contáctame",
        "athena.cta.btn2": "Volver al portafolio",
        "skyfly.nav.overview": "Presentación",
        "skyfly.nav.journey": "Flujo operativo",
        "skyfly.nav.capabilities": "Arquitectura funcional",
        "skyfly.nav.operations": "Escenarios operativos",
        "skyfly.nav.stack": "Infraestructura tecnológica",
        "skyfly.nav.project": "Perspectivas",
        "skyfly.nav.contact": "Contáctame",
        "skyfly.nav.back": "Volver al portafolio",
        "skyfly.stack.eyebrow": "Infraestructura tecnológica",
        "skyfly.stack.title": "Tecnologías consolidadas, capa a capa.",
        "skyfly.stack.desc": "Desde la base de datos hasta los documentos de envío: cada nivel de SkyFly se basa en tecnologías consolidadas y documentadas.",
        "skyfly.stack.catBackend": "Backend y datos",
        "skyfly.stack.rolePhp": "Idioma del servidor",
        "skyfly.stack.roleEloquent": "Modelos y acceso a datos",
        "skyfly.stack.roleMysql": "Base de datos relacional",
        "skyfly.stack.roleApache": "Servidores web",
        "skyfly.stack.catFrontend": "Interfaz y interfaz",
        "skyfly.stack.roleBootstrap": "Componentes de la interfaz",
        "skyfly.stack.roleAdminlte": "Tema de back office",
        "skyfly.stack.roleJquery": "DOM y Ajax",
        "skyfly.stack.roleDatatables": "Mesas interactivas",
        "skyfly.stack.catDocuments": "Documentos y planificación",
        "skyfly.stack.roleFullcalendar": "Turnos y planificación",
        "skyfly.stack.roleChartjs": "Paneles y gráficos",
        "skyfly.stack.roleMpdf": "Informes y documentos PDF",
        "skyfly.stack.roleCkeditor": "Editor de texto",
        "skyfly.stack.catDelivery": "Release y seguridad",
        "skyfly.stack.roleDocker": "Contenedores y tiempos de ejecución",
        "skyfly.stack.roleOpenapi": "API REST documentadas",
        "skyfly.stack.roleOauth": "Acceso con proveedor",
        "skyfly.stack.roleCsfixer": "Estilo de código",
        "skyfly.hero.eyebrowRole": "Sistema de gestión vertical de repuestos aeronáuticos",
        "skyfly.hero.title": "Tu comercialización de repuestos aeronáuticos,<br class=\"hidden lg:block\"> en un único sistema de gestión.",
        "skyfly.hero.lead": "Ventas, compras, almacén, documentos y plazos en una única plataforma vertical.",
        "skyfly.hero.sub": "SkyFly es el sistema de gestión vertical para el comercio internacional de repuestos aeronáuticos. Personalizado para SkyFly, reúne datos maestros, artículos, albaranes, presupuestos, pedidos, facturas y documentos en un único flujo de trabajo.",
        "skyfly.hero.cta1": "Descubra cómo funciona",
        "skyfly.hero.cta2": "Hablemos del proyecto",
        "skyfly.hero.panelTitle": "Paneles de control",
        "skyfly.hero.panelLive": "En vivo",
        "skyfly.hero.statDdtOut": "DDT saliente",
        "skyfly.hero.statDdtIn": "DDT entrante",
        "skyfly.hero.statQuotes": "Presupuestos",
        "skyfly.hero.statOrders": "Pedidos de clientes",
        "skyfly.hero.statSupplierOrders": "Pedidos de proveedores",
        "skyfly.hero.statInvoicesOut": "Facturas de ventas",
        "skyfly.hero.statInvoicesIn": "Facturas de compra",
        "skyfly.hero.statNotes": "Notas",
        "skyfly.hero.recentTitle": "Documentos recientes",
        "skyfly.hero.feedUpdated": "Actualizado ahora",
        "skyfly.hero.recent1": "Presupuesto #8 · Aceptado · Cliente de demostración",
        "skyfly.hero.recent2": "DDT saliente #1 · Borrador",
        "skyfly.hero.recent3": "Orden de compra #2 · Borrador · USD",
        "skyfly.hero.recent4": "Factura de Venta #12 · Emitida",
        "skyfly.hero.itemTitle": "Ficha del artículo",
        "skyfly.hero.itemCondition": "Overhauled",
        "skyfly.hero.itemName": "Componente demo · Aviación",
        "skyfly.hero.itemSerial": "N.º de serie",
        "skyfly.hero.itemWeight": "Peso",
        "skyfly.hero.itemVolume": "Volumen",
        "skyfly.hero.docTitle": "Documento de transporte",
        "skyfly.hero.docType": "DDT saliente · Borrador",
        "skyfly.hero.docIncoterms": "Incoterms · DAP",
        "skyfly.hero.docCurrency": "Moneda · USD",
        "skyfly.hero.docWeight": "Peso · 0,00 kg",
        "skyfly.hero.docTotal": "Total del documento",
        "skyfly.hero.trust": "Utilizado por <a href=\"https://www.sky-fly.it/\" target=\"_blank\" rel=\"noopener noreferrer\" class=\"font-medium text-primary underline underline-offset-2 transition-opacity hover:opacity-70\">SkyFly</a>.",
        "skyfly.intro.eyebrow": "Flujo operativo",
        "skyfly.intro.title": "Del presupuesto a la factura.",
        "skyfly.intro.desc": "SkyFly sigue cada trabajo de principio a fin: registros de clientes y proveedores, artículos, albaranes, pedidos y facturas, todos conectados entre sí.",
        "skyfly.intro.watch": "Ver el flujo",
        "skyfly.intro.stop": "Detener el flujo",
        "skyfly.flow.panel": "SkyFly · flujo de documentos",
        "skyfly.flow.live": "Documentos relacionados",
        "skyfly.flow.s1title": "Datos maestros",
        "skyfly.flow.s1sub": "Clientes, proveedores, agentes, transportistas",
        "skyfly.flow.s2title": "Artículos",
        "skyfly.flow.s2sub": "Número de pieza, condiciones, número de serie",
        "skyfly.flow.s3title": "Documentos",
        "skyfly.flow.s3sub": "Presupuestos, pedidos, DDT",
        "skyfly.flow.s4title": "Facturas",
        "skyfly.flow.s4sub": "Venta, compra, divisas",
        "skyfly.flow.note": "Los documentos están conectados entre sí: un pedido nace de un presupuesto, una factura de un DDT y las cantidades procesadas permanecen actualizadas.",
        "skyfly.cap.eyebrow": "Arquitectura funcional",
        "skyfly.cap.title": "Todo el ciclo comercial, en un solo sistema.",
        "skyfly.cap.desc": "Módulos verticales que comparten los mismos registros, los mismos elementos y los mismos documentos: sin datos duplicados, sin reingresos, cada paso conectado con el siguiente.",
        "skyfly.f1.tag": "Ventas y presupuestos",
        "skyfly.f1.title": "Presupuestos, pedidos de clientes y facturas de venta",
        "skyfly.f1.desc": "Los presupuestos, los pedidos de los clientes y las facturas de ventas conviven en un único flujo: compone el presupuesto con líneas, descuentos e IVA, sigue el estado y transfórmalo en pedido, albarán y finalmente factura. Los filtros, acciones grupales, exportación e impresión siempre están a tu alcance.",
        "skyfly.f1.panel": "Presupuestos",
        "skyfly.f1.count": "6 artículos",
        "skyfly.f1.colNumber": "Número",
        "skyfly.f1.colName": "Nombre",
        "skyfly.f1.colCustomer": "Cliente",
        "skyfly.f1.colStatus": "Estado",
        "skyfly.f1.row1": "Suministro anual",
        "skyfly.f1.row2": "Kit de repuestos",
        "skyfly.f1.row3": "Servicio de revisión",
        "skyfly.f1.row4": "Demostración gratuita",
        "skyfly.f1.customer": "Cliente de demostración",
        "skyfly.f1.statusAccepted": "Aceptado",
        "skyfly.f1.statusDraft": "Borrador",
        "skyfly.f1.statusInvoiced": "Facturado",
        "skyfly.f1.actionGroup": "Acciones grupales",
        "skyfly.f1.actionExport": "Exportar",
        "skyfly.f2.tag": "Compras y pedidos de proveedores",
        "skyfly.f2.title": "Pedidos de proveedores, solicitudes de compra y facturas de compra",
        "skyfly.f2.desc": "Cada pedido de proveedor parte del proveedor y crece en torno a él: condiciones de envío, Incoterms, moneda, condiciones generales de suministro y notas internas. Las líneas, los descuentos, el IVA y las cantidades procesadas permanecen alineados con las facturas de compra y los albaranes a medida que se mueven las mercancías.",
        "skyfly.f2.panel": "Orden de compra · Borrador",
        "skyfly.f2.statusConfirmed": "Confirmado",
        "skyfly.f2.supplierLabel": "Proveedor",
        "skyfly.f2.supplier": "Proveedor Demo S.R.L.",
        "skyfly.f2.rdaLabel": "Solicitud de compra",
        "skyfly.f2.rda": "Imprimir solicitud de compra (RDA)",
        "skyfly.f2.incoterms": "Incoterms · DAP",
        "skyfly.f2.currency": "Moneda · USD",
        "skyfly.f2.colDescription": "Descripción",
        "skyfly.f2.colQty": "Cantidad",
        "skyfly.f2.colPrice": "Precio unitario",
        "skyfly.f2.colTotal": "Cantidad",
        "skyfly.f2.item": "Componente de demostración",
        "skyfly.f2.subtotal": "Imponible",
        "skyfly.f2.vat": "TINA",
        "skyfly.f2.total": "Total del documento",
        "skyfly.f2.fulfilled": "Cantidad procesada: Factura · DDT · Actividades",
        "skyfly.f3.tag": "Almacén y DDT",
        "skyfly.f3.title": "DDT saliente y entrante",
        "skyfly.f3.desc": "Los documentos de transporte de salida y entrada relatan todo el recorrido de la mercancía: aspecto de la mercancía, motivo del transporte, tipo de envío, puerto, Incoterms, transportista, fecha, peso, volumen y moneda. Las filas, totales y archivos adjuntos nunca se separan del documento.",
        "skyfly.f3.panel": "DDT saliente · Borrador",
        "skyfly.f3.statusShipped": "Enviado",
        "skyfly.f3.warning": "Verifique la numeración y los datos del destinatario antes de imprimir.",
        "skyfly.f3.carrierLabel": "Vector",
        "skyfly.f3.carrier": "Vector de demostración",
        "skyfly.f3.incotermsLabel": "Incoterms",
        "skyfly.f3.weight": "Peso · 0.00 KG",
        "skyfly.f3.volume": "Volumen · 0.00",
        "skyfly.f3.currency": "Moneda · USD",
        "skyfly.f3.total": "Total del documento",
        "skyfly.f4.tag": "Artículos y repuestos",
        "skyfly.f4.title": "Número de pieza, condiciones y número de serie",
        "skyfly.f4.desc": "Cada Número de Pieza tiene su propia identidad: categoría, marca, modelo, condición, número de serie, ubicación, garantía, peso, volumen y unidad de medida. Precios de compra y venta, listas de precios de proveedores, descuentos y los últimos 20 precios crean un historial completo.",
        "skyfly.f4.panel": "Artículo · PN-DEMO-001",
        "skyfly.f4.active": "Activo",
        "skyfly.f4.brandModel": "Marca de demostración · Modelo de demostración",
        "skyfly.f4.category": "Aviación",
        "skyfly.f4.condition": "Revisado",
        "skyfly.f4.conditionNew": "Nuevo",
        "skyfly.f4.serial": "Número de serie",
        "skyfly.f4.grossWeight": "Peso bruto",
        "skyfly.f4.volume": "Volumen",
        "skyfly.f4.purchase": "Compra",
        "skyfly.f4.listPrice": "Precio de lista",
        "skyfly.f4.sale": "Venta",
        "skyfly.f4.lastPrices": "Últimos 20 precios de compra y venta",
        "skyfly.f5.tag": "Datos maestros y documentos",
        "skyfly.f5.title": "Una única ficha para clientes, proveedores y documentos",
        "skyfly.f5.desc": "Un mismo registro puede ser de cliente, proveedor, ambos o técnico, con datos fiscales, domicilio social, condiciones de pago, banco, IVA, cuentas e información adicional. Y cada archivo encuentra un lugar en el archivo de documentos, con categorías, descripciones de texto enriquecido y archivos adjuntos en PDF.",
        "skyfly.f5.panel": "Ficha de datos maestros",
        "skyfly.f5.typeCustomer": "Cliente",
        "skyfly.f5.typeSupplier": "Proveedor",
        "skyfly.f5.company": "Empresa Demo S.R.L.",
        "skyfly.f5.vat": "Número de IVA",
        "skyfly.f5.taxCode": "Código de identificación fiscal",
        "skyfly.f5.website": "Sitio web",
        "skyfly.f5.archive": "Gestión de documentos",
        "skyfly.f6.tag": "Paneles y herramientas",
        "skyfly.f6.title": "Panel de control, calendario, recordatorio e importación",
        "skyfly.f6.desc": "El panel recopila documentos abiertos y organiza albaranes, presupuestos, pedidos y facturas en un calendario compartido. Los recordatorios vigilan los plazos, las importaciones aportan datos por módulo y las tablas de configuración mantienen Incoterms, condiciones, envíos y divisas a un clic.",
        "skyfly.f6.panel": "Diciembre 2026",
        "skyfly.f6.reminder": "Notas · Llamar al proveedor",
        "skyfly.f6.import": "Importar · Artículos",
        "skyfly.f6.tables": "Tablas · Incoterms · Condiciones · Monedas",
        "skyfly.f6.holiday": "Navidad",
        "skyfly.ops.eyebrow": "Escenarios operativos",
        "skyfly.ops.title": "Cómo cambia el trabajo, zona por zona.",
        "skyfly.ops.desc": "De las ventas a las compras, del almacén y de los documentos: cada oficina trabaja con los mismos datos, con sus propios permisos.",
        "skyfly.ops.tab1": "Ventas",
        "skyfly.ops.tab2": "Compras y almacén",
        "skyfly.ops.tab3": "Control e instrumentos",
        "skyfly.ops.before": "Antes",
        "skyfly.ops.after": "Después",
        "skyfly.ops.p1title": "Del presupuesto a la factura, sin volver a ingresar datos.",
        "skyfly.ops.p1desc": "Un presupuesto se convierte en pedido, el pedido en albarán de entrega y finalmente en factura, sin necesidad de copiar nunca los mismos datos. Las cantidades, los totales y los estados se actualizan a lo largo del camino, de modo que todas las oficinas miran la misma fotografía.",
        "skyfly.ops.p1before": "Presupuestos, pedidos y facturas en archivos y hojas de cálculo separados.",
        "skyfly.ops.p1after": "Un único flujo conectado con estados y totales compartidos.",
        "skyfly.ops.salesPanel": "Presupuesto → pedido → factura",
        "skyfly.ops.step1": "Presupuesto",
        "skyfly.ops.step2": "Pedido del cliente",
        "skyfly.ops.step3": "DDT",
        "skyfly.ops.step4": "Factura de venta",
        "skyfly.ops.stepDone": "Hecho",
        "skyfly.ops.stepActive": "En curso",
        "skyfly.ops.salesNote": "Los estados, totales y cantidades procesadas se comparten entre documentos.",
        "skyfly.ops.p2title": "Pedidos, movimientos de mercancías y stocks bajo control.",
        "skyfly.ops.p2desc": "Los pedidos de proveedores, los movimientos de mercancías y las fichas de artículos funcionan como una sola cadena: los datos del proveedor, las condiciones de envío, los Incoterms y la moneda siguen el pedido, los DDT rastrean el transporte y se vinculan a las facturas, mientras que cada artículo almacena pesos, volúmenes y precios.",
        "skyfly.ops.p2before": "Movimientos de mercancías en papel y precios actualizados manualmente.",
        "skyfly.ops.p2after": "Pedidos de proveedores, albaranes y facturas vinculados a los mismos artículos.",
        "skyfly.ops.gatePanel": "Flujo de documentos",
        "skyfly.ops.pass1": "Pedido → DDT → factura de compra",
        "skyfly.ops.pass2": "Cantidad cumplida trazada en cada línea",
        "skyfly.ops.gateNote": "Pesos, volúmenes e Incoterms viajan con cada documento.",
        "skyfly.ops.p3title": "Toda la actividad en un solo panel.",
        "skyfly.ops.p3desc": "Un único panel muestra DDT, presupuestos, pedidos y facturas abiertos y los coloca en un calendario. Notas y recordatorios destacan los plazos, mientras que el archivo documental y las herramientas de importación completan el back office con los mismos datos.",
        "skyfly.ops.p3before": "Plazos y documentos esparcidos entre correos electrónicos y carpetas.",
        "skyfly.ops.p3after": "Panel de control, calendario, recordatorios y archivo en un solo lugar.",
        "skyfly.ops.integrationPanel": "Herramientas conectadas",
        "skyfly.ops.nodeWeb": "Panel de control y calendario",
        "skyfly.ops.nodePos": "Gestión de documentos",
        "skyfly.ops.nodePartners": "Importación y tablas",
        "skyfly.ops.integrationNote": "Cada herramienta funciona con los mismos documentos y registros.",
        "skyfly.cta.eyebrow": "Perspectivas",
        "skyfly.cta.title": "¿Quieres saber más sobre SkyFly?",
        "skyfly.cta.desc": "SkyFly nació en Netcaring para el comercio internacional de repuestos aeronáuticos. Hablo de buena gana sobre arquitectura, módulos personalizados y opciones técnicas.",
        "skyfly.cta.btn1": "Contáctame",
        "skyfly.cta.btn2": "Volver al portafolio",
        "easywork.nav.overview": "Presentación",
        "easywork.nav.journey": "Flujo operativo",
        "easywork.nav.capabilities": "Arquitectura funcional",
        "easywork.nav.operations": "Escenarios operativos",
        "easywork.nav.flow": "Proceso de release",
        "easywork.nav.stack": "Infraestructura tecnológica",
        "easywork.nav.project": "Perspectivas",
        "easywork.nav.contact": "Contáctame",
        "easywork.nav.back": "Volver al portafolio",
        "easywork.hero.eyebrowRole": "Plataforma de gestión",
        "easywork.hero.title": "Del fichaje al release,<br class=\"hidden lg:block\"> todo en un solo sistema.",
        "easywork.hero.lead": "Órdenes, ticket, sesiones de trabajo, compras, activos, licitaciones y documentos, conectados en una única plataforma.",
        "easywork.hero.sub": "Easy Work es la plataforma de gestión que digitaliza los procesos de la empresa: horas y vacaciones, pedidos y WBS, tickets de desarrollo, pedidos de proveedores y clientes, activos, licitaciones y archivo documental — con un flujo controlado desde la solicitud hasta el release.",
        "easywork.hero.cta1": "Descubra cómo funciona",
        "easywork.hero.cta2": "Hablemos del proyecto",
        "easywork.hero.panelTitle": "Paneles de control",
        "easywork.hero.panelLive": "En vivo",
        "easywork.hero.statOpen": "Actividades abiertas",
        "easywork.hero.statDone": "Tareas completadas",
        "easywork.hero.statHours": "Horas registradas",
        "easywork.hero.statProjects": "Órdenes activas",
        "easywork.hero.statReleases": "Releases",
        "easywork.hero.statDeploys": "Despliegues",
        "easywork.hero.feedTitle": "Últimas actividades",
        "easywork.hero.feedUpdated": "Actualizado ahora",
        "easywork.hero.feed1": "Ticket #1106 · Feature · Ticket de prueba",
        "easywork.hero.feed2": "Sesión de trabajo · 9,00 h · Pedido demo",
        "easywork.hero.feed3": "Solicitud de vacaciones · Aprobado",
        "easywork.hero.feed4": "Release v3.4.3 · Desplegada",
        "easywork.hero.projectTitle": "Pedido · Demo",
        "easywork.hero.projectStatus": "En curso",
        "easywork.hero.projectProgress": "Progreso",
        "easywork.hero.projectHours": "Horas proporcionadas",
        "easywork.hero.projectBudget": "Presupuesto",
        "easywork.hero.trust": "Utilizado por <a href=\"https://www.netcaring.it/\" target=\"_blank\" rel=\"noopener noreferrer\" class=\"font-medium text-primary underline underline-offset-2 transition-opacity hover:opacity-70\">Netcaring</a>.",
        "easywork.intro.eyebrow": "Flujo operativo",
        "easywork.intro.title": "Del fichaje al release.",
        "easywork.intro.desc": "Easy Work conecta personas, pedidos, tickets y releases: cada hora registrada alimenta un pedido, cada ticket conecta branch y pull request, y cada release sigue el mismo camino controlado.",
        "easywork.intro.watch": "Ver el flujo",
        "easywork.intro.stop": "Detener el flujo",
        "easywork.flow.panel": "Easy Work · flujo de un extremo a otro",
        "easywork.flow.live": "Datos vinculados",
        "easywork.flow.s1title": "Gente",
        "easywork.flow.s1sub": "Fichajes, festivos y turnos",
        "easywork.flow.s2title": "Órdenes",
        "easywork.flow.s2sub": "EDT, presupuesto, horas y avances",
        "easywork.flow.s3title": "Actividad",
        "easywork.flow.s3sub": "Solicitudes, sesiones, relaciones públicas y release",
        "easywork.flow.s4title": "Release",
        "easywork.flow.s4sub": "Release versionado, deploy controlado",
        "easywork.flow.note": "Los datos fluyen sin reingresos: los fichajes alimentan los pedidos, el ticket conecta branch y pull request, el release rastrea lo que está en línea.",
        "easywork.cap.eyebrow": "Arquitectura funcional",
        "easywork.cap.title": "Todo el flujo de negocio, en un único sistema.",
        "easywork.cap.desc": "Módulos verticales que comparten las mismas personas, pedidos y documentos: los fichajes alimentan los pedidos, el código de conexión ticket y release, los pedidos y los activos permanecen conectados.",
        "easywork.f1.tag": "Asistencia y turnos",
        "easywork.f1.title": "Fichajes, solicitudes de vacaciones y turnos",
        "easywork.f1.desc": "Asistencia, actividades externas y resumen diario conviven en una única vista, junto con festivos, permisos, turnos y festivos. Cada hora pertenece al empleado adecuado y cada solicitud sigue un camino de aprobación claro, mientras el registro recopila los turnos, enfermedades y datos de todos.",
        "easywork.f1.panel": "Estampaciones",
        "easywork.f1.today": "Hoy",
        "easywork.f1.causeLabel": "Causal",
        "easywork.f1.startLabel": "Inicio de turno",
        "easywork.f1.endLabel": "Fin del turno",
        "easywork.f1.colDescription": "Descripción",
        "easywork.f1.colTime": "Hora de fichaje",
        "easywork.f1.done": "Turno de hoy ya registrado (entrada y salida).",
        "easywork.f1.clock": "Estampilla",
        "easywork.f1.clocked": "Sellado",
        "easywork.f2.tag": "Órdenes y EDT",
        "easywork.f2.title": "Pedidos, WBS y progreso económico",
        "easywork.f2.desc": "Cada pedido reúne en una única vista responsable, tiempos, horas, presupuesto y avance. El trabajo se organiza en fases sencillas que mantienen actualizados fechas, costes y estado, mientras que documentos, releases y archivos adjuntos permanecen siempre a mano.",
        "easywork.f2.panel": "Orden de demostración",
        "easywork.f2.status": "En curso",
        "easywork.f2.progress": "Adelanto",
        "easywork.f2.estimated": "Horas estimadas",
        "easywork.f2.delivered": "Horas proporcionadas",
        "easywork.f2.budget": "Presupuesto",
        "easywork.f2.wbs1": "MAN · Demostración de mantenimiento",
        "easywork.f2.wbsDone": "Finalizado",
        "easywork.f2.repo": "Repositorios",
        "easywork.f2.release": "Versión v3.4.3",
        "easywork.f3.tag": "Actividades y desarrollo",
        "easywork.f3.title": "Ticket vinculado al código y release",
        "easywork.f3.desc": "Cada actividad nace de una petición clara y permanece vinculada a cliente, pedido y responsable durante todo el recorrido. Desde el panel de Desarrollo se pasa sin interrupciones a repositorios, releases y pull request, mientras las sesiones de trabajo registran horas, kilómetros y técnico.",
        "easywork.f3.panel": "Actividad #1106 · Característica",
        "easywork.f3.status": "Prueba ticket",
        "easywork.f3.project": "Oficinista",
        "easywork.f3.wbs": "EDT",
        "easywork.f3.tech": "Técnico",
        "easywork.f3.techValue": "Usuario de demostración",
        "easywork.f3.devTitle": "Desarrollo",
        "easywork.f3.toRelease": "Por publicar",
        "easywork.f3.repo": "Repositorios",
        "easywork.f3.release": "Liberar",
        "easywork.f3.pr": "Solicitudes de extracción",
        "easywork.f3.session": "Sesiones de trabajo",
        "easywork.f3.sessions": "2 sesiones",
        "easywork.f4.tag": "Compras y ventas",
        "easywork.f4.title": "Pedidos de proveedores y clientes bajo control",
        "easywork.f4.desc": "Los pedidos de proveedores y los pedidos de clientes siguen el mismo hilo: desde la solicitud de compra hasta el envío, pasando por líneas, IVA, totales y cantidades servidas. El pedido de proveedor conserva condiciones y anexos de la oferta, mientras que el pedido de cliente añade costes, margen y recargo para mostrar de inmediato la rentabilidad.",
        "easywork.f4.panel": "Orden de compra #9",
        "easywork.f4.orderStatus": "Borrador",
        "easywork.f4.orderStatusDone": "Terminado",
        "easywork.f4.supplierLabel": "Proveedor",
        "easywork.f4.supplier": "Proveedor Demo S.R.L.",
        "easywork.f4.projectLabel": "Oficinista",
        "easywork.f4.projectValue": "Orden de demostración",
        "easywork.f4.sent": "Pedido enviado",
        "easywork.f4.subtotal": "Imponible",
        "easywork.f4.vatValue": "TINA",
        "easywork.f4.total": "Total del documento",
        "easywork.f4.margin": "Pedido del cliente · Margen 100,00% · Margen 0,00%",
        "easywork.f5.tag": "Bienes, licitaciones y documentos",
        "easywork.f5.title": "Equipamiento, licitaciones y archivo documental",
        "easywork.f5.desc": "Los equipos, avisos y documentos tienen cada uno su propio espacio pero permanecen conectados entre sí. Los activos siguen número de serie, ubicación, cliente y técnico asignado; los avisos recogen la estación de contratación, fechas, importes y contactos; el archivo organiza los archivos por categoría, con descripciones y fechas límite siempre a mano.",
        "easywork.f5.panel": "Activo · Mantenimiento de demostración",
        "easywork.f5.docs": "22 documentos",
        "easywork.f5.serial": "Estudiante de primer año",
        "easywork.f5.client": "Cliente",
        "easywork.f5.site": "Sitio",
        "easywork.f5.tech": "Técnico",
        "easywork.f5.clientValue": "Cliente de demostración",
        "easywork.f5.siteValue": "Sede de demostración",
        "easywork.f5.techValue": "Técnico de demostración",
        "easywork.f5.tender": "Anuncio · Concurso de demostración",
        "easywork.f5.awarded": "Premiado",
        "easywork.f5.archive": "Gestión de documentos",
        "easywork.f5.groups": "3 grupos",
        "easywork.f6.tag": "Paneles e integraciones",
        "easywork.f6.title": "Un panel, herramientas conectadas y multiinstancia",
        "easywork.f6.desc": "El panel ofrece una lectura de un vistazo de lo que está abierto, mientras que ticket, branch, pull request y release mantienen cada actividad actualizada paso a paso. Cada cliente también puede activar módulos y configuraciones de forma independiente, sin tener que reconstruir la plataforma.",
        "easywork.f6.panel": "Contadores de actividad",
        "easywork.f6.open": "Abierto",
        "easywork.f6.inProgress": "Tomado a cargo",
        "easywork.f6.done": "Completo",
        "easywork.f6.test": "Prueba",
        "easywork.f6.easywork": "Easy Work → ticket",
        "easywork.f6.gitea": "Ticket → branch y PR",
        "easywork.f6.jenkins": "Controles → construir y deploy",
        "easywork.f6.manifest": "Configuración de instancia · módulos, configuraciones, permisos",
        "easywork.ops.eyebrow": "Escenarios operativos",
        "easywork.ops.title": "Cómo cambia el trabajo, zona por zona.",
        "easywork.ops.desc": "De las personas a los pedidos, de los tickets a los pedidos y hasta los releases: cada área comparte los mismos datos y alimenta el siguiente paso.",
        "easywork.ops.tab1": "Personas y presencias",
        "easywork.ops.tab2": "Órdenes y actividades",
        "easywork.ops.tab3": "Compras y activos",
        "easywork.ops.before": "Antes",
        "easywork.ops.after": "Después",
        "easywork.ops.p1title": "Horarios y festivos, sin hojas de cálculo.",
        "easywork.ops.p1desc": "Fichajes, actividades externas y resumen diario se recogen en una única vista, junto con vacaciones, permisos, turnos y festivos. Cada hora queda vinculada al técnico de referencia y puede alimentar directamente las sesiones de pedido.",
        "easywork.ops.p1before": "Horas, días festivos y turnos rastreados en archivos separados.",
        "easywork.ops.p1after": "Un único flujo desde el fichaje hasta la orden de horas.",
        "easywork.ops.salesPanel": "Estampación → pedido",
        "easywork.ops.step1": "Entrada",
        "easywork.ops.step2": "Resumen diario",
        "easywork.ops.step3": "Solicitud de vacaciones",
        "easywork.ops.step4": "Horario de ventas",
        "easywork.ops.stepDone": "Hecho",
        "easywork.ops.stepActive": "En curso",
        "easywork.ops.salesNote": "Cada hora registrada se puede vincular a una sesión de trabajo y a un ticket.",
        "easywork.ops.p2title": "De ticket a pull request.",
        "easywork.ops.p2desc": "Cada actividad reúne en un único punto cliente, pedido, responsable y solicitud, con estado y descripción siempre actualizados. El panel de Desarrollo conecta repositorios, releases y pull request, mientras las sesiones de trabajo registran horas y kilómetros.",
        "easywork.ops.p2before": "Ticket, branch y release se trazan por separado.",
        "easywork.ops.p2after": "Una sola actividad conecta código, horas y release.",
        "easywork.ops.gatePanel": "Flujo de actividad",
        "easywork.ops.pass1": "Ticket → branch → PR → release",
        "easywork.ops.pass2": "Horas y sesiones trazadas en ticket",
        "easywork.ops.gateNote": "Branch y release mantienen el ticket alineado con el trabajo realizado.",
        "easywork.ops.p3title": "Pedidos, activos y licitaciones en un mismo sistema.",
        "easywork.ops.p3desc": "Los pedidos de proveedores y clientes se conectan directamente con los pedidos y la WBS, por lo que los costos y las cantidades permanecen bajo control. En un mismo entorno conviven activos con oficinas y documentos, licitaciones con fechas, contactos e importes, y un archivo organizado por categorías con los plazos pertinentes.",
        "easywork.ops.p3before": "Pedidos, equipos y documentos de licitación en carpetas separadas.",
        "easywork.ops.p3after": "Una fuente única de proveedores, activos y licitaciones.",
        "easywork.ops.integrationPanel": "Áreas conectadas",
        "easywork.ops.nodeWeb": "Adquisiciones",
        "easywork.ops.nodePos": "Bienes y documentos",
        "easywork.ops.nodePartners": "Avisos y pedidos",
        "easywork.ops.integrationNote": "Cada área actualiza los mismos pedidos, contactos y documentos.",
        "easywork.devops.eyebrow": "Proceso de release",
        "easywork.devops.title": "Del ticket al release, de forma repetible.",
        "easywork.devops.desc": "Cada cambio sigue el mismo camino: ticket, branch, revisión, controles, versión y release controlado. Cada paso es rastreable y reversible.",
        "easywork.devops.p1title": "Desarrollo y release",
        "easywork.devops.p1": "Cada cambio nace de un ticket en Easy Work, se convierte en un branch y una pull request y se integra tras la revisión. Un release agrupa los cambios bajo una única versión y actualiza el changelog.",
        "easywork.devops.p2title": "Deploy y rollback",
        "easywork.devops.p2": "El deploy promueve una versión al entorno de forma repetible. El rollback vuelve a la versión anterior, con log y estado siempre disponibles.",
        "easywork.devops.p3title": "Configuración y datos",
        "easywork.devops.p3": "La configuración permanece separada de la aplicación y se conservan los datos persistentes. Los cambios en la base de datos se versionan paso a paso, por lo que las actualizaciones son predecibles y verificables.",
        "easywork.stack.eyebrow": "Infraestructura tecnológica",
        "easywork.stack.title": "Tecnologías consolidadas, capa a capa.",
        "easywork.stack.desc": "Desde la base de datos hasta el back office: cada nivel de Easy Work se basa en tecnologías probadas y documentadas.",
        "easywork.stack.catBackend": "Backend y datos",
        "easywork.stack.roleEloquent": "Modelos y acceso a datos",
        "easywork.stack.rolePhp": "Idioma del servidor",
        "easywork.stack.roleMysql": "Base de datos relacional",
        "easywork.stack.roleApache": "Servidores web",
        "easywork.stack.catFrontend": "Interfaz e interfaces",
        "easywork.stack.roleBootstrap": "Componentes de la interfaz",
        "easywork.stack.roleJquery": "DOM y Ajax",
        "easywork.stack.roleDatatables": "Mesas interactivas",
        "easywork.stack.roleCalendar": "Turnos y planificación",
        "easywork.stack.catDelivery": "Release y contenedores",
        "easywork.stack.roleDocker": "Contenedores y tiempos de ejecución",
        "easywork.stack.roleJenkins": "Construcción de canalización y deploy",
        "easywork.stack.roleGitea": "Repositorio y pull request",
        "easywork.stack.roleGitops": "Implementar marcado",
        "easywork.stack.catSecurity": "Seguridad y calidad",
        "easywork.stack.roleOauth": "Acceso con proveedor",
        "easywork.stack.roleOpenapi": "API REST documentadas",
        "easywork.stack.roleCsfixer": "Estilo de código",
        "easywork.stack.roleCodeql": "Análisis estático JS",
        "easywork.cta.eyebrow": "Perspectivas",
        "easywork.cta.title": "¿Quieres saber más sobre Easy Work?",
        "easywork.cta.desc": "Easy Work es la plataforma de gestión: pedidos, tickets, fichajes, compras, activos, licitaciones y un flujo de release controlado en un único sistema. Podemos hablar de arquitectura, módulos personalizados y decisiones técnicas.",
        "easywork.cta.btn1": "Contáctame",
        "easywork.cta.btn2": "Volver al portafolio",
        "kairos.nav.overview": "Presentación",
        "kairos.nav.journey": "Flujo operativo",
        "kairos.nav.tour": "Escenarios operativos",
        "kairos.nav.delivery": "Proyecto ejecutivo",
        "kairos.nav.stack": "Infraestructura tecnológica",
        "kairos.nav.project": "Perspectivas",
        "kairos.nav.contact": "Contáctame",
        "kairos.nav.back": "Volver al portafolio",
        "kairos.hero.eyebrowRole": "Sitio corporativo, privacidad e identidad documental",
        "kairos.hero.title": "Un sitio corporativo con<br class=\"hidden lg:block\"> la precisión de un sistema.",
        "kairos.hero.lead": "Un sitio que acompaña al visitante con una sola voz, desde la primera mirada hasta el contacto.",
        "kairos.hero.sub": "Kairos Tech Lab diseña sistemas informáticos y soluciones de inteligencia artificial para el mundo de las finanzas, la administración pública y los principales actores del sector tecnológico. Creé su presencia digital: un sitio de WordPress personalizado con navegación de una sola página y formulario de contacto y una política de privacidad dedicada.",
        "kairos.hero.cta1": "Descubra cómo funciona",
        "kairos.hero.cta2": "Hablemos del proyecto",
        "kairos.hero.panelTitle": "Sitio web",
        "kairos.hero.panelLive": "En línea",
        "kairos.hero.statSections": "Secciones",
        "kairos.hero.statLegal": "Páginas legales",
        "kairos.hero.statPdf": "Páginas PDF",
        "kairos.hero.structureTitle": "Estructura de la página",
        "kairos.hero.structureNote": "Una página, cinco anclas",
        "kairos.hero.row1": "Hero · promesa, sectores y llamada a la acción",
        "kairos.hero.row1tag": "Apertura",
        "kairos.hero.row2": "Quiénes somos · historia, enfoque y equipo",
        "kairos.hero.row2tag": "Confianza",
        "kairos.hero.row3": "Servicios · cuatro áreas y habilidades financieras",
        "kairos.hero.row3tag": "Oferta",
        "kairos.hero.row4": "Misión · posicionamiento y horizontes",
        "kairos.hero.row4tag": "Visión",
        "kairos.hero.row5": "Contactos · formulario, privacidad y consentimiento",
        "kairos.hero.row5tag": "Contacto",
        "kairos.hero.privacyTitle": "Privacidad y consentimiento",
        "kairos.hero.privacy1": "Recopilación de datos",
        "kairos.hero.privacy2": "Protección",
        "kairos.hero.privacy3": "Transparencia",
        "kairos.hero.privacy4": "Documentación",
        "kairos.hero.privacyCookie": "Consentimiento de cookies",
        "kairos.hero.docTitle": "Membrete",
        "kairos.hero.trust": "Utilizado por <a href=\"https://kairostechlab.it/\" target=\"_blank\" rel=\"noopener noreferrer\" class=\"font-medium text-primary underline underline-offset-2 transition-opacity hover:opacity-70\">Kairos Tech Lab</a>.",
        "kairos.intro.eyebrow": "Flujo operativo",
        "kairos.intro.title": "Desde el primer scroll hasta la solicitud de contacto.",
        "kairos.intro.desc": "Cada sección del sitio tiene una tarea específica: atraer la atención, generar confianza, demostrar competencia y simplificar el contacto.",
        "kairos.intro.watch": "Ver el flujo",
        "kairos.intro.stop": "Detener el flujo",
        "kairos.flow.panel": "Kairos Tech Lab · ruta del visitante",
        "kairos.flow.live": "Flujo de una página",
        "kairos.flow.s1title": "Héroe",
        "kairos.flow.s1sub": "Promesa, sectores y dos llamados a la acción",
        "kairos.flow.s2title": "Quienes somos",
        "kairos.flow.s2sub": "Equipo, competencia y fiabilidad",
        "kairos.flow.s3title": "Servicios",
        "kairos.flow.s3sub": "Cuatro áreas y habilidades financieras",
        "kairos.flow.s4title": "Misión y contactos",
        "kairos.flow.s4sub": "Posicionamiento, forma y privacidad",
        "kairos.flow.note": "El sitio acompaña al visitante desde la promesa inicial hasta la solicitud de contacto, manteniendo siempre a mano la política de privacidad, el consentimiento de cookies y el documento ISO 27001.",
        "kairos.cap.eyebrow": "Proyectos y servicios",
        "kairos.cap.title": "De la infraestructura a la inteligencia: todo bajo un mismo techo.",
        "kairos.cap.desc": "Cuatro áreas de oferta descritas con tarjetas claras, íconos dedicados y lenguaje concreto, con habilidades verticales en ALD, informes de supervisión y finanzas.",
        "kairos.f1.tag": "IA y finanzas",
        "kairos.f1.title": "IA para finanzas",
        "kairos.f1.desc": "Modelos predictivos y algoritmos especializados para gestión de riesgos, calificación crediticia, detección de fraude y apoyo a decisiones de inversión.",
        "kairos.f2.tag": "Sistemas de TI",
        "kairos.f2.title": "Diseño e integración de sistemas TI",
        "kairos.f2.desc": "Arquitecturas sólidas y escalables, diseñadas para integrar de forma nativa componentes de inteligencia artificial sin alterar los sistemas existentes.",
        "kairos.f3.tag": "Consultante",
        "kairos.f3.title": "Consultoría especializada",
        "kairos.f3.desc": "Soporte directo a los equipos técnicos y comerciales para definir estrategias realistas, medibles y consistentes impulsadas por IA con el marco regulatorio.",
        "kairos.f4.tag": "Sector público",
        "kairos.f4.title": "Soluciones para la Administración Pública",
        "kairos.f4.desc": "Sistemas diseñados para digitalizar procesos administrativos complejos, con especial atención a la seguridad, la trazabilidad y la transparencia.",
        "kairos.f1.k1": "Riesgo",
        "kairos.f1.k2": "Calificación crediticia",
        "kairos.f1.k3": "Antifraude",
        "kairos.f2.k1": "Arquitecturas",
        "kairos.f2.k2": "Integración",
        "kairos.f2.k3": "Componentes de IA",
        "kairos.f3.k1": "Estrategia",
        "kairos.f3.k2": "Apoyo",
        "kairos.f3.k3": "Cumplimiento",
        "kairos.f4.k1": "Procesos",
        "kairos.f4.k2": "Seguridad",
        "kairos.f4.k3": "Transparencia",
        "kairos.fin.eyebrow": "Área de finanzas",
        "kairos.fin.title": "Habilidades presentes en la empresa.",
        "kairos.fin.desc": "Tres ámbitos conectados entre sí: lucha contra el blanqueo de capitales, informes de supervisión y finanzas. Cada habilidad alimenta a la siguiente, desde el análisis hasta la integración y el mantenimiento.",
        "kairos.fin.c1title": "Antilavado de dinero",
        "kairos.fin.c1a": "Análisis de sistemas contra el blanqueo de capitales.",
        "kairos.fin.c1b": "Desarrollo, integración y mantenimiento de sistemas ALD bancarios.",
        "kairos.fin.c2title": "Informes de supervisión",
        "kairos.fin.c2a": "Análisis regulatorio para informes de supervisión.",
        "kairos.fin.c2b": "Desarrollo, integración y mantenimiento de sistemas de reporting.",
        "kairos.fin.c3title": "Finanzas y derivados",
        "kairos.fin.c3a": "Análisis de sistemas financieros.",
        "kairos.fin.c3b": "Gestión de derivados.",
        "kairos.fin.c3c": "Desarrollo, integración y mantenimiento de sistemas en el sector financiero.",
        "kairos.mission.eyebrow": "La misión",
        "kairos.mission.title": "Hacer de la inteligencia artificial una herramienta de precisión, no una tendencia.",
        "kairos.mission.lead": "Nuestra misión es apoyar a las organizaciones más exigentes, empezando por el sector financiero, en la transformación de sistemas TI complejos en infraestructuras inteligentes, seguras y verdaderamente útiles para los tomadores de decisiones.",
        "kairos.mission.p1label": "Finanzas",
        "kairos.mission.p1title": "Nuestro punto de partida",
        "kairos.mission.p1desc": "Apoyamos a bancos, administradores de activos y empresas financieras con soluciones de inteligencia artificial diseñadas para riesgos, cumplimiento, comercio y presentación de informes, donde cada error tiene un costo y cada segundo genera valor.",
        "kairos.mission.p2label": "Administración Pública",
        "kairos.mission.p2title": "El siguiente paso",
        "kairos.mission.p2desc": "Queremos traer la misma capacidad de integración entre sistemas heredados e inteligencia artificial a la Autoridad Palestina, para procesos más transparentes, eficientes y de servicio a los ciudadanos.",
        "kairos.mission.p3label": "Líderes de TI",
        "kairos.mission.p3title": "Nuestro horizonte",
        "kairos.mission.p3desc": "Nos encanta convertirnos en socios tecnológicos de los principales actores del mercado de TI, aportando habilidades verticales y capacidades de ejecución a proyectos de alta complejidad.",
        "kairos.mission.servicesTitle": "Nuestros servicios",
        "kairos.mission.s1": "Diseño e integración de sistemas TI",
        "kairos.mission.s2": "Consultoría especializada",
        "kairos.mission.s3": "IA para finanzas",
        "kairos.mission.s4": "Soluciones para megafonía y empresas privadas",
        "kairos.tour.eyebrow": "Escenarios operativos",
        "kairos.tour.badge": "Pantallas adaptadas",
        "kairos.tour.title": "El sitio, pantalla a pantalla.",
        "kairos.tour.desc": "Una selección de páginas Kairos Tech Lab, reconstruidas en HTML y CSS en vivo con el mismo lenguaje visual: detalles en blanco, azul medianoche y azul claro. No hay capturas de pantalla originales: todo se dibuja en el navegador.",
        "kairos.tour.s1title": "Hogar",
        "kairos.tour.s1desc": "Promesa inicial, sectores de referencia, dos llamados a la acción y el primer bloque Quiénes somos sobre fondo azul medianoche.",
        "kairos.tour.s2title": "Quienes somos",
        "kairos.tour.s2desc": "La historia detrás del nombre, el enfoque del problema del cliente y tres mosaicos visuales: equipo, método y código.",
        "kairos.tour.s3title": "Proyectos y servicios",
        "kairos.tour.s3desc": "Las cuatro áreas de oferta en una clara cuadrícula 2×2: IA para finanzas, sistemas TI, consultoría especializada y administración pública.",
        "kairos.tour.s5title": "La misión",
        "kairos.tour.s5desc": "El bloque de misión en azul medianoche con las columnas Finanzas, Administración Pública y Leader IT, además de la sección Nuestros Servicios.",
        "kairos.tour.s6title": "Contactos",
        "kairos.tour.s6desc": "Datos de la empresa y formulario de contacto azul medianoche con nombre, correo electrónico, asunto, mensaje y botón de enviar.",
        "kairos.tour.s7title": "Política de privacidad",
        "kairos.tour.s7desc": "La página de privacidad dedicada: banda azul medianoche, cuatro secciones numeradas y botón para descargar el PDF ISO 27001.",
        "kairos.menu.eyebrow": "Mapa del sitio",
        "kairos.menu.badge": "Una página + páginas legales",
        "kairos.menu.title": "Todo el sitio, de un vistazo.",
        "kairos.menu.desc": "Desde el héroe hasta el pie de página, pasando por las páginas legales y el documento ISO 27001: cada contenido tiene un lugar específico.",
        "kairos.menu.g1title": "Encabezamiento",
        "kairos.menu.g1desc": "Identidad y navegación siempre a un clic de distancia.",
        "kairos.menu.i1": "Logotipo y marca denominativa",
        "kairos.menu.i2": "Navegación de una página",
        "kairos.menu.i3": "Cabecera fija",
        "kairos.menu.i4": "Menú móvil",
        "kairos.menu.g2title": "Héroe",
        "kairos.menu.g2desc": "La promesa inicial, los sectores y los botones de conversión.",
        "kairos.menu.i5": "Etiqueta de cejas",
        "kairos.menu.i6": "Título",
        "kairos.menu.i7": "Texto introductorio",
        "kairos.menu.i8": "CTA Descubre las soluciones",
        "kairos.menu.i9": "CTA Habla con nosotros",
        "kairos.menu.i10": "Marcas denominativas y eslóganes",
        "kairos.menu.g3title": "Quienes somos",
        "kairos.menu.g3desc": "La historia detrás del nombre del equipo y su forma de trabajar.",
        "kairos.menu.i11": "Título de la sección",
        "kairos.menu.i12": "Texto en dos columnas",
        "kairos.menu.i13": "Tres mosaicos visuales",
        "kairos.menu.i14": "Cerrando el método",
        "kairos.menu.g4title": "Proyectos y servicios",
        "kairos.menu.g4desc": "Las cuatro áreas de oferta y el diagrama de habilidades financieras.",
        "kairos.menu.i15": "IA para finanzas",
        "kairos.menu.i16": "Diseño e integración de sistemas TI",
        "kairos.menu.i17": "Consultoría especializada",
        "kairos.menu.i18": "Soluciones para la megafonía",
        "kairos.menu.i19": "Área de finanzas",
        "kairos.menu.i20": "AML / SDV / Habilidades financieras",
        "kairos.menu.g5title": "La misión",
        "kairos.menu.g5desc": "El posicionamiento y sectores hacia los que se dirige la empresa.",
        "kairos.menu.i21": "Declaración de misión",
        "kairos.menu.i22": "Columna de finanzas",
        "kairos.menu.i23": "Columna de Administración Pública",
        "kairos.menu.i24": "Columna de líder de TI",
        "kairos.menu.i25": "Sección Nuestros Servicios",
        "kairos.menu.g6title": "Contactos",
        "kairos.menu.g6desc": "Datos de la empresa y formulario para enviar un mensaje.",
        "kairos.menu.i26": "Título de la sección",
        "kairos.menu.i27": "Domicilio social",
        "kairos.menu.i28": "Oficinas operativas",
        "kairos.menu.i29": "Número de IVA y correo electrónico",
        "kairos.menu.i30": "Campos de formulario",
        "kairos.menu.i31": "Botón Enviar",
        "kairos.menu.g7title": "Privacidad y cookies",
        "kairos.menu.g7desc": "Información RGPD, gestión de consentimientos y documento ISO 27001.",
        "kairos.menu.i32": "Política de Privacidad en cuatro puntos",
        "kairos.menu.i33": "ISO 27001 Descargar PDF",
        "kairos.menu.i34": "Banner de consentimiento de cookies",
        "kairos.menu.i35": "Enlace a la política de cookies",
        "kairos.menu.i36": "Enlace Términos y servicios",
        "kairos.menu.g8title": "Pie de página y documento",
        "kairos.menu.g8desc": "Cierre de marca, enlaces legales y membrete.",
        "kairos.menu.i37": "Marcas denominativas y eslóganes",
        "kairos.menu.i38": "Enlaces legales",
        "kairos.menu.i39": "Línea de derechos de autor",
        "kairos.menu.i40": "Plantilla de membrete ISO 27001",
        "kairos.doc.eyebrow": "Documento y membrete",
        "kairos.doc.badge": "ISO/CEI 27001:2022",
        "kairos.doc.title": "La política ISO 27001, en papel membretado.",
        "kairos.doc.desc": "El membrete se diseñó en conjunto con el sitio: logotipo y eslogan en la parte superior izquierda, marca en la derecha, cuerpo del documento legible, línea de cierre y datos de la empresa en el pie de página. El PDF completo se puede descargar desde la página de Privacidad.",
        "kairos.doc.c1tag": "Identidad",
        "kairos.doc.c2tag": "Disposición",
        "kairos.doc.c3tag": "Datos de la empresa",
        "kairos.doc.c1m1": "Marca denominativa + eslogan",
        "kairos.doc.c1m2": "Marca y márgenes",
        "kairos.doc.c2m1": "Títulos de sección",
        "kairos.doc.c2m2": "Párrafos",
        "kairos.doc.c2m3": "Liza",
        "kairos.doc.c3m1": "Nombre de empresa",
        "kairos.doc.c3m2": "IVA no",
        "kairos.doc.c3m3": "Ubicaciones",
        "kairos.doc.c3m3v": "Roma · Nápoles",
        "kairos.doc.c3m3d": "Domicilio social en Roma, sede operativa en Nápoles",
        "kairos.doc.c1title": "Encabezamiento",
        "kairos.doc.c1desc": "Marca denominativa Kairos Tech Lab con el lema \"Codificar una nueva forma\" a la izquierda, marca gráfica a la derecha, márgenes amplios y alineación limpia.",
        "kairos.doc.c2title": "Cuerpo del documento",
        "kairos.doc.c2desc": "Texto de una sola columna con encabezados de sección en mayúsculas, jerarquía clara entre párrafos y listas e incluso espaciado en las seis páginas.",
        "kairos.doc.c3title": "Pie de página legal",
        "kairos.doc.c3desc": "Línea delgada de ancho completo con datos de la empresa y ubicaciones en dos líneas: Kairos Tech Lab Srl, número de IVA, sitio, Roma y Nápoles.",
        "kairos.doc.pdf": "Abrir el PDF completo",
        "kairos.doc.note": "Documento público · 6 páginas",
        "kairos.doc.tab1": "Página 1",
        "kairos.doc.tab2": "Página 6",
        "kairos.stack.eyebrow": "Infraestructura tecnológica",
        "kairos.stack.title": "Tecnologías consolidadas, capa a capa.",
        "kairos.stack.desc": "Desde el CMS hasta los complementos y formularios de privacidad: cada nivel del sitio Kairos Tech Lab se basa en herramientas consolidadas y documentadas.",
        "kairos.stack.catPlatform": "Plataforma",
        "kairos.stack.roleWordpress": "Gestión de contenidos",
        "kairos.stack.catTheme": "Interfaz",
        "kairos.stack.roleTheme": "Diseño y estilo a medida",
        "kairos.stack.roleGutenberg": "Editor de bloques",
        "kairos.stack.roleJost": "Tipografía",
        "kairos.stack.roleSwiper": "Controles deslizantes y transiciones",
        "kairos.stack.roleOnepage": "Navegación ancla",
        "kairos.stack.roleResponsive": "Diseño adaptativo",
        "kairos.stack.catPlugins": "Privacidad y documentos",
        "kairos.stack.roleWpforms": "Formulario de contacto",
        "kairos.stack.roleComplianz": "Consentimiento de cookies",
        "kairos.stack.rolePrivacy": "Página dedicada",
        "kairos.stack.roleBeyondseo": "SEO y datos estructurados",
        "kairos.stack.roleIso": "Documento y membrete",
        "kairos.sec.eyebrow": "Proyecto ejecutivo",
        "kairos.sec.title": "WordPress, hecho a medida.",
        "kairos.sec.desc": "El sitio está construido en WordPress con un tema personalizado, tipografía Jost, navegación de una sola página y secciones diseñadas a medida. Privacidad, cookies y documento PDF completan la experiencia.",
        "kairos.sec.s1title": "Sitio de WordPress de una sola página",
        "kairos.sec.s1desc": "El sitio se basa en una única página de desplazamiento, donde cada sección acompaña naturalmente a la siguiente. El encabezado fijo y el menú flotante hacen que la navegación sea inmediata, mientras que la tipografía y los colores permanecen consistentes de principio a fin.",
        "kairos.sec.s2title": "Privacidad y consentimiento",
        "kairos.sec.s2desc": "La privacidad y el consentimiento son parte del proyecto, no son un añadido: la información clara explica cómo se procesan los datos, las preferencias de cookies se pueden gestionar en cualquier momento y el documento ISO 27001 está a solo un clic de distancia.",
        "kairos.sec.s3title": "Identidad y membrete",
        "kairos.sec.s3desc": "La web y el papel hablan el mismo idioma: el logotipo, la paleta y el tono de voz se transmiten en el membrete de la política ISO/IEC 27001, donde el encabezado, el texto y los datos de la empresa siguen un diseño limpio y legible.",
        "kairos.sec.stackTitle": "Construido en WordPress, diseñado para Kairos Tech Lab",
        "kairos.sec.stackDesc": "Tema personalizado de WordPress con tipografía Jost, anclajes de una sola página, diseño responsivo, formulario de contacto, consentimiento de cookies, página de privacidad dedicada y PDF ISO/IEC 27001 descargable. El membrete comparte el logo, la paleta y la voz tipográfica con el sitio.",
        "kairos.sec.link": "Hablemos del proyecto",
        "kairos.cta.eyebrow": "Perspectivas",
        "kairos.cta.title": "¿Quieres ver el sitio o hablar sobre él?",
        "kairos.cta.desc": "Kairos Tech Lab es un sitio corporativo con un diseño de una sola página, una página de privacidad dedicada, consentimiento de cookies y membrete para la política ISO/IEC 27001. Me complace proporcionar diseño, creación de WordPress y diseño de documentos.",
        "kairos.cta.btn1": "Contáctame",
        "kairos.cta.btn2": "Volver al portafolio",
        "esgate.nav.overview": "Presentación",
        "esgate.nav.journey": "Flujo operativo",
        "esgate.nav.capabilities": "Arquitectura funcional",
        "esgate.nav.method": "Escenarios operativos",
        "esgate.nav.stack": "Infraestructura tecnológica",
        "esgate.nav.project": "Perspectivas",
        "esgate.nav.contact": "Contáctame",
        "esgate.nav.back": "Volver al portafolio",
        "esgate.hero.eyebrowRole": "Motor de reglas ESG versionado",
        "esgate.hero.title": "Valoración ESG,<br class=\"hidden lg:block\"> creada como un motor de reglas.",
        "esgate.hero.lead": "Reglas versionadas, fórmulas paramétricas e instantáneas inmutables: del perfil de la empresa a un expediente técnico verificable.",
        "esgate.hero.sub": "ESGATE perfila la empresa, selecciona los KPI ESG aplicables, califica las evidencias de soporte y produce un informe descargable y reproducible. No es una certificación, una calificación pública ni un sustituto de los informes ESRS/CSRD: cada resultado declara sus propias limitaciones.",
        "esgate.hero.cta1": "Descubra cómo funciona",
        "esgate.hero.cta2": "Hablemos del proyecto",
        "esgate.hero.trust": "Utilizado por <a href=\"https://www.netcaring.it/\" target=\"_blank\" rel=\"noopener noreferrer\" class=\"font-medium text-primary underline underline-offset-2 transition-opacity hover:opacity-70\">Netcaring</a>.",
        "esgate.hero.panelTitle": "Paneles de control",
        "esgate.hero.statKpi": "KPI en el catálogo",
        "esgate.hero.statRules": "Reglas activas",
        "esgate.hero.statBlocks": "Bloques de perfil",
        "esgate.hero.pathTitle": "Proceso de evaluación",
        "esgate.hero.pathNote": "Del perfil a la instantánea",
        "esgate.hero.step1title": "Perfil de la empresa",
        "esgate.hero.step1sub": "Perímetro, NACE y desencadenantes regulatorios",
        "esgate.hero.step1tag": "Perfil",
        "esgate.hero.step2title": "Catálogo de KPI",
        "esgate.hero.step2sub": "1.309 indicadores versionados",
        "esgate.hero.step2tag": "KPI",
        "esgate.hero.step3title": "Activación",
        "esgate.hero.step3sub": "Verdadero, falso o por verificar",
        "esgate.hero.step3tag": "Normas",
        "esgate.hero.step4title": "Puntaje",
        "esgate.hero.step4sub": "Pesos, módulos y un solo redondeo",
        "esgate.hero.step4tag": "Cálculo",
        "esgate.hero.step5title": "Informes e instantáneas",
        "esgate.hero.step5sub": "Gate de emisión y versiones inmutables",
        "esgate.hero.step5tag": "Resultado",
        "esgate.hero.rulesTitle": "Reglas versionadas",
        "esgate.hero.rule1": "Sin umbral en el código",
        "esgate.hero.rule2": "Activación tri-estado",
        "esgate.hero.rule2tag": "Normas",
        "esgate.hero.rule3": "Pesos normalizados por módulo",
        "esgate.hero.rule3tag": "Pesos",
        "esgate.hero.rule4": "Solo un redondeo half-up",
        "esgate.hero.rule4tag": "Cálculo",
        "esgate.hero.snapTitle": "Instantánea inmutable",
        "esgate.hero.snap1": "Estándares SOV",
        "esgate.hero.snap2": "Biblioteca de KPI",
        "esgate.hero.snap3": "Configuración",
        "esgate.hero.snap4": "Formato",
        "esgate.intro.eyebrow": "Flujo operativo",
        "esgate.intro.title": "Del perfil de empresa al informe comprobable.",
        "esgate.intro.desc": "ESGATE es un motor de reglas versionado: dado el perfil, perímetro y período de la empresa, selecciona los KPI aplicables, califica la evidencia, aplica fórmulas paramétricas y genera un archivo reproducible.",
        "esgate.intro.watch": "Ver el flujo",
        "esgate.intro.stop": "Detener el flujo",
        "esgate.flow.panel": "ESGATE · flujo de evaluación",
        "esgate.flow.live": "Flujo versionado",
        "esgate.flow.s1title": "Perfil de la empresa",
        "esgate.flow.s1sub": "Perímetro, NACE, desencadenantes, Privacidad e IA",
        "esgate.flow.s2title": "Catálogo de indicadores clave de rendimiento",
        "esgate.flow.s2sub": "1309 KPI, familias, ponderaciones, evidencia L1–L6",
        "esgate.flow.s3title": "Cálculo y controles",
        "esgate.flow.s3sub": "Decimales half-up, criticidad, gate de emisión",
        "esgate.flow.s4title": "Informes e instantáneas",
        "esgate.flow.s4sub": "Índices SOV, clases, versiones inmutables",
        "esgate.flow.note": "Misma empresa, perímetro, período, datos, evidencias, reglas y configuración: diferentes verificadores deben producir el mismo resultado técnico. Cada evaluación mantiene una instantánea inmutable de lo que se utilizó.",
        "esgate.cap.eyebrow": "Arquitectura funcional",
        "esgate.cap.title": "Un motor de reglas, no un cuestionario.",
        "esgate.cap.desc": "No hay números, umbrales ni reglas en el código fuente: todo proviene de una configuración versionada. Cuando una decisión aún está abierta, ESGATE la declara en lugar de llenar el vacío.",
        "esgate.f1.tag": "Perfil y perímetro",
        "esgate.f1.title": "Perfil y perímetro ESG",
        "esgate.f1.desc": "Cada evaluación parte de la empresa: la identidad, la clasificación NACE, los desencadenantes regulatorios, la geografía y la cadena de valor se recopilan una sola vez y guían las preguntas posteriores. El mismo perfil, desde Privacidad hasta IA, nunca solicita los mismos datos dos veces.",
        "esgate.f1.k1": "NACE Rev. 2.1",
        "esgate.f1.k2": "19 cuadras",
        "esgate.f1.k3": "Ubicación múltiple",
        "esgate.f2.tag": "Catálogo de indicadores clave de rendimiento",
        "esgate.f2.title": "Catálogo de KPI versionado",
        "esgate.f2.desc": "El catálogo de KPI es la columna vertebral de la evaluación: 1.309 indicadores de la Biblioteca v4.0, organizados por familia, módulo y nivel de evidencia. Las medidas descriptivas permanecen visibles para el lector sin afectar la puntuación.",
        "esgate.f2.k1": "1.309 KPI",
        "esgate.f2.k2": "Familias",
        "esgate.f3.tag": "Aplicabilidad",
        "esgate.f3.title": "Activación tri-estado",
        "esgate.f3.desc": "Cada regla de activación responde con uno de tres estados: Verdadero, Falso o por verificar. Un campo vacío nunca se lee como \"siempre activo\": No aplicable surge solo de un Falso confirmado, y lo que permanece abierto queda claramente marcado.",
        "esgate.f3.k1": " Verdadero",
        "esgate.f3.k2": "FALSO",
        "esgate.f3.k3": "Por verificar",
        "esgate.f4.tag": "Puntaje",
        "esgate.f4.title": "Pesos y puntuación ESGATE",
        "esgate.f4.desc": "Las ponderaciones toman forma después de la activación: las ponderaciones base N/G/C, los factores de exposición y la normalización por módulo construyen la puntuación. Toda la aritmética es decimal y solo se aplica un redondeo half-up al valor final, por lo que el resultado siempre es reproducible.",
        "esgate.f4.k1": "Base 50",
        "esgate.f4.k2": "Sectoriales 30",
        "esgate.f4.k3": "Condicionado 10",
        "esgate.f5.tag": "Evidencias y gate",
        "esgate.f5.title": "Evidencias y gate de emisión",
        "esgate.f5.desc": "La evidencia se evalúa según su relevancia, período, alcance y suficiencia, y los aspectos críticos de bloqueo coexisten con la puntuación. El informe completo se emite solo cuando se cumplen las seis condiciones, por lo que una puntuación alta nunca puede ocultar un problema abierto.",
        "esgate.f5.k1": "Revisor OK",
        "esgate.f5.k2": "Bloquear problemas críticos",
        "esgate.f5.k3": "6 condiciones",
        "esgate.f6.tag": "Informe e historia",
        "esgate.f6.title": "Informes, instantáneas y versiones",
        "esgate.f6.desc": "El resultado es un informe legible con cuatro índices SOV y clases ESGATE, acompañado de un archivo descargable. Cada versión emitida congela una instantánea JSON + HTML inmutable; Los ajustes simplemente crean una nueva versión vinculada.",
        "esgate.f6.k1": "4 índices SOV",
        "esgate.f6.k3": "Sin sobrescribir",
        "esgate.facts.f1": "KPI en catálogo versionado",
        "esgate.facts.f2": "Reglas de activación, todas ejecutables",
        "esgate.facts.f3": "El perfil bloquea la privacidad y la IA",
        "esgate.facts.f4": "Condiciones para un informe completo",
        "esgate.method.eyebrow": "Escenarios operativos",
        "esgate.method.title": "Reglas fuera del código, resultados dentro de una instantánea.",
        "esgate.method.desc": "La metodología aún está siendo ratificada: cada umbral, peso y regla vive en una configuración versionada. Cuando una decisión está abierta, ESGATE indica \"configuración incompleta\" en lugar de inventar un valor.",
        "esgate.method.tab1": "Aplicabilidad tri-estado",
        "esgate.method.tab2": "Pesos y puntuación",
        "esgate.method.tab3": "Evidencias y gate",
        "esgate.method.before": "Antes",
        "esgate.method.after": "Después",
        "esgate.method.p1title": "Ningún campo vacío es sí.",
        "esgate.method.p1desc": "Cada regla de activación devuelve exactamente uno de tres estados: Verdadero, Falso o por verificar. El No aplicable deriva únicamente de un Falso confirmado; un documento faltante nunca hace que un KPI sea inaplicable.",
        "esgate.method.p1before": "Las respuestas en blanco se tratan como “siempre activas” o exentas.",
        "esgate.method.p1after": "Cada KPI se instancia una sola vez; todas las causas de activación quedan registradas.",
        "esgate.method.p1cardTitle": "Evaluación de desencadenantes",
        "esgate.method.p1cardNote": "Un campo vacío no significa que sí: queda “Por verificar” hasta que se confirme el hecho.",
        "esgate.method.p2title": "Una puntuación. Solo un redondeo.",
        "esgate.method.p2desc": "Los pesos se normalizan después de la activación, nunca antes. Cada familia de KPI cuenta una vez; los módulos se reasignan cuando están inactivos. Toda la aritmética es decimal, con un solo redondeo half-up sobre el resultado mostrado.",
        "esgate.method.p2before": "Hojas de cálculo manuales, redondeo en coma flotante, pesos ocultos.",
        "esgate.method.p2after": "Clase asignada al mismo valor que se muestra en el informe.",
        "esgate.method.p2cardTitle": "Composición de la puntuación",
        "esgate.method.p2cardNote": "Un único redondeo half-up sobre el valor final; Los valores intermedios mostrados no entran en ninguna suma.",
        "esgate.method.p3title": "Un informe completo hay que ganárselo.",
        "esgate.method.p3desc": "El informe parcial siempre se puede descargar; el informe completo se emite solo cuando las seis condiciones están bien: cobertura, evidencias esenciales, ningún bloqueo abierto, aprobación del revisor, configuración completa y perímetro identificado.",
        "esgate.method.p3before": "Evidencia faltante o problemas abiertos ignorados para publicar una puntuación.",
        "esgate.method.p3after": "Las incidencias bloqueantes impiden la emisión incluso con una puntuación alta.",
        "esgate.method.p3cardTitle": "Gate de emisión · SOV §10.2",
        "esgate.method.p3cardNote": "Cada versión emitida es inmutable; una corrección abre una nueva versión vinculada a la anterior.",
        "esgate.menu.eyebrow": "Mapa completo del back office",
        "esgate.menu.badge": "8 áreas · 40+ funciones",
        "esgate.menu.title": "Ocho áreas, un único flujo de evaluación.",
        "esgate.menu.desc": "Desde el perfil de la empresa hasta la instantánea emitida, cada área comparte las mismas reglas versionadas, los mismos roles y la misma trazabilidad.",
        "esgate.menu.g1title": "Paneles de control",
        "esgate.menu.g1desc": "La evaluación de un vistazo, desde las puntuaciones hasta las lagunas.",
        "esgate.menu.i1": "Indicador de puntuación ESGATE",
        "esgate.menu.i2": "Índices resumidos SOV",
        "esgate.menu.i3": "Formularios de puntuación",
        "esgate.menu.i4": "Informe legible y lagunas",
        "esgate.menu.i5": "Ubicaciones conectadas",
        "esgate.menu.g2title": "Perfil de la empresa",
        "esgate.menu.g2desc": "Identidad, alcance y hechos que generan preguntas.",
        "esgate.menu.i6": "Lista de datos maestros",
        "esgate.menu.i7": "Identidad y perímetro",
        "esgate.menu.i8": "Clasificación y tamaño NACE",
        "esgate.menu.i9": "Desencadenantes regulatorios",
        "esgate.menu.i10": "Geografía y ubicaciones",
        "esgate.menu.i11": "Cadena de valor y bloques Privacidad e IA",
        "esgate.menu.g3title": "Catálogo de indicadores clave de rendimiento",
        "esgate.menu.g3desc": "Indicadores versionados, aplicabilidad y requisitos de evidencia.",
        "esgate.menu.i12": "Informe KPI por empresa y periodo",
        "esgate.menu.i13": "\"¿Por qué ves estas preguntas?\"",
        "esgate.menu.i14": "KPI y familias aplicables",
        "esgate.menu.i15": "Evidencia L1–L6 y verificaciones del auditor",
        "esgate.menu.i16": "Medidas, intensidades y rangos de comparación",
        "esgate.menu.i17": "Advertencias de configuración incompleta",
        "esgate.menu.g4title": "Cálculo y presentación de informes",
        "esgate.menu.g4desc": "Asigne pesos a la versión emitida e inmutable.",
        "esgate.menu.i18": "Pesos normalizados",
        "esgate.menu.i19": "Puntuaciones de módulos y reasignación",
        "esgate.menu.i20": "Cuatro índices SOV",
        "esgate.menu.i21": "Clases ESGATE",
        "esgate.menu.i22": "Versiones y ajustes del informe",
        "esgate.menu.i23": "Instantánea inmutable JSON + HTML",
        "esgate.menu.g5title": "Roles y permisos",
        "esgate.menu.g5desc": "Nueve grupos, permisos explícitos y acceso por módulo.",
        "esgate.menu.i24": "Empresa y sede",
        "esgate.menu.i25": "Certificador/auditor",
        "esgate.menu.i26": "Proveedor (solo por invitación)",
        "esgate.menu.i27": "Lector y compilador",
        "esgate.menu.i28": "Administrador y gestor metodológico",
        "esgate.menu.i29": "Matriz de permisos por módulo",
        "esgate.menu.g6title": "Socios y autorizaciones",
        "esgate.menu.g6desc": "Ubicaciones, auditores, proveedores y usuarios comerciales.",
        "esgate.menu.i30": "Ubicaciones y aprobaciones relacionadas",
        "esgate.menu.i31": "Autorización y asignación de revisores",
        "esgate.menu.i32": "Principales proveedores y hoja U/N",
        "esgate.menu.i33": "Invitación de proveedores y enlace para compartir",
        "esgate.menu.i34": "Usuarios de mi empresa",
        "esgate.menu.g7title": "Método y excepciones",
        "esgate.menu.g7desc": "Solicitudes, aprobaciones y trazabilidad total.",
        "esgate.menu.i35": "Solicitudes de excepciones al método",
        "esgate.menu.i36": "Autorizar, rechazar, revocar",
        "esgate.menu.i37": "Historia de las exenciones",
        "esgate.menu.i38": "Registro de operaciones y registros técnicos",
        "esgate.menu.g8title": "Administración",
        "esgate.menu.g8desc": "Configuración de plataforma, actualizaciones, copias de seguridad y búsqueda global.",
        "esgate.menu.i39": "Configuraciones buscables",
        "esgate.menu.i40": "Actualizaciones y canal pre-release",
        "esgate.menu.i41": "Copias de seguridad",
        "esgate.menu.i42": "Configuración de API",
        "esgate.menu.i43": "Registro y recuperación de contraseña",
        "esgate.stack.eyebrow": "Infraestructura tecnológica",
        "esgate.stack.title": "Tecnologías consolidadas, capa a capa.",
        "esgate.stack.desc": "Desde la base de datos hasta el informe verificable: cada nivel de ESGATE se basa en tecnologías probadas y documentadas.",
        "esgate.stack.catBackend": "Backend y datos",
        "esgate.stack.rolePhp": "Idioma del servidor",
        "esgate.stack.roleEloquent": "Modelos y acceso a datos",
        "esgate.stack.roleMysql": "Base de datos relacional",
        "esgate.stack.roleApache": "Servidores web",
        "esgate.stack.catFrontend": "Interfaz y interfaz",
        "esgate.stack.roleBootstrap": "Componentes de la interfaz",
        "esgate.stack.roleAdminlte": "Tema de back office",
        "esgate.stack.roleJquery": "DOM y Ajax",
        "esgate.stack.roleDatatables": "Mesas interactivas",
        "esgate.stack.catDocuments": "Documentos y planificación",
        "esgate.stack.roleFullcalendar": "Turnos y planificación",
        "esgate.stack.roleChartjs": "Paneles y gráficos",
        "esgate.stack.roleMpdf": "Informes y documentos PDF",
        "esgate.stack.roleCkeditor": "Editor de texto",
        "esgate.stack.catDelivery": "Release y seguridad",
        "esgate.stack.roleDocker": "Contenedores y tiempos de ejecución",
        "esgate.stack.roleOpenapi": "API REST documentadas",
        "esgate.stack.roleOauth": "Acceso con proveedor",
        "esgate.stack.roleCodeql": "Análisis estático JS",
        "esgate.cta.eyebrow": "Perspectivas",
        "esgate.cta.title": "¿Quieres saber más sobre ESGATE?",
        "esgate.cta.desc": "ESGATE es un motor de reglas ESG versionado: perfil de empresa, catálogo de KPI, activación de tres estados, puntuación paramétrica, calificación de evidencias, gate de emisión e instantáneas inmutables del informe. Con gusto hablo de arquitectura, motor de reglas y modelo de versiones.",
        "esgate.cta.btn1": "Contáctame",
        "esgate.cta.btn2": "Volver al portafolio",
        "akerus.nav.overview": "Presentación",
        "akerus.nav.journey": "Flujo operativo",
        "akerus.nav.capabilities": "Arquitectura funcional",
        "akerus.nav.method": "Escenarios operativos",
        "akerus.nav.stack": "Infraestructura tecnológica",
        "akerus.nav.project": "Perspectivas",
        "akerus.nav.contact": "Contáctame",
        "akerus.nav.back": "Volver al portafolio",
        "akerus.stack.eyebrow": "Infraestructura tecnológica",
        "akerus.stack.title": "Tecnologías consolidadas, capa a capa.",
        "akerus.stack.desc": "Desde la base de datos hasta las firmas sobre el terreno: cada nivel de Akerus se basa en tecnologías consolidadas y documentadas.",
        "akerus.stack.catBackend": "Backend y datos",
        "akerus.stack.rolePhp": "Idioma del servidor",
        "akerus.stack.roleMysql": "Base de datos relacional",
        "akerus.stack.roleApache": "Servidores web",
        "akerus.stack.roleEloquent": "Modelos y acceso a datos",
        "akerus.stack.catFrontend": "Interfaz y interfaz",
        "akerus.stack.roleBootstrap": "Componentes de la interfaz",
        "akerus.stack.roleAdminlte": "Tema de back office",
        "akerus.stack.roleJquery": "DOM y Ajax",
        "akerus.stack.roleDatatables": "Mesas interactivas",
        "akerus.stack.catDocuments": "Documentos y planificación",
        "akerus.stack.roleFullcalendar": "Turnos y planificación",
        "akerus.stack.roleSignature": "Adquisición de firmas",
        "akerus.stack.roleMpdf": "Informes y registros en PDF",
        "akerus.stack.roleChartjs": "Paneles y gráficos",
        "akerus.stack.catQuality": "Calidad y seguridad",
        "akerus.stack.roleCodeception": "Pruebas automáticas",
        "akerus.stack.roleCsfixer": "Estilo de código",
        "akerus.stack.roleValidation": "Validación de entrada",
        "akerus.stack.roleCsrf": "Protección CSRF opcional",
        "akerus.hero.eyebrowRole": "Registros de operación y mantenimiento de la planta",
        "akerus.hero.title": "Cada lectura,<br class=\"hidden lg:block\"> firmada y rastreable.",
        "akerus.hero.lead": "Registros digitales de operación, planes de mantenimiento, controles y solicitudes de intervención de una planta depuradora.",
        "akerus.hero.sub": "Akerus transforma los registros en papel en una ficha compartida y guiada por la fecha: los operadores ingresan lecturas y notas hora tras hora, la firma congela los datos en una instantánea y una solicitud se convierte en una intervención extraordinaria sin volver a ingresar nada. Alrededor de los registros, los sistemas, los componentes, las fichas y las partidas de mantenimiento, las intervenciones programadas, las pruebas y los informes en PDF permanecen en un solo sistema.",
        "akerus.hero.cta1": "Descubra cómo funciona",
        "akerus.hero.cta2": "Hablemos del proyecto",
        "akerus.hero.trust": "Usado por <span class=\"font-medium text-primary\">Akerus S.c.a.r.l.</span>",
        "akerus.intro.eyebrow": "Flujo operativo",
        "akerus.intro.title": "Desde la lectura horaria hasta el informe firmado.",
        "akerus.intro.desc": "El registro es el centro del flujo: operadores, lecturas y notas alimentan la firma, la firma congela los datos y todo lo que requiere una acción se convierte en una intervención rastreada.",
        "akerus.intro.watch": "Ver el flujo",
        "akerus.intro.stop": "Detener el flujo",
        "akerus.flow.panel": "Akerus · flujo operativo",
        "akerus.flow.live": "Registro compartido",
        "akerus.flow.s1title": "Ficha del día",
        "akerus.flow.s1sub": "Modelo, fecha, grupos, campos y horarios",
        "akerus.flow.s2title": "Compilación compartida",
        "akerus.flow.s2sub": "Operadores, filas asignadas, celdas bloqueadas",
        "akerus.flow.s3title": "Firma e instantánea",
        "akerus.flow.s3sub": "Datos congelados, cambios bloqueados, historial",
        "akerus.flow.s4title": "Informe y acción",
        "akerus.flow.s4sub": "PDF, resumen mensual, intervención extraordinaria",
        "akerus.flow.note": "Cada lectura queda vinculada al operador, la hora y el sistema. Cuando un valor está fuera del umbral o se necesita una intervención, la solicitud se origina en la tarjeta con una referencia directa al registro fuente.",
        "akerus.cap.eyebrow": "Arquitectura funcional",
        "akerus.cap.title": "Registro de operación, plan de mantenimiento y trabajo de campo en un mismo lugar.",
        "akerus.cap.desc": "Seis áreas construidas en torno al ciclo operativo real de una planta depuradora: registro, firma, intervención, mantenimiento, activos y pruebas.",
        "akerus.f1.tag": "Realización de registros",
        "akerus.f1.title": "Registros de conducción modelados",
        "akerus.f1.desc": "Cada sistema parte de un registro ya preparado: digestores, centrífuga, secado o solicitud de intervención. Grupos, códigos técnicos, unidades, umbrales y contadores se adaptan al sistema sin necesidad de reconstruir el modelo.",
        "akerus.f2.tag": "Compilación compartida",
        "akerus.f2.title": "Recopilación compartida por turno",
        "akerus.f2.desc": "Todo el equipo trabaja sobre la misma ficha diaria, a lo largo de las 24 horas. Cada fila pertenece a quien la guarda primero, las celdas completadas por otros se abren en modo de solo lectura y los valores permanecen bloqueados hasta la firma.",
        "akerus.f3.tag": "Firma",
        "akerus.f3.title": "Firma de instantánea inmutable",
        "akerus.f3.desc": "Uno o más operadores pueden firmar la ficha y cada firma congela lecturas, turnos y umbrales en una instantánea dedicada. Después de firmar, las filas ya no se modifican y los informes usan solo los valores firmados.",
        "akerus.f4.tag": "Intervenciones",
        "akerus.f4.title": "Del registro a la intervención",
        "akerus.f4.desc": "Una solicitud abierta en el registro se convierte en una intervención extraordinaria, sin perder el vínculo con el formulario originario. Horarios, materiales, gastos, CIG/CUP, prioridad, sesión y firma del gerente acompañan el trabajo paso a paso.",
        "akerus.f5.tag": "Activos y salvaguardias",
        "akerus.f5.title": "Sistemas, componentes y dispositivos",
        "akerus.f5.desc": "Sistemas, componentes y dispositivos conviven con su propia historia: números de serie, clientes, oficinas, técnicos y ubicaciones permanecen conectados a hojas de mantenimiento, frecuencias y repuestos.",
        "akerus.f6.tag": "Mantenimiento e informes",
        "akerus.f6.title": "Planes de mantenimiento y pruebas y PDF",
        "akerus.f6.desc": "Las intervenciones programadas surgen automáticamente de los contratos, sistemas, días mensuales preferidos y días festivos, mientras que las pruebas de intervención regulatorias e invasivas vigilan los próximos plazos. Al final, los informes en PDF y los resúmenes mensuales llegan solos.",
        "akerus.facts.f1": "Modelos de registro: digestores, centrífugas, secado, solicitud.",
        "akerus.facts.f2": "Turnos compartidos con lecturas Línea A/B",
        "akerus.facts.f3": "Instantánea inmutable para cada firma",
        "akerus.facts.f4": "Informes en PDF generados automáticamente",
        "akerus.method.eyebrow": "Escenarios operativos",
        "akerus.method.title": "La lógica del papel, sin papel.",
        "akerus.method.desc": "El registro mantiene la estructura del formulario en papel (plantillas, grupos, filas y columnas) y agrega lo que el papel no puede: turnos compartidos, validación en tiempo real, firmas con instantáneas e informes automáticos.",
        "akerus.method.tab1": "Compilación compartida",
        "akerus.method.tab2": "Firmar y bloquear",
        "akerus.method.tab3": "Del registro a la intervención",
        "akerus.method.before": "Antes",
        "akerus.method.after": "Después",
        "akerus.method.p1title": "La ficha del día, compartida entre operadores.",
        "akerus.method.p1desc": "Cada modelo tiene grupos, horarios y campos técnicos con umbrales Mín/Máx. El primer operador que guarda una fila es su propietario; Los colegas ven las celdas completadas como de solo lectura y trabajan en las horas restantes.",
        "akerus.method.p1before": "Un formulario en papel por turno, luego transcrito a una hoja de cálculo.",
        "akerus.method.p1after": "Una ficha compartida por fecha, con propietario y bloqueos en cada fila.",
        "akerus.method.p1cardTitle": "Turnos compartidos · 22/12/2026",
        "akerus.method.p1cardNote": "La ficha se comporta como un formulario en papel, pero cada celda sabe quién la escribió y cuándo.",
        "akerus.method.p2title": "La firma congela los datos.",
        "akerus.method.p2desc": "La firma de cada operador mantiene una instantánea de las lecturas, cambios y umbrales en ese momento. Las filas firmadas están congeladas, la edición de umbrales está deshabilitada y los informes y notas incluyen solo valores firmados.",
        "akerus.method.p2before": "Una firma autógrafa que no congela lo escrito.",
        "akerus.method.p2after": "Una instantánea verificable y filas bloqueadas después de cada firma.",
        "akerus.method.p2cardTitle": "Firmas e instantáneas",
        "akerus.method.p2cardNote": "La instantánea congelada resiste cualquier modificación posterior: es prueba de lo registrado en el momento de la firma.",
        "akerus.method.p3title": "Del registro a la intervención rastreada.",
        "akerus.method.p3desc": "Cuando una lectura requiere una acción, se crea una intervención extraordinaria directamente desde el registro con la ficha fuente como referencia. El mantenimiento programado sigue contratos, sistemas, días preferentes y festivos, con un límite diario.",
        "akerus.method.p3before": "Una nota en papel, una llamada telefónica, una solicitud copiada desde cero.",
        "akerus.method.p3after": "Una intervención ligada a horas, materiales, costes y firma del responsable.",
        "akerus.method.p3cardTitle": "Del registro a la intervención",
        "akerus.method.p3cardNote": "La misma intervención alimenta el avance de obra, los costos, los informes en PDF y el posterior plan de mantenimiento.",
        "akerus.tour.eyebrow": "Tour del producto",
        "akerus.tour.badge": "Datos de ejemplo",
        "akerus.tour.title": "Dentro de la back office de la planta.",
        "akerus.tour.desc": "Una selección de pantallas de Easy Work / Akerus, reconstruidas en HTML y CSS con datos de demostración: sin planta, persona, sección, número de serie o intervención real.",
        "akerus.tour.s1title": "Panel de planificación y calendario",
        "akerus.tour.s1desc": "Widgets operativos, filtros por estado y equipo y calendario semanal con recordatorios de intervención.",
        "akerus.tour.s2title": "Intervenciones extraordinarias",
        "akerus.tour.s2desc": "Listado coloreado de intervenciones con sección, código máquina, sistema, componente, actividad principal y estado.",
        "akerus.tour.s3title": "Hojas de mantenimiento",
        "akerus.tour.s3desc": "Categorías de activos, hojas de mantenimiento y códigos de repuestos en una única lista con capacidad de búsqueda.",
        "akerus.tour.s4title": "Registro digestor",
        "akerus.tour.s4desc": "Tarjetas Línea A y Línea B con códigos técnicos agrupados, unidades, umbrales Mín/Máx y celdas de lectura horaria.",
        "akerus.tour.s5title": "Contadores, notas de turno y totalizadores",
        "akerus.tour.s5desc": "Contadores de mañana, tarde y noche, notas de fin de turno y totalizadores horarios antes de guardar y firmar.",
        "akerus.tour.s6title": "Registro de secado",
        "akerus.tour.s6desc": "Ficha transpuesta del sector de secado: códigos, descripciones, unidades, umbrales y columnas horarias.",
        "akerus.tour.s7title": "Secciones de planta",
        "akerus.tour.s7desc": "Árbol jerárquico de la planta, desde las secciones de tratamiento hasta cada subsección.",
        "akerus.tour.s8title": "Categorías de activos",
        "akerus.tour.s8desc": "Grupos de activos con color, notas, equipos asociados y bloqueo de eliminación cuando los sistemas están conectados.",
        "akerus.tour.s9title": "Cuaderno de máquina",
        "akerus.tour.s9desc": "Detalles del sistema, última intervención extraordinaria, anexos e impresión del registro de la máquina.",
        "akerus.tour.s10title": "Solicitud de intervención",
        "akerus.tour.s10desc": "Formulario de solicitud del registro con tipo de obra, descripción, firma del solicitante e intervenciones incluidas en la jornada.",
        "akerus.tour.s11title": "Ficha de registro en PDF",
        "akerus.tour.s11desc": "Ficha PDF imprimible con membrete Akerus, umbrales, columnas horarias y espacios para firmas.",
        "akerus.menu.eyebrow": "Mapa completo del back office",
        "akerus.menu.badge": "8 áreas · 40+ funciones",
        "akerus.menu.title": "Todos los procesos de la planta, en un mismo flujo.",
        "akerus.menu.desc": "Desde el registro de explotación hasta el mantenimiento, pruebas y administración: cada área comparte los mismos sistemas, componentes, contratos y trazabilidad.",
        "akerus.menu.g1title": "Realización de registros",
        "akerus.menu.g1desc": "Modelos, grupos, campos y lecturas horarias.",
        "akerus.menu.i1": "Fichas por fecha y modelo",
        "akerus.menu.i2": "Digestor, centrífuga, secado, solicitar modelos",
        "akerus.menu.i3": "Grupos, códigos técnicos y unidades",
        "akerus.menu.i4": "Umbrales mínimo/máximo por campo",
        "akerus.menu.i5": "Horas, lecturas, contadores diarios",
        "akerus.menu.i6": "Totalizadores y notas por turno",
        "akerus.menu.g2title": "Recopilación y firmas",
        "akerus.menu.g2desc": "Turnos, bloques, instantáneas e impresiones compartidos.",
        "akerus.menu.i7": "Recopilación horaria compartida",
        "akerus.menu.i8": "Asignación de filas y bloques",
        "akerus.menu.i9": "Valores previos a la firma",
        "akerus.menu.i10": "Múltiples firmas e instantáneas",
        "akerus.menu.i11": "Hojas PDF e impresiones",
        "akerus.menu.g3title": "Intervenciones",
        "akerus.menu.g3desc": "Seguimiento de solicitudes, intervenciones programadas y extraordinarias.",
        "akerus.menu.i12": "Solicitudes de intervención",
        "akerus.menu.i13": "Intervenciones programadas",
        "akerus.menu.i14": "Intervenciones extraordinarias de los registros",
        "akerus.menu.i15": "Horas, materiales y gastos",
        "akerus.menu.i16": "CIG, CUP y datos del contrato",
        "akerus.menu.i17": "Firma responsable y fecha",
        "akerus.menu.g4title": "Mantenimiento",
        "akerus.menu.g4desc": "Tarjetas, frecuencias, planes y salvaguardas.",
        "akerus.menu.i18": "Hojas de mantenimiento",
        "akerus.menu.i19": "Elementos y frecuencias de mantenimiento",
        "akerus.menu.i20": "Programas de mantenimiento",
        "akerus.menu.i21": "Programación automática",
        "akerus.menu.i22": "Directores y técnicos",
        "akerus.menu.i23": "Historial de intervenciones por sistema",
        "akerus.menu.g5title": "Plantas y activos",
        "akerus.menu.g5desc": "Registro de sistemas, componentes, repuestos y mediciones.",
        "akerus.menu.i24": "Registro de plantas",
        "akerus.menu.i25": "Categorías y tipos de sistemas",
        "akerus.menu.i26": "Componentes del sistema e historia",
        "akerus.menu.i27": "Fichas técnicas de máquinas y repuestos",
        "akerus.menu.i28": "Mediciones y seguimiento",
        "akerus.menu.g6title": "Pruebas y plazos",
        "akerus.menu.g6desc": "Pruebas regulatorias y próximos plazos.",
        "akerus.menu.i29": "Pruebas regulatorias bienales",
        "akerus.menu.i30": "Pruebas para intervenciones invasivas",
        "akerus.menu.i31": "Fecha última y próxima prueba",
        "akerus.menu.i32": "Estado de puesta en marcha de la planta",
        "akerus.menu.i33": "Plazos y recordatorios",
        "akerus.menu.g7title": "Contratos y administración",
        "akerus.menu.g7desc": "Avance de obra, contratos y gestión.",
        "akerus.menu.i34": "Progreso de pedidos y SAL",
        "akerus.menu.i35": "Contratos y clientes",
        "akerus.menu.i36": "Presupuestos y pedidos",
        "akerus.menu.i37": "Facturas y compras",
        "akerus.menu.i38": "Informes y estadísticas",
        "akerus.menu.g8title": "Acceso y plataforma",
        "akerus.menu.g8desc": "Grupos, permisos y administración OpenSTAManager.",
        "akerus.menu.i39": "Grupos y permisos",
        "akerus.menu.i40": "Rol de administrador del equipo líder",
        "akerus.menu.i41": "Reglas del flujo de trabajo de intervención",
        "akerus.menu.i42": "Registros y áreas",
        "akerus.menu.i43": "Administración de OpenSTAManager",
        "akerus.sec.eyebrow": "Seguridad y pilas",
        "akerus.sec.title": "Un OpenSTAManager personalizado, construido alrededor de la planta.",
        "akerus.sec.desc": "Los módulos y tablas dedicados amplían OpenSTAManager sin tocar su núcleo: registros, planes de mantenimiento, pruebas, sistemas e intervenciones comparten clientes, contratos, artículos y permisos.",
        "akerus.sec.s1title": "Módulos personalizados en OpenSTAManager",
        "akerus.sec.s1desc": "Módulos dedicados para registros de operación, controles, hojas de mantenimiento, programas de mantenimiento, intervenciones programadas y sistemas, con tablas osm_* y my_* y migraciones versionadas e idempotentes.",
        "akerus.sec.s2title": "Datos congelados y bloques por rol",
        "akerus.sec.s2desc": "Instantáneas guardadas en la firma, filas y umbrales bloqueados, valores de solo lectura de otros operadores, tablas de historial separadas y permisos por grupo, incluido el rol de líder del equipo de administración.",
        "akerus.sec.s3title": "Automatización, planificación y PDF",
        "akerus.sec.s3desc": "Programación automática de planes de mantenimiento con día mensual preferido, feriados y límite diario; Plantilla PDF para registros y resumen mensual de intervenciones generado a partir de datos registrados.",
        "akerus.sec.stackTitle": "Construido sobre OpenSTAManager, diseñado para operaciones de planta",
        "akerus.sec.stackDesc": "PHP y MySQL/MariaDB en Bootstrap/AdminLTE, ampliado con módulos dedicados, tablas históricas de campos, totalizadores y contadores, scripts de programación automática, plantillas PDF y permisos granulares por grupo. Los sistemas, contratos, artículos, facturas e intervenciones permanecen en el mismo sistema de gestión.",
        "akerus.sec.link": "Hablemos del proyecto",
        "akerus.cta.eyebrow": "Perspectivas",
        "akerus.cta.title": "¿Quieres saber más sobre Akerus?",
        "akerus.cta.desc": "Akerus digitaliza registros de operación, firmas, planes de mantenimiento, controles y solicitudes de intervención de una planta depuradora. Con mucho gusto hablo sobre arquitectura, registros compartidos, instantáneas y flujo de mantenimiento.",
        "akerus.cta.btn1": "Contáctame",
        "akerus.cta.btn2": "Volver al portafolio",
        "process.eyebrow": "Método",
        "process.title": "Un sitio web es esencial para tu negocio.",
        "process.link": "Inicia un proyecto",
        "process.intro": "Incrementa tus posibilidades de vender tus productos y servicios. A continuación te presentamos las principales ventajas de estar online.",
        "process.s1title": "Beneficios de estar en línea",
        "process.s1tag": "¿Por qué necesitas un sitio web?",
        "process.s1panel": "Presencia en línea",
        "process.s1badge": "7 ventajas",
        "process.s2panel": "Trabajo manual",
        "process.s2badge": "5 problemas",
        "process.s1i1": "Sigue tus estadísticas",
        "process.s1i2": "Comprende el impacto de tu sitio",
        "process.s1i3": "Dale credibilidad a tu negocio",
        "process.s1i4": "Digitaliza tu negocio",
        "process.s1i5": "Monetiza tu sitio",
        "process.s1i6": "Posicionate en Google",
        "process.s1i7": "Apoye tu proyecto en línea",
        "process.s2title": "Problemas comunes",
        "process.s2tag": "¿Tienes una empresa de servicios?",
        "process.s2i1": "Compras tardías de productos",
        "process.s2i2": "Cancelaciones de última hora",
        "process.s2i3": "Disponibilidad de personal superpuesta",
        "process.s2i4": "Calendario de citas disperso",
        "process.s2i5": "Reservas repartidas por las redes sociales",
        "process.s3titleA": "Todo",
        "process.s3titleB": "automatizado",
        "process.s3tag": "¿Listo para automatizar?",
        "process.s3webSub": "Citas y compras",
        "process.s3site": "Sitio web",
        "process.s3siteSub": "Clientes desde redes sociales, teléfono y web",
        "process.s3manual": "Reserva manual",
        "process.s3manualSub": "No más caos de última hora",
        "suite.eyebrow": "Plataforma de gestión",
        "suite.title": "Una plataforma. Cada proceso.",
        "suite.link": "Hablemos de tu proyecto",
        "suite.desc": "Un sistema de gestión modular: datos maestros, compras y ventas, almacén, pedidos, informes y muchos otros módulos en un solo lugar.",
        "suite.tab1": "Datos maestros",
        "suite.tab2": "Compras y Ventas",
        "suite.tab3": "Almacén",
        "suite.tab4": "Órdenes",
        "suite.tab5": "Informes",
        "suite.sideCustomers": "Datos maestros",
        "suite.sideSales": "Compras y Ventas",
        "suite.sideInventory": "Almacén",
        "suite.sideWorkorders": "Órdenes",
        "suite.sideReports": "Informes",
        "suite.userRole": "Administrador",
        "suite.breadcrumb": "Panel de control / Operaciones",
        "suite.synced": "100% sincronizado",
        "suite.custDesc": "Empresas, contactos e historial en una sola ficha.",
        "suite.custActiveBadge": "128 activo",
        "suite.kpiActive": "Clientes activos",
        "suite.kpiOpp": "Oportunidades abiertas",
        "suite.kpiResp": "Respuesta media",
        "suite.colCustomer": "Cliente",
        "suite.colCity": "Ciudad",
        "suite.colContact": "Contacto",
        "suite.colStatus": "Estado",
        "suite.cityMilan": "Milán (MI)",
        "suite.cityRome": "Roma (RM)",
        "suite.cityTurin": "Turín (TO)",
        "suite.cityNaples": "Nápoles (NA)",
        "suite.stActive": "Activo",
        "suite.salesDesc": "Del presupuesto a la factura, un único flujo documental.",
        "suite.flowQuote": "Presupuesto",
        "suite.flowOrder": "Orden",
        "suite.flowNote": "DDT",
        "suite.flowInvoice": "Factura",
        "suite.colDocument": "Documento",
        "suite.colAmount": "Importe",
        "suite.stDraft": "Borrador",
        "suite.stConfirmed": "Confirmado",
        "suite.stShipped": "Enviado",
        "suite.stInvoiced": "Facturado",
        "suite.salesNote": "Documentos vinculados: cada paso mantiene sincronizados los precios, las cantidades y los datos del cliente.",
        "suite.invDesc": "Stocks, lotes y números de serie bajo control.",
        "suite.invBadge": "Serie · Lote · Caducidad",
        "suite.invSerial": "S/N 0042 · Almacén A",
        "suite.invHours": "Horas de funcionamiento restantes",
        "suite.invCycles": "Ciclos restantes",
        "suite.colItem": "Artículo",
        "suite.colWarehouse": "Almacén",
        "suite.colOnHand": "Disponible",
        "suite.colReorder": "Reorganización",
        "suite.itemSeal": "Juego de juntas",
        "suite.itemBearing": "Rodamiento 6204",
        "suite.itemFilter": "Cartucho de filtro",
        "suite.low": "12 · Bajo",
        "suite.invNote": "Utilice las flechas para actualizar la vida restante: los valores parpadean en azul.",
        "suite.woDesc": "Planifique, asigne y realice un seguimiento de cada tarea.",
        "suite.wo1": "Línea A · Mantenimiento Presupuesto",
        "suite.wo1meta": "M. Verdi · Hoy 14.00 h",
        "suite.stScheduled": "Planificado",
        "suite.wo2": "Embalaje · Actualización de línea",
        "suite.wo2meta": "L. Bianchi · Mañana 09:00",
        "suite.stInProgress": "En curso",
        "suite.wo3": "Almacén · Inventario",
        "suite.wo3meta": "S. Viola · 09 junio",
        "suite.stDone": "Terminado",
        "suite.repDesc": "KPI, exportación y seguimiento de auditoría.",
        "suite.repStock": "Informe de inventario mensual",
        "suite.repStatement": "Estado de cuenta del cliente",
        "suite.repSales": "Ventas por cliente",
        "suite.compGdpr": "Registro de auditoría del RGPD",
        "suite.stVerified": "Verificado",
        "suite.compRbac": "Acceso basado en roles",
        "suite.stEnabled": "Activo",
        "suite.compRetention": "Almacenamiento de documentos",
        "suite.stOnFile": "Archivado",
        "suite.compBackup": "Copia de seguridad y restauración",
        "suite.stTested": "Probado",
        "contact.eyebrow": "Contactos",
        "contact.title": "Construyamos algo juntos.",
        "contact.sub": "Ya sea un proyecto, una colaboración o una propuesta, me encantaría saber de ti.",
        "contact.placeholder": "Cuéntame sobre tu proyecto",
        "footer.stripTitle": "¿Tienes algún proyecto en mente?",
        "footer.stripSub": "Hablemos de tu próxima plataforma.",
        "footer.email": "Correo electrónico",
        "footer.desc": "Software Developer y IT System Designer con sede en Nápoles, Italia.",
        "footer.col1": "Proyectos",
        "footer.col4": "Contactos",
        "footer.col5": "Sitio",
        "footer.rights": "© 2026 Alex Di Paolo. Reservados todos los derechos.",
        "footer.cookies": "Preferencias de cookies",
        "footer.top": "Volver arriba",
        "cookie.title": "Cookies y privacidad",
        "cookie.text": "Este portafolio utiliza cookies analíticas anónimas (Google Analytics) para comprender cómo los visitantes usan el sitio. No se almacenan ni venden datos personales. Cuando decides contactarme, con tu número de teléfono en <a href=\"https://wa.me/393314643804\" target=\"_blank\" rel=\"noopener noreferrer\">WhatsApp</a> o tu dirección de correo electrónico, tus datos se utilizan únicamente para responderte.",
        "cookie.accept": "Acepta todo",
        "cookie.necessary": "Solo necesario",
        "cookie.manage": "Administrar preferencias",
        "cookie.prefsTitle": "Preferencias de cookies",
        "cookie.prefsIntro": "Elija qué cookies permitir. Las cookies necesarias siempre están activas porque el sitio no puede funcionar sin ellas.",
        "cookie.reqName": "Necesario",
        "cookie.reqDesc": "Necesario para el funcionamiento del sitio y para recordar tu elección.",
        "cookie.always": "Siempre activo",
        "cookie.anaName": "Analítico",
        "cookie.anaDesc": "Estadísticas anónimas (Google Analytics 4) sobre cómo los visitantes utilizan el portafolio. No se recopilan datos personales.",
        "cookie.save": "Guardar preferencias",
        "theme.toLight": "Cambiar al tema claro",
        "theme.toDark": "Cambiar al tema oscuro",
        "lang.action": "Cambiar a inglés"
    };

    // English labels for the programmatic buttons (HTML default is English,
    // but the label must be restored when switching back from Italian/Spanish).
    var EN_EXTRA = {
        "theme.toLight": "Switch to light theme",
        "theme.toDark": "Switch to dark theme",
        "lang.action": "Switch to Italian"
    };

    // Per-page document titles in the three supported languages.
    var TITLES = {
        index: {
            en: "Alex Di Paolo — Software Developer & IT System Designer",
            it: "Alex Di Paolo — Sviluppatore Software e IT System Designer",
            es: "Alex Di Paolo — Software Developer y IT System Designer"
        },
        athena: {
            en: "Athena — Multi-tenant Museum Pass & Access Platform | Alex Di Paolo",
            it: "Athena — Piattaforma multi-tenant per abbonamenti e accessi museali | Alex Di Paolo",
            es: "Athena — Plataforma multiinquilino para abonos y accesos museísticos | Alex Di Paolo"
        },
        skyfly: {
            en: "SkyFly — Vertical ERP for Aeronautical Spare Parts | Alex Di Paolo",
            it: "SkyFly - Gestionale verticale per ricambi aeronautici | Alex Di Paolo",
            es: "SkyFly — ERP vertical para repuestos aeronáuticos | Alex Di Paolo"
        },
        easywork: {
            en: "Easy Work — Business Management Platform | Alex Di Paolo",
            it: "Easy Work — Piattaforma gestionale | Alex Di Paolo",
            es: "Easy Work — Plataforma de gestión | Alex Di Paolo"
        },
        akerus: {
            en: "Akerus — Digital Operating Logs & Plant Maintenance | Alex Di Paolo",
            it: "Akerus - Registri di conduzione e manutenzione impianti | Alex Di Paolo",
            es: "Akerus — Registros de operación y mantenimiento de plantas | Alex Di Paolo"
        },
        esgate: {
            en: "ESGATE — ESG Rule Engine & Verifiable Assessment | Alex Di Paolo",
            it: "ESGATE - Motore di regole ESG e fascicolo verificabile | Alex Di Paolo",
            es: "ESGATE — Motor de reglas ESG y expediente verificable | Alex Di Paolo"
        },
        kairos: {
            en: "Kairos Tech Lab — Corporate Website, Privacy & ISO 27001 Letterhead | Alex Di Paolo",
            it: "Kairos Tech Lab - Sito corporate, privacy e carta intestata ISO 27001 | Alex Di Paolo",
            es: "Kairos Tech Lab — Sitio corporativo, privacidad y membrete ISO 27001 | Alex Di Paolo"
        }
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
    var LANGS = ["en", "it", "es"];
    var FLAGS = { en: "🇬🇧", it: "🇮🇹", es: "🇪🇸" };
    // CV links point to the matching language version (index.html / index_it.html / index_es.html).
    var cvLinks = Array.prototype.slice.call(document.querySelectorAll("a[href]")).filter(function (a) {
        return /(^|\/)cv\/index(_it|_es)?\.html$/.test(a.getAttribute("href") || "");
    });
    cvLinks.forEach(function (a) {
        a.dataset.cvBase = a.getAttribute("href").replace(/index(_it|_es)?\.html$/, "");
    });

    function currentLang() {
        var lang = document.documentElement.getAttribute("lang");
        return lang === "it" || lang === "es" ? lang : "en";
    }

    function t(key) {
        var lang = currentLang();
        if (lang === "it") return IT[key] !== undefined ? IT[key] : (EN_EXTRA[key] || key);
        if (lang === "es") return ES[key] !== undefined ? ES[key] : (EN_EXTRA[key] || key);
        return EN_EXTRA[key] || key;
    }

    /**
     * @description Applies a language: swaps every [data-i18n] element,
     *   updates <html lang>, the flag, document title and accessible labels.
     * @param {string} lang - "en", "it" or "es".
     * @returns {void} Nothing.
     */
    function applyLang(lang) {
        if (lang !== "it" && lang !== "es") lang = "en";
        document.documentElement.setAttribute("lang", lang);
        els.forEach(function (el) {
            var key = el.getAttribute("data-i18n");
            if (lang === "it" && IT[key] !== undefined) {
                // innerHTML (not textContent) because cookie.text contains a link
                // and several strings contain "&amp;". All strings are authored
                // in this file, so no untrusted content is injected.
                el.innerHTML = IT[key];
            } else if (lang === "es" && ES[key] !== undefined) {
                el.innerHTML = ES[key];
            } else {
                el.innerHTML = el.dataset.i18nEn;
            }
        });
        if (langFlag) langFlag.textContent = FLAGS[lang] || FLAGS.en;
        if (langBtn) {
            langBtn.setAttribute("aria-label", t("lang.action"));
            langBtn.setAttribute("title", t("lang.action"));
        }
        var titles = TITLES[document.documentElement.dataset.page];
        if (titles) document.title = titles[lang] || titles.en;
        var cvFile = lang === "it" ? "index_it.html" : lang === "es" ? "index_es.html" : "index.html";
        cvLinks.forEach(function (a) { a.setAttribute("href", a.dataset.cvBase + cvFile); });
        // Refresh the theme toggle label in the new language.
        if (window.__applyTheme) window.__applyTheme(document.documentElement.getAttribute("data-theme") || "dark");
        // Refresh dynamic demos/labels in the new language.
        if (window.__refreshApprovals) window.__refreshApprovals();
        if (window.__refreshAthenaFeature) window.__refreshAthenaFeature();
        if (window.__refreshAthenaSuggestion) window.__refreshAthenaSuggestion();
        if (window.__refreshAkerus) window.__refreshAkerus();
        if (window.__refreshEsgate) window.__refreshEsgate();
        try {
            localStorage.setItem(STORAGE_KEY, lang);
        } catch (e) {
            // Ignore storage errors: the language still applies to this session.
        }
    }

    function readLang() {
        try {
            var saved = localStorage.getItem(STORAGE_KEY);
            return saved === "it" || saved === "es" ? saved : "en";
        } catch (e) {
            return "en";
        }
    }

    // Expose a tiny API for debugging and the dynamic demos.
    window.__i18n = { t: t, apply: applyLang, current: currentLang };

    if (langBtn) {
        langBtn.addEventListener("click", function () {
            var next = (LANGS.indexOf(currentLang()) + 1) % LANGS.length;
            applyLang(LANGS[next]);
        });
    }

    // Apply the saved (or default English) language on boot.
    applyLang(readLang());
})();
