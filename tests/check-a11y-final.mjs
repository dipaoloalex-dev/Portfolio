/**
 * Verifies item 8 (skip link, cookie dialog keyboard support, CV headings)
 * and item 12 (web manifest, 404 page).
 * Run: node tests/check-a11y-final.mjs
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import * as cheerio from "cheerio";
import { startServer } from "./lib/server.mjs";
import { launchBrowser, newTrackedPage, wait } from "./lib/browser.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const PORTFOLIO_BASE = [
    "index.html",
    "projects/akerus/akerus.html",
    "projects/athena/athena.html",
    "projects/autotriage/autotriage.html",
    "projects/easywork/easywork.html",
    "projects/esgate/esgate.html",
    "projects/kairos/kairos.html",
    "projects/skyfly/skyfly.html",
];
const PORTFOLIO = [
    ...PORTFOLIO_BASE,
    ...["it/", "es/"].flatMap((prefix) => PORTFOLIO_BASE.map((p) => prefix + p)),
];
const CVS = ["cv/index.html", "it/cv/index.html", "es/cv/index.html"];

let passed = 0;
const failures = [];
function check(cond, msg) {
    if (cond) passed += 1;
    else {
        failures.push(msg);
        console.error(`FAIL  ${msg}`);
    }
}

// --- Static checks: skip links, main target, headings, manifest ---
for (const page of [...PORTFOLIO, ...CVS]) {
    const html = fs.readFileSync(path.join(ROOT, page), "utf8");
    const $ = cheerio.load(html);
    const skip = $("body > a.skip-link").first();
    check(skip.length === 1, `${page}: missing skip link as first body child`);
    const target = (skip.attr("href") || "").replace(/^#/, "");
    check(target && $(`#${target}`).length === 1, `${page}: skip link target #${target} missing`);
    // Heading hierarchy never skips a level on any page.
    const levels = $("h1,h2,h3,h4,h5,h6").map((_, el) => Number(el.tagName.slice(1))).get();
    let ok = levels.length > 0 && levels[0] === 1;
    for (let i = 1; i < levels.length; i += 1) {
        if (levels[i] > levels[i - 1] + 1) ok = false;
    }
    check(ok, `${page}: heading levels jump (${levels.join(",")})`);

    // Theme control is a labelled switch, not an ambiguous aria-pressed button.
    const themeBtn = $("#themeBtn");
    if (themeBtn.length) {
        check(themeBtn.attr("role") === "switch", `${page}: theme button should be role=switch`);
        check(["true", "false"].includes(themeBtn.attr("aria-checked") || ""), `${page}: theme switch needs aria-checked`);
        check((themeBtn.attr("aria-label") || "").trim().length > 0, `${page}: theme switch needs an accessible label`);
        check(themeBtn.attr("aria-pressed") === undefined, `${page}: theme switch should not use aria-pressed`);
    }
}

const manifestPath = path.join(ROOT, "images/favicons/site.webmanifest");
const manifest = JSON.parse(fs.readFileSync(manifestPath, "utf8"));
check(manifest.theme_color === "#f8f8f6", "manifest theme_color should match the light theme");
check(manifest.background_color === "#f8f8f6", "manifest background_color should match the light theme");
check(typeof manifest.start_url === "string" && manifest.start_url.length > 0, "manifest start_url missing");
check(typeof manifest.scope === "string" && manifest.scope.length > 0, "manifest scope missing");
const resolvedStart = new URL(manifest.start_url, "https://example.test/Portfolio/images/favicons/site.webmanifest").pathname;
check(resolvedStart === "/Portfolio/", `manifest start_url should resolve to /Portfolio/ (got ${resolvedStart})`);

// --- Browser checks ---
const server = await startServer();
const browser = await launchBrowser();
try {
    // Skip link is the first tab stop and becomes visible on focus.
    {
        const { page } = await newTrackedPage(browser, { viewport: { width: 1280, height: 900 } });
        await page.goto(`${server.base}index.html`, { waitUntil: "networkidle0" });
        await page.keyboard.press("Tab");
        await wait(260);
        const info = await page.evaluate(() => {
            const el = document.activeElement;
            const r = el.getBoundingClientRect();
            return { cls: el.className, top: r.top, bottom: r.bottom, visible: getComputedStyle(el).visibility, text: el.textContent.trim() };
        });
        check(info.cls === "skip-link", `first Tab should focus skip link, got ${info.cls}`);
        check(info.top >= 0 && info.bottom <= 900 && info.visible === "visible", "focused skip link should be on screen");
        await page.keyboard.press("Enter");
        await wait(80);
        check((await page.evaluate(() => location.hash)) === "#main-content", "skip link should jump to #main-content");
        await page.close();
    }

    // Cookie preferences dialog: focus moves in, Tab is trapped, Escape closes and restores focus.
    {
        const { page } = await newTrackedPage(browser, { viewport: { width: 1280, height: 900 } });
        await page.goto(`${server.base}index.html`, { waitUntil: "networkidle0" });
        await page.evaluate(() => {
            const opener = document.querySelector('button[onclick*="openPreferences"]');
            opener.focus();
            opener.click();
        });
        await wait(60);
        check(await page.$eval("#cookiePreferences", (el) => el.classList.contains("is-visible")), "prefs modal opens");
        check(await page.evaluate(() => document.getElementById("cookiePreferences").contains(document.activeElement)), "focus should move inside the cookie dialog");
        const firstFocus = await page.evaluate(() => document.activeElement.id);
        // Tab through more elements than exist in the dialog; focus must stay inside.
        const inside = [];
        for (let i = 0; i < 12; i += 1) {
            await page.keyboard.press("Tab");
            inside.push(await page.evaluate(() => document.getElementById("cookiePreferences").contains(document.activeElement)));
        }
        check(inside.every(Boolean), "Tab should stay trapped inside the cookie dialog");
        // Shift+Tab from first wraps to last; Escape closes and restores focus.
        await page.evaluate(() => document.getElementById("cookiePrefsClose").focus());
        await page.keyboard.down("Shift");
        await page.keyboard.press("Tab");
        await page.keyboard.up("Shift");
        check(await page.evaluate(() => document.getElementById("cookiePreferences").contains(document.activeElement) && document.activeElement.id === "cookiePrefsAcceptAll"), "Shift+Tab from first should wrap to last control");
        await page.keyboard.press("Escape");
        await wait(60);
        check(!(await page.$eval("#cookiePreferences", (el) => el.classList.contains("is-visible"))), "Escape should close the cookie dialog");
        const restored = await page.evaluate(() => document.activeElement && document.activeElement.getAttribute("onclick") || "");
        check(restored.includes("openPreferences"), `focus should return to opener (got ${restored})`);
        await page.close();
    }

    // Theme switch exposes aria-checked in sync with the active theme.
    {
        const { page } = await newTrackedPage(browser, { viewport: { width: 1280, height: 900 } });
        await page.goto(`${server.base}it/index.html`, { waitUntil: "networkidle0" });
        const initial = await page.evaluate(() => {
            const btn = document.getElementById("themeBtn");
            return { role: btn.getAttribute("role"), checked: btn.getAttribute("aria-checked"), label: btn.getAttribute("aria-label"), theme: document.documentElement.dataset.theme };
        });
        check(initial.role === "switch" && initial.checked === "false" && initial.theme === "light", `theme switch initial state ${JSON.stringify(initial)}`);
        check(initial.label === "Tema scuro", `theme switch label should be localized (${initial.label})`);
        await page.click("#themeBtn");
        const dark = await page.evaluate(() => ({
            checked: document.getElementById("themeBtn").getAttribute("aria-checked"),
            theme: document.documentElement.dataset.theme,
        }));
        check(dark.checked === "true" && dark.theme === "dark", "theme switch aria-checked follows dark mode");
        await page.click("#themeBtn");
        const light = await page.evaluate(() => ({
            checked: document.getElementById("themeBtn").getAttribute("aria-checked"),
            theme: document.documentElement.dataset.theme,
        }));
        check(light.checked === "false" && light.theme === "light", "theme switch aria-checked follows light mode");
        await page.close();
    }

    // 404 page works from a nested missing URL with all local assets resolving.
    {
        const { page, errors } = await newTrackedPage(browser, { viewport: { width: 1280, height: 900 } });
        const response = await page.goto(`${server.base}missing/deep/page.html`, { waitUntil: "networkidle0" });
        check(response.status() === 404, "missing URLs should return HTTP 404");
        const text = await page.$eval("h1", (el) => el.textContent.trim());
        check(/Page not found/.test(text), "404 page heading missing");
        check(errors.filter((e) => !/http 404|Failed to load resource.*404/.test(e)).length === 0, `404 page errors: ${errors.join(" | ")}`);
        const styled = await page.evaluate(() => getComputedStyle(document.body).fontFamily.includes("Inter") && document.styleSheets.length >= 3);
        check(styled, "404 page stylesheets should load from nested paths");
        await page.close();
    }
} finally {
    await browser.close();
    await server.close();
}

console.log(`\n${passed} checks passed, ${failures.length} failed`);
if (failures.length) process.exit(1);
