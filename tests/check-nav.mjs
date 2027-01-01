/**
 * Verifies the header navigation: main site menu on the home, short
 * project-specific menu on project pages, in all languages and at all widths.
 * Run: node tests/check-nav.mjs
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import * as cheerio from "cheerio";
import { startServer } from "./lib/server.mjs";
import { launchBrowser, newTrackedPage, wait } from "./lib/browser.mjs";
import { PAGES, LANGS, pageOutputPath } from "../src/data/pages.mjs";
import translations from "../src/data/translations.json" with { type: "json" };

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
let passed = 0;
const failures = [];
function check(cond, msg) {
    if (cond) passed += 1;
    else { failures.push(msg); console.error(`FAIL  ${msg}`); }
}
const resolve = (fromRel, href) => {
    const target = (href || "").split("#")[0];
    return path.posix.normalize(path.posix.join(path.posix.dirname(fromRel), target || path.posix.basename(fromRel)));
};

const HOME_LABELS = ["nav.home", "nav.projects", "nav.journey", "nav.suite", "nav.process", "nav.contact"];
const PROJECT_LABELS = ["short.home", "short.flow", "short.architecture", "short.scenarios", "short.infrastructure", "short.contact"];
const portfolioIds = Object.keys(PAGES).filter((id) => PAGES[id].kind !== "cv");

for (const id of portfolioIds) {
    for (const lang of LANGS) {
        const page = PAGES[id];
        const rel = pageOutputPath(page, lang);
        const $ = cheerio.load(fs.readFileSync(path.join(ROOT, rel), "utf8"));
        const homeTarget = pageOutputPath(PAGES.index, lang);
        const headerTop = $("#siteHeader > div").first();
        const labels = headerTop.find("nav a").map((_, el) => $(el).text().trim()).get();
        const cvLink = $("#siteHeader a[data-i18n='nav.cv']").first().attr("href") || "";
        check(resolve(rel, cvLink) === pageOutputPath(PAGES.cv, lang), `${rel}: header CV button should target the localized CV`);

        if (page.kind === "home") {
            const nav = headerTop.find("nav");
            check(JSON.stringify(labels) === JSON.stringify(HOME_LABELS.map((k) => translations[lang][k])), `${rel}: home navbar labels ${labels.join(",")}`);
            nav.find("a").each((_, el) => {
                const href = $(el).attr("href") || "";
                check(href.startsWith("#") && ["#home", "#projects", "#journey", "#suite", "#process", "#contact"].includes(href), `${rel}: home nav link ${href}`);
            });
            const active = nav.find("a.is-active").map((_, el) => $(el).attr("data-nav")).get();
            check(JSON.stringify(active) === JSON.stringify(["home"]), `${rel}: home active item`);
        } else {
            check(JSON.stringify(labels) === JSON.stringify(PROJECT_LABELS.map((k) => translations[lang][k])), `${rel}: project navbar labels ${labels.join(",")}`);
            const nav = headerTop.find("nav");
            const links = nav.find("a");
            check(links.length === 6, `${rel}: project navbar should have 6 links`);
            check(resolve(rel, links.eq(0).attr("href")) === homeTarget && links.eq(0).attr("href") === path.posix.relative(path.posix.dirname(rel), homeTarget), `${rel}: first link should be the localized Home (${links.eq(0).attr("href")})`);
            const contactHref = links.eq(5).attr("href") || "";
            check(resolve(rel, contactHref) === homeTarget && contactHref.endsWith("#contact"), `${rel}: last link should be Contact on localized home (${contactHref})`);
            page.projectNav.forEach((item, index) => {
                const a = links.eq(index + 1);
                check(a.attr("href") === `#${item.id}` && a.attr("data-nav") === item.id, `${rel}: nav item ${index + 1} should anchor #${item.id}`);
                check($(`#${item.id}`).length === 1, `${rel}: section #${item.id} should exist for nav`);
            });
            const active = nav.find("a.is-active").map((_, el) => $(el).attr("data-nav")).get();
            check(JSON.stringify(active) === JSON.stringify([page.projectNav[0].id]), `${rel}: first project section should be active initially`);
            check(!labels.includes(translations[lang]["nav.suite"]), `${rel}: project navbar should not show the site-wide home items`);
        }
    }
}

const server = await startServer();
const browser = await launchBrowser();
try {
    const cases = [
        ["it/projects/athena/athena.html", 1024, "project"],
        ["it/projects/athena/athena.html", 1200, "project"],
        ["it/projects/athena/athena.html", 1280, "project"],
        ["it/projects/autotriage/autotriage.html", 1200, "project"],
        ["it/projects/autotriage/autotriage.html", 390, "project"],
        ["it/index.html", 1200, "home"],
        ["it/index.html", 390, "home"],
    ];
    for (const [pathName, width, kind] of cases) {
        const ctx = await browser.createBrowserContext();
        const { page, errors } = await newTrackedPage(browser, { context: ctx, viewport: { width, height: 800 } });
        await page.goto(`${server.base}${pathName}`, { waitUntil: "networkidle0" });
        const state = await page.evaluate(() => {
            const header = document.getElementById("siteHeader");
            const nav = header.querySelector("nav");
            const btn = document.getElementById("mobileMenuBtn");
            const rect = (el) => el.getBoundingClientRect();
            const navVisible = getComputedStyle(nav).display !== "none";
            const logoRight = rect(header.querySelector(".header-logo")).right;
            const controlsLeft = rect(header.querySelector(".me-\\[3px\\]")).left;
            return {
                navVisible,
                labels: [...nav.querySelectorAll("a")].map((a) => a.textContent.trim()),
                btnVisible: getComputedStyle(btn).display !== "none",
                overlap: navVisible && (rect(nav).left < logoRight + 8 || rect(nav).right > controlsLeft - 8),
                menuHidden: document.getElementById("mobileMenu").hidden,
            };
        });
        if (width >= 1024) {
            check(state.navVisible && state.labels.length === 6, `${pathName}@${width}: desktop navbar should be visible with 6 items`);
            check(!state.btnVisible, `${pathName}@${width}: hamburger should be hidden on desktop`);
            check(!state.overlap, `${pathName}@${width}: navbar should not overlap logo/controls (${state.labels.join(",")})`);
            if (kind === "project") {
                check(JSON.stringify(state.labels) === JSON.stringify(["Home", "Flusso", "Architettura", "Scenari", "Infrastruttura", "Contatti"]), `${pathName}@${width}: project labels ${state.labels.join(",")}`);
            } else {
                check(JSON.stringify(state.labels) === JSON.stringify(["Home", "Progetti", "Percorso", "Gestionale", "Metodo", "Contatti"]), `${pathName}@${width}: home labels ${state.labels.join(",")}`);
            }
        } else {
            check(!state.navVisible, `${pathName}@${width}: desktop nav hidden on mobile`);
            check(state.btnVisible && state.menuHidden, `${pathName}@${width}: mobile menu button visible, menu initially closed`);
            await page.click("#mobileMenuBtn");
            await wait(80);
            const menu = await page.evaluate(() => ({
                open: !document.getElementById("mobileMenu").hidden,
                links: [...document.querySelectorAll("#mobileMenu nav a")].map((a) => a.textContent.trim()),
            }));
            const expected = kind === "project"
                ? ["Home", "Flusso", "Architettura", "Scenari", "Infrastruttura", "Contatti", "CV"]
                : ["Home", "Progetti", "Percorso", "Gestionale", "Metodo", "Contatti", "CV"];
            check(menu.open && JSON.stringify(menu.links) === JSON.stringify(expected), `${pathName}@${width}: mobile menu links ${menu.links.join(",")}`);
        }
        check(errors.length === 0, `${pathName}@${width}: errors ${errors.join(" | ")}`);
        await ctx.close();
    }

    // Clicking a project section anchor scrolls to that section on the page.
    {
        const ctx = await browser.createBrowserContext();
        const { page } = await newTrackedPage(browser, { context: ctx, viewport: { width: 1200, height: 800 } });
        await page.goto(`${server.base}it/projects/autotriage/autotriage.html`, { waitUntil: "networkidle0" });
        await page.click('a[data-nav="capabilities"]');
        await wait(1500);
        const info = await page.evaluate(() => ({ hash: location.hash, top: Math.round(document.getElementById("capabilities").getBoundingClientRect().top), y: window.scrollY }));
        check(info.hash === "#capabilities" && info.y > 200 && info.top >= 0 && info.top < 220, `project anchor navigation should scroll to #capabilities (hash=${info.hash}, top=${info.top}, y=${info.y})`);
        await ctx.close();
    }
} finally {
    await browser.close();
    await server.close();
}

console.log(`\n${passed} checks passed, ${failures.length} failed`);
if (failures.length) process.exit(1);
