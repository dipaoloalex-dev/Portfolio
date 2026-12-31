/**
 * Verifies item 4 (static localized URLs, hreflang, sitemap, JSON-LD) and
 * item 5 (per-page JS bundles, no runtime translation dictionaries).
 * Run: node tests/check-i18n.mjs
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import * as cheerio from "cheerio";
import { startServer } from "./lib/server.mjs";
import { launchBrowser, newTrackedPage, wait } from "./lib/browser.mjs";
import { PAGES, LANGS, LANG_META, SITE, pageOutputPath } from "../src/data/pages.mjs";
import translations from "../src/data/translations.json" with { type: "json" };

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const BASE = SITE.baseUrl;

let passed = 0;
const failures = [];
function check(cond, msg) {
    if (cond) passed += 1;
    else {
        failures.push(msg);
        console.error(`FAIL  ${msg}`);
    }
}
const norm = (text) => text.replace(/\s+/g, " ").trim();
const htmlToText = (html) => norm(cheerio.load(`<div>${html}</div>`)("div").text());
const relUrl = (fromRel, toRel) => path.posix.relative(path.posix.dirname(fromRel), toRel);
function canonicalFor(page, lang) {
    if (page.id === "index" && lang === "en") return BASE;
    return BASE + pageOutputPath(page, lang);
}

const ALL = [];
for (const page of Object.values(PAGES)) {
    for (const lang of LANGS) ALL.push({ page, lang, rel: pageOutputPath(page, lang) });
}

// --- Static localization, links, metadata ---
for (const { page, lang, rel } of ALL) {
    const html = fs.readFileSync(path.join(ROOT, rel), "utf8");
    const $ = cheerio.load(html);
    check(($("html").attr("lang") || "") === lang, `${rel}: html lang`);
    check($("title").text() === page.titles[lang], `${rel}: title not localized`);
    check(($('meta[name="description"]').attr("content") || "") === page.descriptions[lang], `${rel}: description not localized`);

    if (lang !== "en") {
        let missing = 0;
        let mismatched = 0;
        $("[data-i18n]").each((_, el) => {
            const key = $(el).attr("data-i18n");
            const value = translations[lang][key];
            if (value === undefined) {
                missing += 1;
                return;
            }
            if (htmlToText(value) !== norm($(el).text())) mismatched += 1;
        });
        check(missing === 0, `${rel}: ${missing} data-i18n keys missing from ${lang} dictionary`);
        check(mismatched === 0, `${rel}: ${mismatched} elements not translated at build time`);
    }

    // Language switch points to the next locale of the same page.
    const nextLang = lang === "en" ? "it" : lang === "it" ? "es" : "en";
    const switchEl = page.kind === "cv" ? $("a.cv-nav-flag") : $("#langBtn");
    check(switchEl.length === 1 && switchEl[0].tagName === "a", `${rel}: language switch should be a link`);
    check(switchEl.attr("href") === relUrl(rel, pageOutputPath(page, nextLang)), `${rel}: language link href ${switchEl.attr("href")}`);
    check(switchEl.attr("aria-label") === translations[lang]["lang.action"], `${rel}: language link label`);

    // Internal links/assets resolve locally and stay in the current locale.
    const otherLocalePaths = new Set(
        Object.values(PAGES).flatMap((p) => LANGS.map((l) => pageOutputPath(p, l))).filter((p) => p !== rel)
    );
    const localePrefix = lang === "en" ? "" : `${lang}/`;
    $("[href], [src]").each((_, el) => {
        const raw = $(el).attr("href") || $(el).attr("src") || "";
        if (!raw || raw.startsWith("#") || /^(https?:|mailto:|tel:|data:)/.test(raw)) return;
        if (el.tagName === "link" && ["canonical", "alternate"].includes($(el).attr("rel") || "")) return;
        const clean = raw.split("#")[0].split("?")[0];
        if (!clean) return;
        const target = path.posix.normalize(path.posix.join(path.posix.dirname(rel), clean));
        check(fs.existsSync(path.join(ROOT, target)), `${rel}: broken local reference ${raw}`);
        if (el.tagName === "a" && otherLocalePaths.has(target) && !$(el).is("#langBtn") && !$(el).is(".cv-nav-flag")) {
            const staysInLocale = lang === "en" ? !/^(it|es)\//.test(target) : target.startsWith(localePrefix);
            if (!staysInLocale) check(false, `${rel}: link leaves locale (${raw} -> ${target})`);
        }
    });

    // Structured data.
    const scripts = $('script[type="application/ld+json"]');
    check(scripts.length === 1, `${rel}: expected one JSON-LD block`);
    if (scripts.length === 1) {
        let data = null;
        try {
            data = JSON.parse(scripts.text());
        } catch (error) {
            check(false, `${rel}: JSON-LD parse error ${error.message}`);
        }
        if (data) {
            const graph = data["@graph"] || [];
            const types = graph.map((n) => n["@type"]);
            check(data["@context"] === "https://schema.org", `${rel}: JSON-LD @context`);
            check(types.includes("WebSite") && types.includes("Person"), `${rel}: JSON-LD missing WebSite/Person`);
            if (page.kind === "project") {
                check(types.includes("CreativeWork") && types.includes("BreadcrumbList"), `${rel}: JSON-LD project types`);
            } else {
                check(types.includes("ProfilePage"), `${rel}: JSON-LD ProfilePage`);
            }
            const person = graph.find((n) => n["@type"] === "Person");
            check(person.sameAs.includes("https://github.com/dipaoloalex-dev") && person.sameAs.includes("https://www.linkedin.com/in/alex-di-paolo"), `${rel}: Person.sameAs`);
            const mainNode = graph.find((n) => n["@type"] === "ProfilePage" || n["@type"] === "CreativeWork");
            check(mainNode && mainNode.description === page.descriptions[lang], `${rel}: JSON-LD localized description`);
            check(mainNode && mainNode.url === canonicalFor(page, lang), `${rel}: JSON-LD canonical url`);
        }
    }

    // JS split: each page loads only its own bundle.
    const scriptsSrc = $("script[src]").map((_, el) => $(el).attr("src")).get();
    if (page.kind === "cv") {
        check(scriptsSrc.includes(relUrl(rel, "cv/script.js")), `${rel}: expected cv/script.js in ${scriptsSrc.join(",")}`);
    } else {
        const expectedBundle = relUrl(rel, `assets/js/${page.id}.js`);
        check(scriptsSrc.includes(expectedBundle), `${rel}: expected bundle ${expectedBundle} in ${scriptsSrc.join(",")}`);
        check(!scriptsSrc.some((s) => s.replace(/\?.*$/, "").endsWith("/script.js")), `${rel}: stale root script.js reference`);
    }
}

// --- JS bundles: small, page-specific, no runtime dictionaries ---
const bundleDir = path.join(ROOT, "assets/js");
const bundles = fs.readdirSync(bundleDir).filter((f) => f.endsWith(".js"));
check(bundles.length === 8, `expected 8 JS bundles, found ${bundles.length}`);
const bundleSizes = {};
for (const file of bundles) {
    const text = fs.readFileSync(path.join(bundleDir, file), "utf8");
    bundleSizes[file] = Buffer.byteLength(text);
    check(Buffer.byteLength(text) < 30 * 1024, `${file}: bundle unexpectedly large (${Buffer.byteLength(text)} bytes)`);
    check(!text.includes("portfolio-lang"), `${file}: language localStorage logic still present`);
    check(!text.includes("__i18n"), `${file}: runtime i18n API still present`);
    check(!text.includes('"hero.sub"') && !text.includes('"nav.home"') && !text.includes('"cookie.text"'), `${file}: translation dictionary still bundled`);
}
check(!fs.existsSync(path.join(ROOT, "script.js")), "root script.js should be removed after splitting");
const oldSize = 300331;
const maxBundle = Math.max(...Object.values(bundleSizes));
check(maxBundle < oldSize * 0.1, `largest bundle ${maxBundle} bytes should be < 10% of the old 300 KB script`);
console.log("bundle sizes (bytes):", bundleSizes);

// --- Sitemap + robots ---
const sitemap = fs.readFileSync(path.join(ROOT, "sitemap.xml"), "utf8");
const expectedLocs = ALL.map(({ page, lang }) => canonicalFor(page, lang));
for (const loc of expectedLocs) check(sitemap.includes(`<loc>${loc.replace(/&/g, "&amp;")}</loc>`), `sitemap missing ${loc}`);
check((sitemap.match(/<url>/g) || []).length === ALL.length, "sitemap URL count");
check((sitemap.match(/hreflang="it"/g) || []).length === ALL.length, "sitemap hreflang it count");
check((sitemap.match(/hreflang="x-default"/g) || []).length === ALL.length, "sitemap x-default count");
const robots = fs.readFileSync(path.join(ROOT, "robots.txt"), "utf8");
check(robots.includes(`Sitemap: ${BASE}sitemap.xml`), "robots.txt should point to the sitemap");

// --- Browser behaviour ---
const server = await startServer();
const browser = await launchBrowser();
try {
    {
        const { page, errors } = await newTrackedPage(browser, { viewport: { width: 1280, height: 900 } });
        // A stale localStorage language must not override the URL language.
        await page.evaluateOnNewDocument(() => {
            try { localStorage.setItem("portfolio-lang", "it"); } catch (e) {}
        });
        await page.goto(`${server.base}index.html`, { waitUntil: "networkidle0" });
        const state = await page.evaluate(() => ({
            lang: document.documentElement.getAttribute("lang"),
            h1: document.querySelector("h1").textContent.trim(),
            title: document.title,
            hero: document.querySelector("#home").textContent.replace(/\s+/g, " "),
        }));
        check(state.lang === "en" && state.h1 === "Alex Di Paolo" && /Software Developer/.test(state.title) && /at Netcaring in Naples/.test(state.hero), "URL should decide language, not localStorage");

        // Click through EN -> IT -> ES -> EN using the visible language pill.
        const clickTo = async (expectedPath) => {
            await Promise.all([page.waitForNavigation({ waitUntil: "networkidle0" }), page.click("#langBtn")]);
            const url = new URL(page.url());
            check(url.pathname === `/Portfolio/${expectedPath}`, `language click should land on /Portfolio/${expectedPath} (got ${url.pathname})`);
        };
        await clickTo("it/index.html");
        let info = await page.evaluate(() => ({ lang: document.documentElement.getAttribute("lang"), h1: document.querySelector("h1").textContent.trim(), title: document.title, hero: document.querySelector("#home").textContent.replace(/\s+/g, " ") }));
        check(info.lang === "it" && info.h1 === "Alex Di Paolo" && /Sviluppatore/.test(info.title) && /in Netcaring a Napoli/.test(info.hero), `IT home localized (${info.h1} / ${info.title})`);
        await clickTo("es/index.html");
        info = await page.evaluate(() => ({ lang: document.documentElement.getAttribute("lang"), title: document.title }));
        check(info.lang === "es" && /Software Developer y IT System Designer/.test(info.title), "ES home localized");
        await clickTo("index.html");

        // Locale persists across internal links on the Italian site.
        await page.goto(`${server.base}it/index.html`, { waitUntil: "networkidle0" });
        const athenaHref = await page.$eval('a[href*="projects/athena/athena.html"]', (el) => el.getAttribute("href"));
        check(athenaHref === "projects/athena/athena.html", `IT home should link to IT Athena (${athenaHref})`);
        await Promise.all([page.waitForNavigation({ waitUntil: "networkidle0" }), page.click('a[href="projects/athena/athena.html"]')]);
        info = await page.evaluate(() => ({ lang: document.documentElement.getAttribute("lang"), h1: document.querySelector("h1").textContent.trim(), title: document.title, path: location.pathname }));
        check(info.lang === "it" && info.path === "/Portfolio/it/projects/athena/athena.html" && /Athena/.test(info.title), "IT project page reached from IT home");
        const cvHref = await page.$eval('a[href*="cv/index.html"]', (el) => el.getAttribute("href"));
        check(cvHref === "../../cv/index.html", `IT project page should link to IT CV (${cvHref})`);
        await page.goto(`${server.base}it/cv/index.html`, { waitUntil: "networkidle0" });
        const cvInfo = await page.evaluate(() => ({
            lang: document.documentElement.getAttribute("lang"),
            next: document.querySelector(".cv-nav-flag").getAttribute("href"),
            nextLabel: document.querySelector(".cv-nav-flag").getAttribute("aria-label"),
        }));
        check(cvInfo.lang === "it" && cvInfo.next === "../../es/cv/index.html" && cvInfo.nextLabel === "Passa allo spagnolo", `IT CV toolbar ${JSON.stringify(cvInfo)}`);

        const realErrors = errors.filter((e) => !/favicon|ga|googletagmanager/i.test(e));
        check(realErrors.length === 0, `i18n browser errors: ${realErrors.join(" | ")}`);
        await page.close();
    }
} finally {
    await browser.close();
    await server.close();
}

console.log(`\n${passed} checks passed, ${failures.length} failed`);
if (failures.length) process.exit(1);
