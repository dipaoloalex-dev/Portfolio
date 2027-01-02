/* ============================================================
   DEMO DELLA HOME
   Interruttore approvazione Easy Work, totale documento SkyFly, card Kairos.
   ============================================================ */
(function () {
    // Demo approvazione Easy Work: ogni .approval-toggle lavora nel proprio
    // ambito [data-approval-demo], aggiornando etichette e pillola di stato.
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
            approvalBtn.classList.toggle("is-approved", nowApproved);
            approvalBtn.classList.toggle("is-denied", !nowApproved);
            approvalBtn.setAttribute("aria-pressed", String(nowApproved));
            syncApproval(approvalBtn);
        });
        syncApproval(approvalBtn);
    });

    // Card SkyFly della home: stepper modificabile del totale documento nel pannello trasporto.
    document.querySelectorAll("[data-sky-doc-total]").forEach((box) => {
        const valueEl = box.querySelector(".sky-doc-total-value");
        if (!valueEl) return;
        const step = parseFloat(box.dataset.step || "100");
        const min = parseFloat(box.dataset.min || "0");
        const max = parseFloat(box.dataset.max || "999999");
        let current = parseFloat(box.dataset.value || "12480");
        const render = () => {
            valueEl.textContent = "$ " + current.toLocaleString("en-US", {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
            });
        };
        box.querySelectorAll(".sky-btn").forEach((btn) => {
            btn.addEventListener("click", (e) => {
                e.stopPropagation();
                const dir = parseInt(btn.dataset.dir || "1", 10);
                current = Math.min(max, Math.max(min, current + dir * step));
                box.dataset.value = String(current);
                render();
                valueEl.classList.remove("bump");
                void valueEl.offsetWidth;
                valueEl.classList.add("bump");
                window.setTimeout(() => valueEl.classList.remove("bump"), window.__CONFIG.bumpMs);
            });
        });
    });

    // Card Kairos della home: i riquadri servizio selezionabili aggiornano la nota del mock-up.
    document.querySelectorAll("[data-kairos-card]").forEach((card) => {
        const tiles = Array.from(card.querySelectorAll("[data-kairos-service]"));
        const notes = Array.from(card.querySelectorAll("[data-kairos-note]"));
        if (!tiles.length || !notes.length) return;
        const select = (key) => {
            tiles.forEach((tile) => {
                const on = tile.dataset.kairosService === key;
                tile.setAttribute("aria-pressed", String(on));
            });
            notes.forEach((note) => {
                note.hidden = note.dataset.kairosNote !== key;
            });
        };
        tiles.forEach((tile) => {
            tile.addEventListener("click", () => select(tile.dataset.kairosService));
        });
        const initial = tiles.find((tile) => tile.getAttribute("aria-pressed") === "true") || tiles[0];
        if (initial) select(initial.dataset.kairosService);
    });
})();

/* ============================================================
   DEMO PIATTAFORMA GESTIONALE (#suite)
   - Anagrafiche: la pillola di stato alterna Attivo <-> Lead
   - Acquisti e vendite: la pillola cicla Bozza -> Confermato -> Spedito -> Fatturato
   ============================================================ */
(function () {
    document.querySelectorAll("[data-suite-customer-status]").forEach((btn) => {
        const spans = btn.querySelectorAll("[data-i18n]");
        btn.addEventListener("click", () => {
            const nextActive = btn.getAttribute("aria-pressed") !== "true";
            btn.setAttribute("aria-pressed", String(nextActive));
            btn.classList.toggle("is-active", nextActive);
            btn.classList.toggle("is-lead", !nextActive);
            if (spans.length >= 2) {
                spans[0].hidden = !nextActive;
                spans[1].hidden = nextActive;
            }
        });
    });

    const DOC_STATES = ["is-draft", "is-confirmed", "is-shipped", "is-invoiced"];
    document.querySelectorAll("[data-suite-doc-status]").forEach((btn) => {
        const spans = Array.from(btn.querySelectorAll("[data-i18n]"));
        if (!spans.length) return;
        btn.addEventListener("click", () => {
            const next = (parseInt(btn.dataset.state || "0", 10) + 1) % spans.length;
            btn.dataset.state = String(next);
            DOC_STATES.forEach((cls, i) => btn.classList.toggle(cls, i === next));
            spans.forEach((span, i) => {
                span.hidden = i !== next;
            });
        });
    });
})();
