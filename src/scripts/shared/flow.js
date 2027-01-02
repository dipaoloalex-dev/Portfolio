/* ============================================================
   DEMO FLUSSO OPERATIVO (tutte le pagine progetto)
   "Guarda il flusso" fa scorrere le fasi mentre è in riproduzione e
   cambia etichetta tra Guarda / Ferma.
   ============================================================ */
(function () {
    const flow = document.querySelector("[data-flow-demo], [data-athena-flow]");
    const playBtn = document.querySelector("[data-flow-play]");
    if (!flow) return;

    const steps = Array.from(flow.querySelectorAll("[data-flow-step]"));
    const playLabel = playBtn ? playBtn.querySelector("[data-i18n]") : null;
    let timer = null;
    let current = 0;

    function setStep(index) {
        current = index;
        steps.forEach((step, i) => {
            step.classList.toggle("is-active", i === index);
            step.classList.toggle("is-done", i < index);
        });
    }

    function setPlayLabel(playing) {
        if (!playLabel) return;
        var lang = document.documentElement.getAttribute("lang");
        var en = playing ? "Stop the flow" : "Watch the flow";
        var it = playing ? "Ferma il flusso" : "Guarda il flusso";
        var es = playing ? "Detener el flujo" : "Ver el flujo";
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
})();
