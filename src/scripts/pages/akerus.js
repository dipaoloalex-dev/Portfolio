/* ============================================================
   PAGINA AKERUS: interruttore firma registro, fasce turni, righe
   metodo e checklist di chiusura.
   ============================================================ */
(function () {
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
})();
