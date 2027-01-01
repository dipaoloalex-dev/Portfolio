/**
 * Minimal headless Chrome launcher used by scripts/generate-og.mjs.
 * Chrome/Chromium is detected automatically; override with CHROME_PATH.
 */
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
