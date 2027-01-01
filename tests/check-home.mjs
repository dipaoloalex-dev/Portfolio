/**
 * Verifies the personal homepage additions (name-led hero, first-person intro,
 * direct contacts, Journey timeline, project status labels) in all languages.
 * Run: node tests/check-home.mjs
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import * as cheerio from "cheerio";
import { pageOutputPath } from "../src/data/pages.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const EXPECT = {
    en: { navSuite: "Platform", statusThesis: "Thesis project · 2026", intro: /at Netcaring in Naples/, date: "2025–today" },
    it: { navSuite: "Gestionale", statusThesis: "Progetto di tesi · 2026", intro: /in Netcaring a Napoli/, date: "2025–oggi" },
    es: { navSuite: "Gestión", statusThesis: "Proyecto de tesis · 2026", intro: /en Netcaring, en Nápoles/, date: "2025–hoy" },
};
let passed = 0;
const failures = [];
function check(cond, msg) {
    if (cond) passed += 1;
    else { failures.push(msg); console.error(`FAIL  ${msg}`); }
}

for (const lang of ["en", "it", "es"]) {
    const rel = pageOutputPath({ id: "index", base: "index.html" }, lang);
    const html = fs.readFileSync(path.join(ROOT, rel), "utf8");
    const $ = cheerio.load(html);
    const exp = EXPECT[lang];

    // 1. Hero: name as H1, role/location, personal intro.
    check($("h1").first().text().trim() === "Alex Di Paolo", `${rel}: hero H1 should be the name`);
    const heroText = $("#home").text().replace(/\s+/g, " ");
    check(exp.intro.test(heroText), `${rel}: hero should include the personal intro mentioning Netcaring`);
    check(/rilascio in produzione|release in production|puesta en producción/.test(heroText), `${rel}: hero intro should mention release to production`);

    // 4. Direct contacts + CV in the hero.
    const hero = $("#home");
    check(hero.find('a[href="https://github.com/dipaoloalex-dev"]').length >= 1, `${rel}: hero GitHub link`);
    check(hero.find('a[href="https://www.linkedin.com/in/alex-di-paolo"]').length >= 1, `${rel}: hero LinkedIn link`);
    check(hero.find('a[href^="mailto:dipaoloalex.dev@gmail.com"]').length >= 1, `${rel}: hero email link`);
    const cvHref = hero.find('a[data-i18n="hero.cv"]').attr("href");
    const target = cvHref ? path.posix.normalize(path.posix.join(path.posix.dirname(rel), cvHref)) : "";
    check(target === pageOutputPath({ id: "cv", base: "cv/index.html" }, lang), `${rel}: hero CV button should point to the localized CV (${cvHref})`);

    // 2. Journey timeline with three entries, linked from the nav.
    const journey = $("#journey");
    check(journey.length === 1, `${rel}: missing #journey section`);
    check(journey.find("ol > li").length === 3, `${rel}: journey should have 3 timeline entries`);
    check(journey.text().includes(exp.date), `${rel}: journey should contain ${exp.date}`);
    check(journey.text().includes("Netcaring") && /AutoTriage NLP/.test(journey.text()), `${rel}: journey facts`);
    check($('nav a[href="#journey"]').length >= 1, `${rel}: nav link to #journey`);
    check($('nav a[href="#suite"]').length >= 1, `${rel}: nav link to #suite`);
    check($('nav a[href="#suite"]').first().text().trim() === exp.navSuite, `${rel}: suite nav label should be ${exp.navSuite}`);

    // 3. Project status labels.
    const statuses = $('[data-i18n$=".status"]').map((_, el) => $(el).text().trim()).get();
    check(statuses.length === 7, `${rel}: expected 7 project status labels, got ${statuses.length}`);
    const companyYears = statuses.filter((s) => /^Netcaring · \d{4}$/.test(s)).sort();
    check(JSON.stringify(companyYears) === JSON.stringify(["Netcaring · 2025", "Netcaring · 2025", "Netcaring · 2026", "Netcaring · 2026", "Netcaring · 2026", "Netcaring · 2026"]), `${rel}: company labels should be Netcaring · year (2025 for Athena/Easy Work, 2026 for the others), got ${JSON.stringify(companyYears)}`);
    check(statuses.filter((s) => s === exp.statusThesis).length === 1, `${rel}: AutoTriage needs "${exp.statusThesis}"`);
}

// CV badge optimisation: all badges are small WebP files, PNG originals removed.
const badgeDir = path.join(ROOT, "images/badges");
const badgeFiles = fs.readdirSync(badgeDir);
const webpBadges = badgeFiles.filter((f) => f.endsWith(".webp"));
check(webpBadges.length === 39, `expected 39 WebP badges, found ${webpBadges.length}`);
check(badgeFiles.filter((f) => f.endsWith(".png")).length === 0, "old PNG badges should be removed");
check(badgeFiles.filter((f) => f.endsWith(".pdf")).length === 0, "PDF certificates should not be needed once cards link to official verification pages");
const badgeBytes = webpBadges.reduce((sum, f) => sum + fs.statSync(path.join(badgeDir, f)).size, 0);
check(badgeBytes < 1.5 * 1024 * 1024, `WebP badges should stay under 1.5 MB (got ${Math.round(badgeBytes / 1024)} KB)`);
for (const lang of ["en", "it", "es"]) {
    const rel = pageOutputPath({ id: "cv", base: "cv/index.html" }, lang);
    const $cv = cheerio.load(fs.readFileSync(path.join(ROOT, rel), "utf8"));
    const imgs = $cv("img[src*='images/badges/']");
    check(imgs.length === 39, `${rel}: expected 39 badge images`);
    check(imgs.toArray().every((el) => ($cv(el).attr("src") || "").endsWith(".webp")), `${rel}: badge images should all be WebP`);
    check(imgs.toArray().every((el) => $cv(el).attr("loading") === "lazy"), `${rel}: badges should keep lazy loading`);
    check($cv("a.badge-card").length === 39, `${rel}: all 39 badge cards should be clickable links`);
    const verificationLinks = {
        "openai_apply_ai_at_work": "https://oaiacademy.credential.net/fa5e0483-0b27-4c0d-97fd-e6374a6395a6#acc.2Oj7ZPox",
        "openai_openai_api": "https://oaiacademy.credential.net/826cff2f-f0a8-4b2a-8efa-e69c1d0621b1#acc.BGJwrzoS",
    };
    for (const [badge, url] of Object.entries(verificationLinks)) {
        const link = $cv(`a.badge-card[href="${url}"]`);
        check(link.length === 1 && link.attr("target") === "_blank" && (link.attr("rel") || "").includes("noopener"), `${rel}: ${badge} card should link to its oaiacademy credential page`);
        check(link.find(`img[src$="${badge}.webp"]`).length === 1, `${rel}: ${badge} card should keep the lightweight WebP preview`);
    }
}

console.log(`\n${passed} checks passed, ${failures.length} failed`);
if (failures.length) process.exit(1);
