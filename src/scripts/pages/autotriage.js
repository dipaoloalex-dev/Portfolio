/* ============================================================
   PAGINA AUTOTRIAGE NLP: demo classificatore hero, stepper priorità,
   pillola priorità unificata e token priorità ibrida.
   ============================================================ */
(function () {
    var LABELS = {
        en: {
            "autotriage.cat.tech": "Technical",
            "autotriage.cat.admin": "Administrative",
            "autotriage.cat.sales": "Commercial",
            "autotriage.prio.high": "High",
            "autotriage.prio.medium": "Medium",
            "autotriage.prio.low": "Low",
        },
        it: {
            "autotriage.cat.tech": "Tecnico",
            "autotriage.cat.admin": "Amministrativo",
            "autotriage.cat.sales": "Commerciale",
            "autotriage.prio.high": "Alta",
            "autotriage.prio.medium": "Media",
            "autotriage.prio.low": "Bassa",
        },
        es: {
            "autotriage.cat.tech": "Técnico",
            "autotriage.cat.admin": "Administrativo",
            "autotriage.cat.sales": "Comercial",
            "autotriage.prio.high": "Alta",
            "autotriage.prio.medium": "Media",
            "autotriage.prio.low": "Baja",
        },
    };
    function atText(key) {
        var lang = document.documentElement.getAttribute("lang") || "en";
        return (LABELS[lang] && LABELS[lang][key]) || LABELS.en[key] || key;
    }
    function esc(value) {
        return String(value).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
    }
    var prioLevels = [
        { key: "autotriage.prio.low", cls: "is-low" },
        { key: "autotriage.prio.medium", cls: "is-medium" },
        { key: "autotriage.prio.high", cls: "is-high" },
    ];
    function syncPrioLevel(box) {
        var level = parseInt(box.dataset.value || "0", 10);
        if (isNaN(level)) level = 0;
        level = Math.max(0, Math.min(2, level));
        box.dataset.value = String(level);
        var label = box.querySelector("[data-at-prio-label]");
        if (!label) return;
        label.textContent = atText(prioLevels[level].key);
        label.className = "at-prio " + prioLevels[level].cls;
    }
    var prioBoxes = Array.prototype.slice.call(document.querySelectorAll("[data-at-prio-level]"));
    prioBoxes.forEach(function (box) {
        box.querySelectorAll(".sky-btn").forEach(function (btn) {
            btn.addEventListener("click", function (e) {
                e.stopPropagation();
                var dir = parseInt(btn.dataset.dir || "1", 10);
                var current = parseInt(box.dataset.value || "0", 10);
                box.dataset.value = String(Math.max(0, Math.min(2, current + dir)));
                syncPrioLevel(box);
            });
        });
        syncPrioLevel(box);
    });

    var demo = document.querySelector("[data-at-demo]");
    if (demo) {
        var samples = [
            { text: "Il server è down e non funzionano i servizi, urgenza!", cat: "tech", prio: "high", confidence: 60.1, probs: { high: 60.1, medium: 21.5, low: 18.3 }, keywords: ["server", "servizi", "down", "urgenza", "funzionano"] },
            { text: "Vorrei informazioni generiche sui vostri prodotti, senza urgenza.", cat: "sales", prio: "low", confidence: 78.0, probs: { high: 6.0, medium: 16.0, low: 78.0 }, keywords: ["informazioni", "prodotti", "senza", "urgenza"] },
            { text: "Ho problemi con il sistema fatturazione per emettere le fatture.", cat: "admin", prio: "medium", confidence: 65.0, probs: { high: 12.0, medium: 65.0, low: 23.0 }, keywords: ["fatturazione", "fatture", "problemi", "sistema"] },
            { text: "La connessione VPN è lenta e non riesco a lavorare da casa.", cat: "tech", prio: "medium", confidence: 58.4, probs: { high: 20.0, medium: 58.4, low: 21.6 }, keywords: ["VPN", "connessione", "lenta", "lavorare"] },
            { text: "Cliente importante che vuole annullare il contratto, gestire subito!", cat: "sales", prio: "high", confidence: 72.0, probs: { high: 72.0, medium: 20.0, low: 8.0 }, keywords: ["cliente", "contratto", "annullare", "subito"] },
        ];
        var current = 0;
        var ticketEl = demo.querySelector("[data-at-ticket-text]");
        var categoryEl = demo.querySelector("[data-at-category]");
        var priorityEl = demo.querySelector("[data-at-priority]");
        var confidenceEl = demo.querySelector("[data-at-confidence]");
        var confidenceBar = demo.querySelector("[data-at-confidence-bar]");
        var keywordsEl = demo.querySelector("[data-at-keywords]");
        var sampleBtns = Array.prototype.slice.call(demo.querySelectorAll("[data-at-sample]"));
        var resultTiles = Array.prototype.slice.call(demo.querySelectorAll(".at-result-tile"));
        function renderSample(index, animate) {
            var s = samples[index];
            if (!s) return;
            current = index;
            if (ticketEl) ticketEl.textContent = s.text;
            if (categoryEl) categoryEl.textContent = atText("autotriage.cat." + s.cat);
            if (priorityEl) {
                priorityEl.textContent = atText("autotriage.prio." + s.prio);
                priorityEl.className = "at-prio is-" + s.prio;
            }
            if (confidenceEl) confidenceEl.textContent = s.confidence.toFixed(1) + "%";
            if (confidenceBar) confidenceBar.style.width = s.confidence.toFixed(1) + "%";
            ["high", "medium", "low"].forEach(function (level) {
                var bar = demo.querySelector("[data-at-prob-" + level + "]");
                var val = demo.querySelector("[data-at-prob-" + level + "-val]");
                if (bar) bar.style.width = s.probs[level].toFixed(1) + "%";
                if (val) val.textContent = s.probs[level].toFixed(1) + "%";
            });
            if (keywordsEl) {
                keywordsEl.innerHTML = s.keywords.map(function (word) {
                    return '<span class="at-keyword">' + esc(word) + "</span>";
                }).join("");
            }
            sampleBtns.forEach(function (btn) {
                btn.classList.toggle("is-active", parseInt(btn.dataset.atSample, 10) === index);
                btn.setAttribute("aria-pressed", String(parseInt(btn.dataset.atSample, 10) === index));
            });
            if (animate) {
                if (ticketEl) {
                    ticketEl.classList.remove("is-refreshing");
                    void ticketEl.offsetWidth;
                    ticketEl.classList.add("is-refreshing");
                    window.setTimeout(function () { ticketEl.classList.remove("is-refreshing"); }, 550);
                }
                resultTiles.forEach(function (tile) {
                    tile.classList.remove("at-bump");
                    void tile.offsetWidth;
                    tile.classList.add("at-bump");
                    window.setTimeout(function () { tile.classList.remove("at-bump"); }, 600);
                });
            }
        }

        sampleBtns.forEach(function (btn) {
            btn.addEventListener("click", function () {
                renderSample(parseInt(btn.dataset.atSample, 10), true);
            });
        });
        var replayBtn = demo.querySelector("[data-at-replay]");
        if (replayBtn) replayBtn.addEventListener("click", function () { renderSample(current, true); });
        renderSample(0, false);
    }

    // Card classificazione unificata: la pillola priorità alterna Alta <-> Bassa.
    document.querySelectorAll("[data-at-f3-priority]").forEach(function (btn) {
        btn.addEventListener("click", function () {
            var low = btn.getAttribute("aria-pressed") !== "true";
            btn.setAttribute("aria-pressed", String(low));
            btn.classList.toggle("is-high", !low);
            btn.classList.toggle("is-low", low);
            var spans = btn.querySelectorAll("[data-i18n]");
            if (spans.length >= 2) {
                spans[0].hidden = low;
                spans[1].hidden = !low;
            }
        });
    });

    // Pulsanti token della priorità ibrida nella card funzionalità.
    document.querySelectorAll("[data-at-token]").forEach(function (btn) {
        btn.addEventListener("click", function () {
            const on = btn.getAttribute("aria-pressed") !== "true";
            btn.setAttribute("aria-pressed", String(on));
            btn.classList.toggle("is-active", on);
        });
    });
})();

/* ============================================================
   TESTO TICKET MODIFICABILE (card funzionalità)
   Il testo del ticket in "Un ticket alla volta" è modificabile solo
   a scopo dimostrativo; mantiene aggiornato il contatore caratteri.
   ============================================================ */
(function () {
    var editable = document.querySelector("[data-at-editable-ticket]");
    if (!editable) return;
    var counter = document.querySelector("[data-at-edit-count]");
    function updateCount() {
        if (counter) counter.textContent = editable.textContent.length + " / 10.000";
    }
    editable.addEventListener("input", updateCount);
    editable.addEventListener("paste", function (e) {
        e.preventDefault();
        var text = (e.clipboardData || window.clipboardData).getData("text");
        if (text) document.execCommand("insertText", false, text);
    });
    updateCount();
})();
