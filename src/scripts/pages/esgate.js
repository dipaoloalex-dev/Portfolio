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
