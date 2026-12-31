/**
 * Verifies item 3: no third-party runtime resources (fonts, icons, CSS, JS).
 * Run: node tests/check-selfhosted.mjs
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import * as cheerio from "cheerio";
import { startServer } from "./lib/server.mjs";
import { launchBrowser, newTrackedPage } from "./lib/browser.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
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
    "it/index.html",
    "it/projects/akerus/akerus.html",
    "it/projects/athena/athena.html",
    "it/projects/autotriage/autotriage.html",
    "it/projects/easywork/easywork.html",
    "it/projects/esgate/esgate.html",
    "it/projects/kairos/kairos.html",
    "it/projects/skyfly/skyfly.html",
    "it/cv/index.html",
    "es/index.html",
    "es/projects/akerus/akerus.html",
    "es/projects/athena/athena.html",
    "es/projects/autotriage/autotriage.html",
    "es/projects/easywork/easywork.html",
    "es/projects/esgate/esgate.html",
    "es/projects/kairos/kairos.html",
    "es/projects/skyfly/skyfly.html",
    "es/cv/index.html",
];
const FORBIDDEN_HOSTS = [
    "cdn.tailwindcss.com",
    "code.iconify.design",
    "api.iconify.design",
    "unpkg.com",
    "fonts.googleapis.com",
    "fonts.gstatic.com",
    "vendor/lucide.min.js",
];

let passed = 0;
const failures = [];
function check(cond, msg) {
    if (cond) passed += 1;
    else {
        failures.push(msg);
        console.error(`FAIL  ${msg}`);
    }
}

for (const page of PAGES) {
    const html = fs.readFileSync(path.join(ROOT, page), "utf8");
    const $ = cheerio.load(html);
    check($("iconify-icon").length === 0, `${page}: iconify-icon placeholders remain`);
    check($("i[data-lucide]").length === 0, `${page}: data-lucide placeholders remain`);
    const iconSvgs = $("svg.lucide, svg.iconify-icon").length;
    check(iconSvgs > 0, `${page}: expected inline icon SVGs`);
    $("script[src], link[href], img[src], source[src], iframe[src]").each((_, el) => {
        const tag = el.tagName;
        const url = $(el).attr("src") || $(el).attr("href") || "";
        if (!url || url.startsWith("data:")) return;
        if (tag === "link" && ["canonical", "alternate"].includes($(el).attr("rel") || "")) return;
        check(!/^https?:\/\//.test(url), `${page}: external runtime resource ${tag} -> ${url}`);
    });
    for (const needle of FORBIDDEN_HOSTS) {
        check(!html.includes(needle), `${page}: references ${needle}`);
    }
    // Lucide icons keep the stroke width declared in the template.
    const strokeWidths = $("svg.lucide").map((_, el) => $(el).attr("stroke-width")).get();
    check(strokeWidths.every((v) => v && !Number.isNaN(parseFloat(v))), `${page}: lucide icons without stroke-width`);
}

const bundleFiles = fs.readdirSync(path.join(ROOT, "assets/js")).filter((f) => f.endsWith(".js")).map((f) => `assets/js/${f}`);
for (const asset of ["cv/script.js", ...bundleFiles, "banner/cookie_banner.js", "cv/style.css", "style.css", "banner/cookie_banner.css", "fonts/inter.css", "fonts/display.css", "fonts/cv-inter.css"]) {
    const text = fs.readFileSync(path.join(ROOT, asset), "utf8");
    for (const needle of FORBIDDEN_HOSTS) check(!text.includes(needle), `${asset}: references ${needle}`);
}

// Browser-level check: loading every page triggers zero third-party requests.
const server = await startServer();
const browser = await launchBrowser();
try {
    for (const pagePath of PAGES) {
        const { page, requests, errors } = await newTrackedPage(browser);
        await page.goto(`${server.base}${pagePath}`, { waitUntil: "networkidle0" });
        const external = requests.filter((u) => !u.startsWith(server.origin) && !u.startsWith("data:") && !u.startsWith("blob:"));
        check(external.length === 0, `${pagePath}: external requests ${external.join(", ")}`);
        const realErrors = errors.filter((e) => !/favicon|ga|googletagmanager/i.test(e));
        check(realErrors.length === 0, `${pagePath}: errors ${realErrors.join(" | ")}`);
        await page.close();
    }
} finally {
    await browser.close();
    await server.close();
}

console.log(`\n${passed} checks passed, ${failures.length} failed`);
if (failures.length) process.exit(1);
