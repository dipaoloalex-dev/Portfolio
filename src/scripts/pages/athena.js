/* ============================================================
   PAGINA ATHENA: righe funzionalità selezionabili + widget
   suggerimento audit.
   ============================================================ */
(function () {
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
    }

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
    }
})();
