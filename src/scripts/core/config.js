/*
 * Shared runtime configuration exposed on window so page modules can read or
 * override values. Defaults are merged with any existing window.__CONFIG.
 */
window.__CONFIG = Object.assign(
    {
        inViewThreshold: 0.2,
        inViewRootMargin: "0px 0px -10% 0px",
        bumpMs: 350,
        skyDefaultStep: 1,
        skyDefaultMin: 0,
        skyDefaultMax: 9999,
    },
    window.__CONFIG || {}
);
