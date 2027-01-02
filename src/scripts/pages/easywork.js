/* ============================================================
   PAGINA EASY WORK: interruttore timbratura e stepper ore lavorate
   ============================================================ */
(function () {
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
})();

/* ============================================================
   STATO ORDINE FORNITORE (card Acquisti e vendite)
   Un clic sulla pillola alterna Bozza <-> Confermato.
   ============================================================ */
(function () {
    document.querySelectorAll("[data-easywork-order-status]").forEach((btn) => {
        const spans = btn.querySelectorAll("[data-i18n]");
        btn.addEventListener("click", () => {
            const confirmed = btn.getAttribute("aria-pressed") !== "true";
            btn.setAttribute("aria-pressed", String(confirmed));
            btn.classList.toggle("is-green", confirmed);
            btn.classList.toggle("is-amber", !confirmed);
            if (spans.length >= 2) {
                spans[0].hidden = confirmed;
                spans[1].hidden = !confirmed;
            }
        });
    });
})();
