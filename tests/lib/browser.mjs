import puppeteer from "puppeteer-core";
import fs from "node:fs";

const CHROME_CANDIDATES = [
    process.env.CHROME_PATH,
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    "/Applications/Chromium.app/Contents/MacOS/Chromium",
    "/usr/bin/google-chrome",
    "/usr/bin/chromium",
].filter(Boolean);

export function chromePath() {
    const found = CHROME_CANDIDATES.find((candidate) => fs.existsSync(candidate));
    if (!found) throw new Error("Chrome/Chromium not found; set CHROME_PATH");
    return found;
}

export async function launchBrowser() {
    return puppeteer.launch({
        executablePath: chromePath(),
        headless: "new",
        args: ["--no-sandbox", "--disable-dev-shm-usage", "--force-color-profile=srgb"],
    });
}

/** Opens a page and records console errors, page errors and failed requests. */
export async function newTrackedPage(browser, options = {}) {
    const page = options.context ? await options.context.newPage() : await browser.newPage();
    if (options.viewport) await page.setViewport(options.viewport);
    if (options.reducedMotion) {
        await page.emulateMediaFeatures([{ name: "prefers-reduced-motion", value: "reduce" }]);
    }
    const errors = [];
    const requests = [];
    page.on("console", (msg) => {
        if (msg.type() === "error") errors.push(`console: ${msg.text()}`);
    });
    page.on("pageerror", (err) => errors.push(`pageerror: ${err.message}`));
    page.on("requestfailed", (req) => {
        const failure = req.failure();
        if (!failure || failure.errorText === "net::ERR_ABORTED") return;
        errors.push(`requestfailed: ${req.url()} ${failure.errorText}`);
    });
    page.on("response", (res) => {
        if (res.status() >= 400) errors.push(`http ${res.status()}: ${res.url()}`);
    });
    page.on("request", (req) => requests.push(req.url()));
    return { page, errors, requests };
}

export async function wait(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
}
