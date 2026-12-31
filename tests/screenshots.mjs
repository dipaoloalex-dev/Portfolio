/**
 * Captures (or re-captures) deterministic screenshots used to detect visual
 * regressions between refactoring steps.
 *
 * Usage: node tests/screenshots.mjs [label]
 * Images are stored in tests/.shots/<label>/ (label defaults to "baseline").
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { startServer } from "./lib/server.mjs";
import { launchBrowser, newTrackedPage, wait } from "./lib/browser.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const label = process.argv[2] || "baseline";
const OUT = path.join(ROOT, "tests", ".shots", label);
fs.mkdirSync(OUT, { recursive: true });

const STABILIZE = `
*, *::before, *::after { caret-color: transparent !important; }
.animate-on-scroll { animation: none !important; opacity: 1 !important; transform: none !important; }
`;

const PAGES = [
    { name: "home", url: "index.html" },
    { name: "home-it", url: "it/index.html" },
    { name: "home-es", url: "es/index.html" },
    { name: "home-dark", url: "index.html", theme: true },
    { name: "home-mobile", url: "index.html", viewport: { width: 390, height: 844 } },
    { name: "athena", url: "projects/athena/athena.html" },
    { name: "athena-it", url: "it/projects/athena/athena.html" },
    { name: "akerus", url: "projects/akerus/akerus.html" },
    { name: "autotriage", url: "projects/autotriage/autotriage.html" },
    { name: "easywork", url: "projects/easywork/easywork.html" },
    { name: "esgate", url: "projects/esgate/esgate.html" },
    { name: "kairos", url: "projects/kairos/kairos.html" },
    { name: "skyfly", url: "projects/skyfly/skyfly.html" },
    { name: "cv", url: "cv/index.html" },
    { name: "cv-it", url: "it/cv/index.html" },
    { name: "cv-es", url: "es/cv/index.html" },
];

const legacy = process.argv.includes("--legacy");
// In legacy mode the old single-language files are captured by clicking the
// in-page language button (the new build has dedicated /it/ and /es/ URLs).
const LEGACY = {
    "it/index.html": { url: "index.html", langClicks: 1 },
    "es/index.html": { url: "index.html", langClicks: 2 },
    "it/projects/athena/athena.html": { url: "projects/athena/athena.html", langClicks: 1 },
    "it/cv/index.html": { url: "cv/index_it.html" },
    "es/cv/index.html": { url: "cv/index_es.html" },
};

const server = await startServer();
const browser = await launchBrowser();
try {
    for (const spec of PAGES) {
        const options = legacy && LEGACY[spec.url] ? { ...spec, ...LEGACY[spec.url] } : spec;
        const viewport = options.viewport || { width: 1280, height: 900 };
        const context = await browser.createBrowserContext();
        const { page, errors } = await newTrackedPage(browser, { context, viewport, reducedMotion: true });
        await page.goto(`${server.base}${options.url}`, { waitUntil: "networkidle0", timeout: 60000 });
        await page.addStyleTag({ content: STABILIZE });
        if (options.theme) {
            await page.click("#themeBtn");
        }
        if (options.langClicks) {
            for (let i = 0; i < options.langClicks; i += 1) {
                await page.click("#langBtn");
                await wait(150);
            }
        }
        await page.evaluate(() => {
            window.scrollTo(0, document.body.scrollHeight);
            window.scrollTo(0, 0);
        });
        await wait(350);
        await page.screenshot({ path: path.join(OUT, `${spec.name}.png`), fullPage: true });
        console.log(`saved ${label}/${spec.name}.png${errors.length ? ` (errors: ${errors.length})` : ""}`);
        if (errors.length) console.log(errors.slice(0, 3).join("\n"));
        await context.close();
    }
} finally {
    await browser.close();
    await server.close();
}
