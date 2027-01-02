/* ============================================================
   1. ANIMAZIONI DI COMPARSA ALLO SCROLL
   Gli elementi con .animate-on-scroll restano in pausa finché un
   IntersectionObserver aggiunge .animate quando entrano nel viewport.
   ============================================================ */
(function () {
    const style = document.createElement("style");
    style.textContent = `
.animate-on-scroll { animation-play-state: paused !important; }
.animate-on-scroll.animate { animation-play-state: running !important; }
`;
    document.head.appendChild(style);

    if (!window.__inViewIO) {
        window.__inViewIO = new IntersectionObserver((entries) => {
            entries.forEach((entry) => {
                if (entry.isIntersecting) {
                    const el = entry.target;
                    el.classList.add("animate");

                    const complete = () => el.classList.add("anim-complete");
                    el.addEventListener("animationend", complete, { once: true });

                    const cs = getComputedStyle(el);
                    const delay = parseFloat(cs.animationDelay) || 0;
                    const duration = parseFloat(cs.animationDuration) || 0;
                    window.setTimeout(complete, (delay + duration) * 1000 + 100);

                    window.__inViewIO.unobserve(el);
                }
            });
        }, { threshold: window.__CONFIG.inViewThreshold, rootMargin: window.__CONFIG.inViewRootMargin });
    }

    // Avvia l'osservazione di tutti gli elementi che corrispondono al selettore.
    window.initInViewAnimations = function (selector = ".animate-on-scroll") {
        document.querySelectorAll(selector).forEach((el) => {
            window.__inViewIO.observe(el);
        });
    };

    document.addEventListener("DOMContentLoaded", () => initInViewAnimations());
})();
