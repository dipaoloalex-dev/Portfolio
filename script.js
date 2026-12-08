/**
 * @file script.js
 * @brief Interactive behaviour for the Alex Di Paolo portfolio.
 * @details Handles five independent concerns:
 *          1. Reveal-on-scroll animations (.animate-on-scroll).
 *          2. Lucide icon initialisation.
 *          3. Project-card micro-interactions (Athena QR, Easy Work approval,
 *             Sky Fly counters).
 *          4. Highlighting the navigation link of the section in view.
 *          5. Hiding the fixed navbar while scrolling down.
 *          The file is loaded with defer from index.html, so the HTML is already
 *          parsed when it runs. It reads IDs/classes from index.html and relies on
 *          transitions defined in style.css; cookie logic lives in cookie_banner.js.
 * @author [Your Name]
 * @date 2026-11-26
 */

/*
 * Central configuration object exposed on window so other scripts can read or
 * override values. The defaults are merged with any existing window.__CONFIG,
 * which lets a page customise the behaviour without editing this file.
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
    // Any pre-existing configuration overrides the defaults above.
    window.__CONFIG || {}
);

/* ============================================================
   1. REVEAL-ON-SCROLL ANIMATIONS
   Elements marked .animate-on-scroll stay paused until an
   IntersectionObserver adds .animate when they enter the viewport.
   ============================================================ */
(function () {
    // Create an inline <style> element that controls animation play/pause.
    const style = document.createElement("style");
    style.textContent = `
/* Default state: the animation stays paused until the element is visible. */
.animate-on-scroll { animation-play-state: paused !important; }

/* When JS adds .animate, the animation starts running. */
.animate-on-scroll.animate { animation-play-state: running !important; }
`;
    // Attach the rules to <head> so they apply immediately.
    document.head.appendChild(style);

    // true = animate each element only once, then stop observing it.
    const once = true;

    // Create a single shared observer and reuse it for every card/section.
    if (!window.__inViewIO) {
        window.__inViewIO = new IntersectionObserver((entries) => {
            // entries contains every observed element whose visibility changed.
            entries.forEach((entry) => {
                // Only act when at least part of the element is on screen.
                if (entry.isIntersecting) {
                    // The actual DOM element that triggered the observer.
                    const el = entry.target;

                    // Switch the CSS animation from paused to running.
                    el.classList.add("animate");

                    // complete() adds .anim-complete, which resets filter/animation
                    // in style.css so mobile text does not stay blurred.
                    const complete = () => el.classList.add("anim-complete");
                    // Prefer the real animationend event.
                    el.addEventListener("animationend", complete, { once: true });

                    // Read the computed animation timing to build a fallback timer.
                    const cs = getComputedStyle(el);
                    // animationDelay/animationDuration are strings like "0.3s".
                    const delay = parseFloat(cs.animationDelay) || 0;
                    const duration = parseFloat(cs.animationDuration) || 0;
                    // Safety net: if animationend never fires (e.g. tab is backgrounded),
                    // apply the final state after delay + duration + 100ms.
                    window.setTimeout(complete, (delay + duration) * 1000 + 100);

                    // One-shot behaviour: stop observing after the first trigger.
                    if (once) window.__inViewIO.unobserve(el);
                }
            });
        // Observe when 20% is visible and use the configured margin from CONFIG.
        }, { threshold: window.__CONFIG.inViewThreshold, rootMargin: window.__CONFIG.inViewRootMargin });
    }

    /**
     * @description Starts observing every element that matches a selector so
     *   its entrance animation runs when it enters the viewport.
     * @param {string} [selector=".animate-on-scroll"] - CSS selector of the elements to observe.
     * @returns {void} Nothing.
     * @example
     * window.initInViewAnimations();
     * window.initInViewAnimations(".fade-in");
     */
    window.initInViewAnimations = function (selector = ".animate-on-scroll") {
        // observe() is idempotent: observing the same element twice is harmless.
        document.querySelectorAll(selector).forEach((el) => {
            window.__inViewIO.observe(el);
        });
    };

    // Start once the DOM is ready, so every .animate-on-scroll element exists.
    document.addEventListener("DOMContentLoaded", () => initInViewAnimations());
})();

/* ============================================================
   2. LUCIDE ICONS
   ============================================================ */

// Replace every <i data-lucide="..."> placeholder in the document with its SVG.
lucide.createIcons();

/* ============================================================
   3. PROJECT-CARD MICRO-INTERACTIONS
   Athena QR zoom, Easy Work approval toggle and Sky Fly counters.
   ============================================================ */
(function () {
    /**
     * @description Wires a click toggle on a zoomable card preview. The click
     *   switches the .qr-zoomed class and keeps ARIA state in sync.
     * @param {string} id - ID of the button element in index.html.
     * @param {string} labelZoom - Accessible label used while zoomed out.
     * @param {string} labelUnzoom - Accessible label used while zoomed in.
     * @returns {void} Nothing.
     * @example
     * bindZoom("athenaQrBtn", "Zoom QR", "Shrink QR");
     */
    function bindZoom(id, labelZoom, labelUnzoom) {
        // Find the button; it may not exist on every page.
        const btn = document.getElementById(id);
        // Silently skip when the card is absent.
        if (!btn) return;
        // Toggle zoom on every click.
        btn.addEventListener("click", () => {
            // classList.toggle returns true when the class was added.
            const zoomed = btn.classList.toggle("qr-zoomed");
            // Tell assistive technology whether the preview is expanded.
            btn.setAttribute("aria-pressed", String(zoomed));
            // Swap the accessible label between "zoom in" and "zoom out".
            btn.setAttribute("aria-label", zoomed ? labelUnzoom : labelZoom);
        });
    }

    // Athena Museum Pass QR code.
    bindZoom("athenaQrBtn", "Ingrandisci QR Museum Pass", "Rimpicciolisci QR Museum Pass");
    // Akerus PDF report preview (same visual behaviour as the QR).
    bindZoom("akerusPdfBtn", "Ingrandisci anteprima PDF report", "Rimpicciolisci anteprima PDF report");

    // Easy Work approval demo: button + status pill in the card.
    const approvalBtn = document.getElementById("managerApprovalBtn");
    const statusPill = document.getElementById("leaveStatusPill");
    if (approvalBtn) {
        // Text lines inside the button that change with the state.
        const textEl = approvalBtn.querySelector(".approval-text");
        const subEl = approvalBtn.querySelector(".approval-sub");

        // Click toggles between approved and denied.
        approvalBtn.addEventListener("click", () => {
            // Read the current state from the CSS class.
            const isApproved = approvalBtn.classList.contains("is-approved");
            // The next state is the opposite.
            const nowApproved = !isApproved;

            // CSS shows the check icon in .is-approved and the x icon in .is-denied.
            approvalBtn.classList.toggle("is-approved", nowApproved);
            approvalBtn.classList.toggle("is-denied", !nowApproved);
            // Keep the pressed state accessible.
            approvalBtn.setAttribute("aria-pressed", String(nowApproved));

            // Update the two text lines without touching the icons.
            if (textEl) textEl.textContent = nowApproved ? "Manager approved" : "Manager not approved";
            if (subEl) subEl.textContent = nowApproved ? "09 Jun · 10:12" : "09 Jun · 10:14 · Rejected";

            // Keep the status pill consistent: yellow Pending or red Rejected.
            if (statusPill) {
                statusPill.textContent = nowApproved ? "Pending" : "Rejected";
                statusPill.classList.toggle("bg-yellow-500/15", nowApproved);
                statusPill.classList.toggle("text-yellow-400", nowApproved);
                statusPill.classList.toggle("bg-red-500/15", !nowApproved);
                statusPill.classList.toggle("text-red-400", !nowApproved);
            }
        });
    }

    /**
     * @description Formats a counter value with thousands separators and
     *   appends the optional unit.
     * @param {number|string} value - Numeric value to display.
     * @param {string} unit - Suffix such as " h" (may be empty).
     * @returns {string} The formatted value, e.g. "1,240 h".
     * @example
     * formatSky(1240, " h"); // "1,240 h"
     */
    function formatSky(value, unit) {
        // toLocaleString("en-US") produces 1,240 instead of 1240.
        const grouped = Number(value).toLocaleString("en-US");
        // Append the unit exactly as provided.
        return grouped + unit;
    }

    // Each .sky-metric is an independent counter with its own limits.
    document.querySelectorAll(".sky-metric").forEach((metric) => {
        // The element that displays the number.
        const valueEl = metric.querySelector(".sky-value");
        // Skip a malformed metric instead of throwing.
        if (!valueEl) return;
        // Read limits from data-* attributes, falling back to window.__CONFIG.
        const step = parseInt(metric.dataset.step || String(window.__CONFIG.skyDefaultStep), 10);
        const min = parseInt(metric.dataset.min || String(window.__CONFIG.skyDefaultMin), 10);
        const max = parseInt(metric.dataset.max || String(window.__CONFIG.skyDefaultMax), 10);
        const unit = metric.dataset.unit || "";
        // Current value kept in a local variable for fast updates.
        let current = parseInt(metric.dataset.value || "0", 10);

        // Wire both arrow buttons (data-dir="1" up, data-dir="-1" down).
        metric.querySelectorAll(".sky-btn").forEach((btn) => {
            btn.addEventListener("click", (e) => {
                // Stop the click from bubbling to other card handlers.
                e.stopPropagation();
                // Direction multiplier: 1 or -1.
                const dir = parseInt(btn.dataset.dir || "1", 10);
                // Add/subtract the step and clamp the result between min and max.
                current = Math.min(max, Math.max(min, current + dir * step));
                // Persist the value so other code can read it.
                metric.dataset.value = String(current);
                // Refresh the visible number.
                valueEl.textContent = formatSky(current, unit);
                // Restart the CSS "bump" flash: remove, force reflow, add again.
                valueEl.classList.remove("bump");
                void valueEl.offsetWidth;
                valueEl.classList.add("bump");
                // Remove the class after the configured duration.
                window.setTimeout(() => valueEl.classList.remove("bump"), window.__CONFIG.bumpMs);
            });
        });
    });
})();

/* ============================================================
   4. ACTIVE NAVIGATION LINK
   Highlights the nav link whose section is crossing the middle
   of the viewport, using the data-nav attributes in index.html.
   ============================================================ */
(function () {
    // Collect all navigation links (Home, Projects, Process, Contact).
    const links = Array.from(document.querySelectorAll(".site-nav-link"));
    // Skip the whole feature if there is no nav or no IntersectionObserver.
    if (!links.length || !("IntersectionObserver" in window)) return;

    // Lookup table id -> link, useful for quick access/debugging; setActive()
    // still loops over all links so it can clear the previously active one.
    const byId = {};
    links.forEach((a) => {
        byId[a.getAttribute("data-nav")] = a;
    });

    /**
     * @description Applies the active styles to the link matching a section id
     *   and removes them from all the others.
     * @param {string} id - Section id, e.g. "projects".
     * @returns {void} Nothing.
     * @example
     * setActive("projects");
     */
    function setActive(id) {
        links.forEach((a) => {
            // on is true only for the link whose data-nav matches the section.
            const on = a.getAttribute("data-nav") === id;
            // .is-active is styled in style.css for both dark and light themes;
            a.classList.toggle("is-active", on);
            // Keep the legacy Tailwind helpers out: theme-aware CSS owns the look.
            a.classList.remove("bg-white/10", "text-white", "text-zinc-400");
            // aria-current tells screen readers which section is current.
            if (on) a.setAttribute("aria-current", "true");
            else a.removeAttribute("aria-current");
        });
    }

    // A narrow band around the viewport centre decides which section is active.
    const io = new IntersectionObserver(
        (entries) => {
            entries.forEach((entry) => {
                // The section entering the band becomes the active one.
                if (entry.isIntersecting) setActive(entry.target.id);
            });
        },
        // -40% top + -55% bottom leaves a 5% detection band near the centre.
        { rootMargin: "-40% 0px -55% 0px", threshold: 0 }
    );

    // Observe only the four sections that have a matching nav link.
    ["home", "projects", "process", "contact"].forEach((id) => {
        const el = document.getElementById(id);
        if (el) io.observe(el);
    });
})();

/* ============================================================
   5. HIDE NAVBAR ON SCROLL DOWN
   The fixed navbar stays visible near the top; below 120px it
   hides while scrolling down and returns when scrolling up.
   ============================================================ */
(function () {
    // The fixed header that receives .nav-hidden.
    const nav = document.getElementById("siteNav");
    // Skip if this page has no navbar.
    if (!nav) return;
    // Keep the navbar visible for the first 120 pixels of the page.
    const HIDE_AFTER = 120;
    // Remember the previous scroll position to detect direction.
    let lastY = window.scrollY || 0;
    // Prevents scheduling more than one animation-frame update at a time.
    let ticking = false;

    /**
     * @description Reads the current scroll position and toggles .nav-hidden:
     *   hidden when scrolling down after the threshold, visible otherwise.
     * @returns {void} Nothing.
     * @example
     * update();
     */
    function update() {
        // Release the frame lock so the next scroll event can schedule again.
        ticking = false;
        // Current vertical scroll offset.
        const y = window.scrollY || 0;
        // Direction: true when the user moved down since the last update.
        const goingDown = y > lastY;
        // Hide only below the threshold AND while moving down; otherwise show.
        if (y > HIDE_AFTER && goingDown) nav.classList.add("nav-hidden");
        else nav.classList.remove("nav-hidden");
        // Store the position for the next comparison.
        lastY = y;
    }

    window.addEventListener(
        "scroll",
        () => {
            // Throttle with requestAnimationFrame: at most one update per frame.
            if (!ticking) {
                ticking = true;
                window.requestAnimationFrame(update);
            }
        },
        // passive: true tells the browser this listener never calls preventDefault(),
        // which keeps scrolling smooth.
        { passive: true }
    );
})();

/* ============================================================
   6. THEME TOGGLE (dark / light)
   The theme lives on <html data-theme="..."> and is styled in
   style.css (section 12). The choice is persisted in localStorage;
   default is dark, like the original design.
   ============================================================ */
(function () {
    // localStorage key for the visitor's theme choice.
    var STORAGE_KEY = "portfolio-theme";
    // <html> carries data-theme so CSS can switch palettes.
    var root = document.documentElement;
    // Button + its accessible label/pressed state.
    var btn = document.getElementById("themeBtn");
    if (!btn) return;

    /**
     * @description Reads the saved theme, falling back to "dark".
     * @returns {string} "dark" or "light".
     */
    function readTheme() {
        try {
            var saved = localStorage.getItem(STORAGE_KEY);
            if (saved === "light" || saved === "dark") return saved;
        } catch (e) {
            // Storage unavailable (private mode): fall through to default.
        }
        return "dark";
    }

    /**
     * @description Applies a theme: sets data-theme, the meta theme-color,
     *   and keeps the toggle button accessible state in sync.
     * @param {string} theme - "dark" or "light".
     * @returns {void} Nothing.
     */
    function applyTheme(theme) {
        root.setAttribute("data-theme", theme);
        // Keep the mobile browser UI in sync with the page background.
        var meta = document.querySelector('meta[name="theme-color"]');
        if (meta) meta.setAttribute("content", theme === "light" ? "#eef2f7" : "#09090b");
        // aria-pressed = true means "light mode is on".
        var isLight = theme === "light";
        btn.setAttribute("aria-pressed", String(isLight));
        // Label always describes the action (the theme you switch TO).
        var label = isLight
            ? (window.__i18n && window.__i18n.t("theme.toDark")) || "Passa al tema scuro"
            : (window.__i18n && window.__i18n.t("theme.toLight")) || "Passa al tema chiaro";
        btn.setAttribute("aria-label", label);
        try {
            localStorage.setItem(STORAGE_KEY, theme);
        } catch (e) {
            // Ignore storage errors: the theme still applies to this session.
        }
    }

    // Toggle on click.
    btn.addEventListener("click", function () {
        var next = root.getAttribute("data-theme") === "light" ? "dark" : "light";
        applyTheme(next);
    });

    // Apply the saved (or default) theme as early as possible.
    applyTheme(readTheme());
    // Expose for the i18n module, which refreshes the aria-label on language change.
    window.__applyTheme = applyTheme;
})();

/* ============================================================
   7. INTERNATIONALIZATION (IT default / EN)
   Every translatable element carries data-i18n="key". The Italian
   copy lives directly in index.html (default); this module holds
   the English strings, swaps text on demand and persists the
   choice in localStorage ("portfolio-lang", default "it").
   Demo mock-up internals (ticket rows, maps, KPIs) intentionally
   stay in English: they depict product UIs, as in the reference.
   ============================================================ */
(function () {
    // localStorage key for the visitor's language choice.
    var STORAGE_KEY = "portfolio-lang";

    /**
     * English strings keyed by the data-i18n attributes in index.html.
     * Italian is the HTML default, so only English needs a dictionary.
     */
    var EN = {
        "nav.home": "Home",
        "nav.projects": "Projects",
        "nav.process": "Process",
        "nav.contact": "Contact",
        "hero.role": "Software Developer - IT System Designer",
        "hero.f1t": "Full-Stack Development",
        "hero.f1d": "Software Developer and IT System Designer with experience in designing and developing complex web ecosystems within engineering environments.",
        "hero.f2t": "Software Architecture &amp; SDLC",
        "hero.f2d": "Backed by a strong academic and professional background, I manage the entire software development life cycle (SDLC), from architecture to production deployment.",
        "hero.f3t": "Scalable Platform Engineering",
        "hero.f3d": "I build custom management platforms that combine structural robustness, scalability, and interoperability with an excellent end-user experience.",
        "hero.badgeKicker": "Specialization",
        "hero.badgeTitle": "Enterprise Platforms \u2022 SDLC \u2022 Scalable",
        "projects.eyebrow": "MY PROJECTS",
        "p1.desc": "Intelligent system for ticket classification and prioritization for enterprise support.",
        "p2.desc": "Multi-level platform centralizing sales, management, and access control for museum services.",
        "p3.desc": "All-in-one cloud platform for business process digitization, with web and native mobile apps.",
        "p4.desc": "Software modules for digitizing operational logs and service requests in wastewater treatment.",
        "p5.desc": "End-to-end management system for the international trading of aeronautical spare parts.",
        "p6.btn": "Contact",
        "p6.desc": "Corporate WordPress website with single-page navigation and a fully custom contact form.",
        "p7.desc": "Platform for collecting, assessing, and tracing ESG parameters with deterministic reproducibility.",
        "p8.desc": "Multi-tenant IoT platform for devices, telemetry, alarms and live geographic maps.",
        "process.eyebrow": "FROM OFFLINE TO ONLINE",
        "process.titleA": "A website is essential",
        "process.titleB": "for your business",
        "process.intro": "It increases your chances of selling your products and services. Here are the main advantages of going online.",
        "process.s1tag": "Why do you need a website?",
        "process.s1title": "Benefits of going online",
        "process.s1i1": "Track your statistics",
        "process.s1i2": "Understand your website's impact",
        "process.s1i3": "Give your business credibility",
        "process.s1i4": "Digitize your business",
        "process.s1i5": "Monetize your website",
        "process.s1i6": "Rank on Google",
        "process.s1i7": "Support your project online",
        "process.s2tag": "Managing a service business?",
        "process.s2title": "Common problems",
        "process.s2i1": "Late product purchases",
        "process.s2i2": "Last-minute cancellations",
        "process.s2i3": "Overlapping staff availability",
        "process.s2i4": "Messy appointment calendar",
        "process.s2i5": "Bookings scattered across social media",
        "process.s3tag": "Ready to automate?",
        "process.s3titleA": "All",
        "process.s3titleB": "automated",
        "process.s3webSub": "Appointments &amp; purchases",
        "process.s3site": "Website",
        "process.s3siteSub": "Customers from social, phone &amp; web",
        "process.s3manual": "Manual booking",
        "process.s3manualSub": "No more last-minute chaos",
        "contact.eyebrow": "CONTACT",
        "contact.title": "Let's build something together",
        "contact.sub": "Whether it's a project, a collaboration, or just a hello, I'd love to hear from you.",
        "footer.cookies": "Cookie preferences",
        "footer.rights": "\u00A9 2026 Alex Di Paolo. All rights reserved.",
        "cookie.title": "Cookies &amp; Privacy",
        "cookie.text": "This portfolio uses anonymous analytics cookies (Google Analytics) to understand how visitors use the site. No personal data is stored or sold. When you decide to get in touch \u2014 with your phone number on <a href=\"https://wa.me/393314643804\" target=\"_blank\" rel=\"noopener noreferrer\">WhatsApp</a> or your email address \u2014 your details are used only to reply to you.",
        "cookie.accept": "Accept all",
        "cookie.necessary": "Only necessary",
        "cookie.manage": "Manage preferences",
        "cookie.prefsTitle": "Cookie Preferences",
        "cookie.prefsIntro": "Choose which cookies you allow. Necessary cookies are always active because the site cannot work without them.",
        "cookie.reqName": "Necessary",
        "cookie.reqDesc": "Required for the site to function and to remember your consent choice.",
        "cookie.always": "Always active",
        "cookie.anaName": "Analytics",
        "cookie.anaDesc": "Anonymous statistics (Google Analytics 4) about how visitors use the portfolio. No personal data is collected.",
        "cookie.save": "Save preferences",
        "theme.toLight": "Switch to light theme",
        "theme.toDark": "Switch to dark theme",
        "lang.action": "Switch to Italian"
    };

    // Italian labels used for theme/menu buttons (HTML default is Italian,
    // but the label must be restored when switching back from English).
    var IT_EXTRA = {
        "theme.toLight": "Passa al tema chiaro",
        "theme.toDark": "Passa al tema scuro",
        "lang.action": "Passa all'inglese"
    };

    // All elements with data-i18n, captured once (the DOM is static).
    var els = Array.prototype.slice.call(document.querySelectorAll("[data-i18n]"));
    // Remember each element's original (Italian) HTML on first run so we can
    // restore it exactly, including nested markup like the "&" in titles.
    els.forEach(function (el) {
        if (el.dataset.i18nIt === undefined) el.dataset.i18nIt = el.innerHTML;
    });

    var langBtn = document.getElementById("langBtn");
    var langFlag = document.getElementById("langFlag");

    /**
     * @description Looks up a UI string for the language switcher itself.
     * @param {string} key - Dictionary key (e.g. "theme.toDark").
     * @returns {string} The translated string.
     */
    function t(key) {
        var lang = currentLang();
        if (lang === "en") return EN[key] || key;
        return IT_EXTRA[key] || key;
    }

    /**
     * @description Returns the active language ("it" default).
     * @returns {string} "it" or "en".
     */
    function currentLang() {
        return document.documentElement.getAttribute("lang") === "en" ? "en" : "it";
    }

    /**
     * @description Applies a language: swaps every [data-i18n] element,
     *   updates <html lang>, the flag (which always shows the CURRENT
     *   language) and the accessible labels. Persists the choice.
     * @param {string} lang - "it" or "en".
     * @returns {void} Nothing.
     */
    function applyLang(lang) {
        if (lang !== "en") lang = "it";
        document.documentElement.setAttribute("lang", lang);
        els.forEach(function (el) {
            var key = el.getAttribute("data-i18n");
            if (lang === "en" && EN[key] !== undefined) {
                // innerHTML (not textContent) because cookie.text contains a link
                // and several strings contain "&amp;". All strings are authored
                // in this file, so no untrusted content is injected.
                el.innerHTML = EN[key];
            } else {
                el.innerHTML = el.dataset.i18nIt;
            }
        });
        // The flag always shows the CURRENT language; the button label names
        // the action (the language you switch TO).
        if (langFlag) langFlag.textContent = lang === "en" ? "🇬🇧" : "🇮🇹";
        if (langBtn) langBtn.setAttribute("aria-label", t("lang.action"));
        // Refresh the theme toggle label in the new language.
        if (window.__applyTheme) window.__applyTheme(document.documentElement.getAttribute("data-theme") || "dark");
        try {
            localStorage.setItem(STORAGE_KEY, lang);
        } catch (e) {
            // Ignore storage errors: the language still applies to this session.
        }
    }

    /**
     * @description Reads the saved language, defaulting to Italian.
     * @returns {string} "it" or "en".
     */
    function readLang() {
        try {
            return localStorage.getItem(STORAGE_KEY) === "en" ? "en" : "it";
        } catch (e) {
            return "it";
        }
    }

    // Expose a tiny API for debugging and for the theme module above.
    window.__i18n = { t: t, apply: applyLang, current: currentLang };

    // Direct switch: every click toggles to the other language.
    if (langBtn) {
        langBtn.addEventListener("click", function () {
            applyLang(currentLang() === "en" ? "it" : "en");
        });
    }

    // Apply the saved (or default Italian) language on boot.
    applyLang(readLang());
})();
