/* ============================================================
   PAGINA SKYFLY: stepper metriche, righe selezionabili, giorni
   calendario, fasi del flusso e strumenti collegati.
   ============================================================ */
(function () {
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
})();
