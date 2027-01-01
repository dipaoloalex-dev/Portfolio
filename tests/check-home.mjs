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

console.log(`\n${passed} checks passed, ${failures.length} failed`);
if (failures.length) process.exit(1);
