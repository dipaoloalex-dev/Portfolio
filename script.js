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

    // Akerus hero showcase: toggle the signed state, hide/show the frozen-data
    // panel and keep the intervention pills in sync as a mini checklist.
    document.querySelectorAll("[data-akerus-sign]").forEach((btn) => {
        btn.addEventListener("click", () => {
            const next = btn.getAttribute("aria-pressed") !== "true";
            btn.setAttribute("aria-pressed", String(next));
            btn.classList.toggle("is-green", next);
            btn.classList.toggle("is-red", !next);
            btn.textContent = next ? "✓ Firmato · snapshot 10:42" : "Non firmato";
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
            status.textContent = done === all ? "Intervento pronto per la chiusura" : done + " di " + all + " passi completati";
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
    document.querySelectorAll("[data-esgate-cycle]").forEach((row) => {
        const state = row.querySelector(".esgate-state");
        if (!state) return;
        const states = [
            ["is-true", "Vero"],
            ["is-false", "Falso"],
            ["is-unknown", "Da verificare"],
        ];
        const cycle = () => {
            let idx = states.findIndex(([cls]) => state.classList.contains(cls));
            idx = (idx + 1) % states.length;
            states.forEach(([cls]) => state.classList.remove(cls));
            state.classList.add(states[idx][0]);
            state.textContent = states[idx][1];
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
                status.classList.toggle("is-true", allOk);
                status.classList.toggle("is-unknown", !allOk);
                status.classList.remove("is-false");
                status.textContent = allOk ? "Completo" : "Parziale";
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
            var isIt = document.documentElement.getAttribute("lang") === "it";
            var key = playing ? stopKey : watchKey;
            var en = playing ? "Stop the flow" : "Watch the flow";
            var it = playing ? "Ferma il flusso" : "Guarda il flusso";
            playLabel.setAttribute("data-i18n", key);
            playLabel.dataset.i18nEn = en;
            playLabel.textContent = isIt ? it : en;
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
        "p2.desc": "Piattaforma multi-tenant per vendere, gestire e validare abbonamenti museali.",
        "p3.desc": "Piattaforma cloud all-in-one per la digitalizzazione dei processi aziendali, con app web e mobile native.",
        "p4.desc": "Moduli software per la digitalizzazione di registri operativi e richieste di intervento nella depurazione delle acque.",
        "p5.desc": "Gestionale verticale per il commercio internazionale di ricambi aeronautici.",
        "p6.desc": "Sito corporate WordPress single-page: identità, servizi, privacy policy, cookie consent e carta intestata ISO 27001.",
        "p6.btn": "Contatti",
        "p7.desc": "Piattaforma per raccogliere, valutare e tracciare i parametri ESG con riproducibilità deterministica.",
        "card.tagMuseum": "Museo",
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
                ? "Easy Work — Piattaforma gestionale | Alex Di Paolo"
                : "Easy Work — Business Management Platform | Alex Di Paolo";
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
