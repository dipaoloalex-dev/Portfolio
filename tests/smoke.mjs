/**
 * Functional regression suite: exercises theme, navigation, demos, tabs,
 * cookie consent, CV and all 11 pages. Run: node tests/smoke.mjs
 */
import { startServer } from "./lib/server.mjs";
import { launchBrowser, newTrackedPage, wait } from "./lib/browser.mjs";

const server = await startServer();
const browser = await launchBrowser();
let passed = 0;
const failures = [];

function check(condition, message) {
    if (condition) {
        passed += 1;
    } else {
        failures.push(message);
        console.error(`FAIL  ${message}`);
    }
}

async function test(name, fn) {
    try {
        await fn();
        console.log(`ok    ${name}`);
    } catch (error) {
        failures.push(`${name}: ${error.message}`);
        console.error(`FAIL  ${name}: ${error.stack || error.message}`);
    }
}

const PAGES = [
    "index.html",
    "projects/akerus/akerus.html",
    "projects/athena/athena.html",
    "projects/autotriage/autotriage.html",
    "projects/easywork/easywork.html",
    "projects/esgate/esgate.html",
    "projects/kairos/kairos.html",
    "projects/skyfly/skyfly.html",
    "cv/index.html",
    "it/cv/index.html",
    "es/cv/index.html",
];

try {
    await test("all pages load without errors, one h1", async () => {
        for (const path of PAGES) {
            const { page, errors } = await newTrackedPage(browser);
            await page.goto(`${server.base}${path}`, { waitUntil: "networkidle0", timeout: 60000 });
            const h1 = await page.$$eval("h1", (els) => els.length);
            check(h1 === 1, `${path}: expected one h1, got ${h1}`);
            const realErrors = errors.filter((e) => !/favicon|google-analytics|googletagmanager/.test(e));
            check(realErrors.length === 0, `${path}: errors ${realErrors.join(" | ")}`);
            await page.close();
        }
    });

    await test("theme toggle works and persists", async () => {
        const { page } = await newTrackedPage(browser, { viewport: { width: 1280, height: 900 } });
        await page.goto(`${server.base}index.html`, { waitUntil: "networkidle0" });
        check((await page.$eval("html", (el) => el.dataset.theme)) === "light", "default theme light");
        await page.click("#themeBtn");
        check((await page.$eval("html", (el) => el.dataset.theme)) === "dark", "theme toggles to dark");
        check(
            (await page.evaluate(() => localStorage.getItem("portfolio-theme-v2"))) === "dark",
            "theme persisted"
        );
        await page.reload({ waitUntil: "networkidle0" });
        check((await page.$eval("html", (el) => el.dataset.theme)) === "dark", "theme restored after reload");
        await page.close();
    });

    await test("language switch works (button cycle or locale links)", async () => {
        const { page } = await newTrackedPage(browser, { viewport: { width: 1280, height: 900 } });
        await page.goto(`${server.base}index.html`, { waitUntil: "networkidle0" });
        const isLink = await page.$eval("#langBtn", (el) => el.tagName === "A");
        if (!isLink) {
            const cycle = async () => page.$eval("#langBtn", (el) => el.click());
            const lang = () => page.evaluate(() => document.documentElement.getAttribute("lang"));
            check((await lang()) === "en", "default language en");
            await cycle();
            check((await lang()) === "it", "language cycles to it");
            await cycle();
            check((await lang()) === "es", "language cycles to es");
            await cycle();
            check((await lang()) === "en", "language cycles back to en");
        } else {
            await page.evaluate(() => localStorage.removeItem("portfolio-lang"));
            for (const [path, lang] of [["index.html", "en"], ["it/index.html", "it"], ["es/index.html", "es"]]) {
                await page.goto(`${server.base}${path}`, { waitUntil: "networkidle0" });
                const info = await page.evaluate(() => ({
                    lang: document.documentElement.getAttribute("lang"),
                    next: document.getElementById("langBtn")?.getAttribute("href") || null,
                }));
                check(info.lang === lang, `${path}: html lang ${info.lang} !== ${lang}`);
                check(!!info.next, `${path}: language link missing`);
                const expectedNext = lang === "en" ? "it" : lang === "it" ? "es" : "en";
                const dir = path.includes("/") ? path.split("/")[0] : "";
                const rest = path.replace(/^(it|es)\//, "");
                const expectedPath = expectedNext === "en"
                    ? (dir ? `../${rest}` : rest)
                    : (dir === "" ? `${expectedNext}/${rest}` : `../${expectedNext}/${rest}`);
                const expectedUrl = new URL(expectedPath, `${server.base}${path}`).pathname;
                const resolved = new URL(info.next, `${server.base}${path}`).pathname;
                check(resolved === expectedUrl, `${path}: next language link ${resolved} should be ${expectedUrl}`);
            }
        }
        await page.close();
    });

    await test("mobile menu toggles and closes on Escape", async () => {
        const { page } = await newTrackedPage(browser, { viewport: { width: 390, height: 844 } });
        await page.goto(`${server.base}index.html`, { waitUntil: "networkidle0" });
        check(await page.$eval("#mobileMenu", (el) => el.hidden), "mobile menu starts hidden");
        await page.click("#mobileMenuBtn");
        check(!(await page.$eval("#mobileMenu", (el) => el.hidden)), "mobile menu opens");
        check((await page.$eval("#mobileMenuBtn", (el) => el.getAttribute("aria-expanded"))) === "true", "aria-expanded true");
        await page.keyboard.press("Escape");
        check(await page.$eval("#mobileMenu", (el) => el.hidden), "mobile menu closes on Escape");
        await page.close();
    });

    await test("tabs switch panels on home, athena and skyfly", async () => {
        for (const path of ["index.html", "projects/athena/athena.html", "projects/skyfly/skyfly.html"]) {
            const { page } = await newTrackedPage(browser, { viewport: { width: 1280, height: 900 } });
            await page.goto(`${server.base}${path}`, { waitUntil: "networkidle0" });
            const roots = await page.$$("[data-tabs]");
            check(roots.length > 0, `${path}: expected tabs`);
            const root = roots[0];
            const tabs = await root.$$('[role="tab"][data-tab]');
            if (tabs.length > 1) {
                const name = await tabs[1].evaluate((el) => el.dataset.tab);
                await tabs[1].click();
                const state = await root.evaluate((el, n) => {
                    const tab = el.querySelector(`[role="tab"][data-tab="${n}"]`);
                    const panel = el.querySelector(`[data-panel="${n}"]`);
                    const visible = Array.from(el.querySelectorAll("[data-panel]")).filter((p) => !p.hidden);
                    return {
                        selected: tab.getAttribute("aria-selected"),
                        panelVisible: panel && !panel.hidden,
                        visibleCount: visible.length,
                    };
                }, name);
                check(state.selected === "true" && state.panelVisible && state.visibleCount === 1, `${path}: tab panel switch failed for ${name}`);
            }
            await page.close();
        }
    });

    await test("home cards and project demos respond", async () => {
        const { page } = await newTrackedPage(browser, { viewport: { width: 1280, height: 900 } });
        await page.goto(`${server.base}index.html`, { waitUntil: "networkidle0" });

        // QR zoom
        await page.$eval(".js-qr-zoom", (el) => el.click());
        check((await page.$eval(".js-qr-zoom", (el) => el.getAttribute("aria-pressed"))) === "true", "QR zoom toggles aria-pressed");
        await page.$eval(".js-qr-zoom", (el) => el.click());

        // Easy Work approval
        const before = await page.$eval(".approval-toggle", (el) => el.textContent);
        await page.$eval(".approval-toggle", (el) => el.click());
        const after = await page.$eval(".approval-toggle", (el) => el.textContent);
        check(before !== after, "approval toggle changes its text");

        // Sky metric stepper
        const valueBefore = await page.$eval(".sky-metric .sky-value", (el) => el.textContent);
        await page.$eval(".sky-metric .sky-btn[data-dir='1']", (el) => el.click());
        const valueAfter = await page.$eval(".sky-metric .sky-value", (el) => el.textContent);
        check(valueBefore !== valueAfter, "sky metric stepper updates the value");

        // Kairos service tile
        const card = await page.$("[data-kairos-card]");
        const tiles = await card.$$("[data-kairos-service]");
        if (tiles.length > 1) {
            const key = await tiles[1].evaluate((el) => el.dataset.kairosService);
            await tiles[1].click();
            const selected = await tiles[1].evaluate((el) => el.getAttribute("aria-pressed"));
            const noteVisible = await card.evaluate((el, k) => {
                const note = el.querySelector(`[data-kairos-note="${k}"]`);
                return note && !note.hidden;
            }, key);
            check(selected === "true" && noteVisible, "kairos service tile selection");
        }
        await page.close();
    });

    await test("athena page flow, QR and suggestion demos", async () => {
        const { page } = await newTrackedPage(browser, { viewport: { width: 1280, height: 900 } });
        await page.goto(`${server.base}projects/athena/athena.html`, { waitUntil: "networkidle0" });
        const labelBefore = await page.$eval("[data-flow-play]", (el) => el.textContent.trim());
        await page.$eval("[data-flow-play]", (el) => el.click());
        await wait(120);
        check(await page.$eval("[data-athena-flow]", (el) => el.classList.contains("is-playing")), "athena flow plays");
        check((await page.$eval("[data-flow-play]", (el) => el.textContent.trim())) !== labelBefore, "athena play label changes");
        await page.$eval("[data-flow-play]", (el) => el.click());
        check(!(await page.$eval("[data-athena-flow]", (el) => el.classList.contains("is-playing"))), "athena flow stops");
        const hasSuggestion = await page.$("[data-athena-suggestion]");
        if (hasSuggestion) {
            await page.$eval("[data-suggestion-action]", (el) => el.click());
            const result = await page.$eval("[data-suggestion-result]", (el) => ({ hidden: el.hidden, text: el.textContent }));
            check(!result.hidden && result.text.length > 0, "athena suggestion result appears");
        }
        await page.close();
    });

    await test("autotriage, easywork, akerus, esgate and skyfly demos", async () => {
        // AutoTriage
        let ctx = await newTrackedPage(browser, { viewport: { width: 1280, height: 900 } });
        await ctx.page.goto(`${server.base}projects/autotriage/autotriage.html`, { waitUntil: "networkidle0" });
        const ticketBefore = await ctx.page.$eval("[data-at-ticket-text]", (el) => el.textContent);
        await ctx.page.$$eval("[data-at-sample]", (btns) => btns[1].click());
        const ticketAfter = await ctx.page.$eval("[data-at-ticket-text]", (el) => el.textContent);
        check(ticketBefore !== ticketAfter, "autotriage sample changes ticket");
        await ctx.page.close();

        // Easy Work
        ctx = await newTrackedPage(browser, { viewport: { width: 1280, height: 900 } });
        await ctx.page.goto(`${server.base}projects/easywork/easywork.html`, { waitUntil: "networkidle0" });
        const pressed = await ctx.page.$eval("[data-easywork-clock]", (el) => el.getAttribute("aria-pressed"));
        await ctx.page.$eval("[data-easywork-clock]", (el) => el.click());
        check((await ctx.page.$eval("[data-easywork-clock]", (el) => el.getAttribute("aria-pressed"))) !== pressed, "easywork clock toggles");
        const hBefore = await ctx.page.$eval("[data-easywork-hours] .easywork-hours-value", (el) => el.textContent);
        await ctx.page.$eval("[data-easywork-hours] .sky-btn[data-dir='1']", (el) => el.click());
        check((await ctx.page.$eval("[data-easywork-hours] .easywork-hours-value", (el) => el.textContent)) !== hBefore, "easywork hours stepper");
        await ctx.page.close();

        // Akerus
        ctx = await newTrackedPage(browser, { viewport: { width: 1280, height: 900 } });
        await ctx.page.goto(`${server.base}projects/akerus/akerus.html`, { waitUntil: "networkidle0" });
        const sBefore = await ctx.page.$eval("[data-akerus-sign]", (el) => el.textContent);
        await ctx.page.$eval("[data-akerus-sign]", (el) => el.click());
        check((await ctx.page.$eval("[data-akerus-sign]", (el) => el.textContent)) !== sBefore, "akerus sign toggles");
        const statusBefore = await ctx.page.$eval("[data-akerus-flow-status]", (el) => el.textContent);
        await ctx.page.$eval("[data-akerus-step]", (el) => el.click());
        check((await ctx.page.$eval("[data-akerus-flow-status]", (el) => el.textContent)) !== statusBefore, "akerus flow status updates");
        await ctx.page.close();

        // ESGATE
        ctx = await newTrackedPage(browser, { viewport: { width: 1280, height: 900 } });
        await ctx.page.goto(`${server.base}projects/esgate/esgate.html`, { waitUntil: "networkidle0" });
        const cBefore = await ctx.page.$eval("[data-esgate-cycle] .esgate-state", (el) => el.textContent);
        await ctx.page.$eval("[data-esgate-cycle]", (el) => el.click());
        check((await ctx.page.$eval("[data-esgate-cycle] .esgate-state", (el) => el.textContent)) !== cBefore, "esgate cycle label changes");
        const gBefore = await ctx.page.$eval("[data-esgate-gate] .esgate-state", (el) => el.textContent);
        await ctx.page.$eval("[data-esgate-gate]", (el) => el.click());
        check((await ctx.page.$eval("[data-esgate-gate] .esgate-state", (el) => el.textContent)) !== gBefore, "esgate gate toggles");
        await ctx.page.close();

        // SkyFly
        ctx = await newTrackedPage(browser, { viewport: { width: 1280, height: 900 } });
        await ctx.page.goto(`${server.base}projects/skyfly/skyfly.html`, { waitUntil: "networkidle0" });
        const mBefore = await ctx.page.$eval("[data-skyfly-metric] .skyfly-metric-value", (el) => el.textContent);
        await ctx.page.$eval("[data-skyfly-metric] .skyfly-step-btn[data-dir='1']", (el) => el.click());
        check((await ctx.page.$eval("[data-skyfly-metric] .skyfly-metric-value", (el) => el.textContent)) !== mBefore, "skyfly metric stepper");
        const pBefore = await ctx.page.$eval("[data-skyfly-pick]", (el) => el.getAttribute("aria-pressed"));
        await ctx.page.$eval("[data-skyfly-pick]", (el) => el.click());
        check((await ctx.page.$eval("[data-skyfly-pick]", (el) => el.getAttribute("aria-pressed"))) !== pBefore, "skyfly pick toggles");
        await ctx.page.close();
    });

    await test("cookie consent gates GA and preferences modal opens/closes", async () => {
        const { page, requests } = await newTrackedPage(browser, { viewport: { width: 1280, height: 900 } });
        await page.goto(`${server.base}index.html`, { waitUntil: "networkidle0" });
        await wait(150);
        const gaBefore = requests.some((u) => /googletagmanager|google-analytics/.test(u));
        check(!gaBefore, "GA not requested before consent");
        check(await page.$eval("#cookieBanner", (el) => el.classList.contains("is-visible")), "banner visible on first visit");
        await page.click("#cookieBannerNecessary");
        const status = await page.evaluate(() => window.CookieConsent.getStatus());
        check(status && status.analytics === false, "necessary-only consent stored");
        check(!(await page.$eval("#cookieBanner", (el) => el.classList.contains("is-visible"))), "banner hidden after choice");
        await page.evaluate(() => window.CookieConsent.openPreferences());
        check(await page.$eval("#cookiePreferences", (el) => el.classList.contains("is-visible")), "preferences modal opens");
        await page.$eval("#cookiePrefsClose", (el) => el.click());
        check(!(await page.$eval("#cookiePreferences", (el) => el.classList.contains("is-visible"))), "preferences modal closes with X");
        await page.evaluate(() => window.CookieConsent.acceptAll());
        await wait(300);
        check(requests.some((u) => /googletagmanager/.test(u)), "GA requested after accept all");
        await page.close();
    });

    await test("CV pages render badges and toolbar", async () => {
        for (const path of ["cv/index.html", "it/cv/index.html", "es/cv/index.html"]) {
            const { page } = await newTrackedPage(browser, { viewport: { width: 1280, height: 900 } });
            await page.goto(`${server.base}${path}`, { waitUntil: "networkidle0" });
            await page.evaluate(async () => {
                const imgs = Array.from(document.querySelectorAll("img[src*='badges/']"));
                document.querySelectorAll("img[loading='lazy']").forEach((img) => { img.loading = "eager"; });
                await Promise.all(imgs.map((img) => (img.complete && img.naturalWidth > 0) ? null : new Promise((resolve) => { img.onload = resolve; img.onerror = resolve; setTimeout(resolve, 4000); })));
            });
            const info = await page.evaluate(() => ({
                badges: Array.from(document.querySelectorAll("img")).filter((img) => img.src.includes("/badges/") && img.complete && img.naturalWidth > 0).length,
                printBtn: !!document.querySelector("[onclick*='print']"),
                toolbar: !!document.getElementById("cvNav"),
            }));
            check(info.badges >= 35, `${path}: expected badges loaded, got ${info.badges}`);
            check(info.printBtn && info.toolbar, `${path}: toolbar/print button missing`);
            await page.close();
        }
    });
} finally {
    await browser.close();
    await server.close();
}

console.log(`\n${passed} checks passed, ${failures.length} failed`);
if (failures.length) process.exit(1);
