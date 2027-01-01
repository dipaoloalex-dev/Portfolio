/**
 * Verifies social preview / SEO metadata on every localized HTML page,
 * hreflang alternates, canonical URLs, OG images (1200x630) and that the
 * legacy CV URLs redirect to the new locale paths.
 * Run: node tests/check-previews.mjs
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import * as cheerio from "cheerio";
import { PAGES, LANGS, LANG_META, SITE, pageOutputPath, pageOgImage } from "../src/data/pages.mjs";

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

function meta(html, attr, key) {
    const tags = html.match(/<meta\b[^>]*>/g) || [];
    for (const tag of tags) {
        if (new RegExp(`\\b${attr}=["']${key.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}["']`).test(tag)) {
            const m = tag.match(/\bcontent=["']([^"']*)["']/);
            return m ? m[1] : "";
        }
    }
    return null;
}

function decodeEntities(value) {
    return cheerio.load(`<p>${value}</p>`)("p").text();
}

function pngSize(file) {
    const buf = fs.readFileSync(file);
    if (buf.toString("ascii", 1, 4) !== "PNG") return null;
    return { width: buf.readUInt32BE(16), height: buf.readUInt32BE(20) };
}

function canonicalFor(page, lang) {
    if (page.id === "index" && lang === "en") return BASE;
    return BASE + pageOutputPath(page, lang);
}

for (const page of Object.values(PAGES)) {
    for (const lang of LANGS) {
        const rel = pageOutputPath(page, lang);
        const file = path.join(ROOT, rel);
        check(fs.existsSync(file), `${rel}: missing page`);
        if (!fs.existsSync(file)) continue;
        const html = fs.readFileSync(file, "utf8");
        const $ = cheerio.load(html);
        const canonical = $('link[rel="canonical"]').attr("href");
        const expectedCanonical = canonicalFor(page, lang);
        check(canonical === expectedCanonical, `${rel}: canonical ${canonical} !== ${expectedCanonical}`);
        check(($("html").attr("lang") || "") === lang, `${rel}: html lang`);
        check(!!meta(html, "name", "description"), `${rel}: missing meta description`);
        check(decodeEntities(meta(html, "property", "og:title")) === $("title").text(), `${rel}: og:title should match title`);
        check(!!meta(html, "property", "og:description"), `${rel}: missing og:description`);
        check(meta(html, "property", "og:url") === canonical, `${rel}: og:url mismatch`);
        check(meta(html, "property", "og:locale") === LANG_META[lang].ogLocale, `${rel}: og:locale`);
        const alternateLocales = $('meta[property="og:locale:alternate"]').map((_, el) => $(el).attr("content")).get();
        for (const other of LANGS.filter((l) => l !== lang)) {
            check(alternateLocales.includes(LANG_META[other].ogLocale), `${rel}: missing og:locale:alternate ${other}`);
        }
        const image = meta(html, "property", "og:image");
        check(!!image && image.startsWith(BASE), `${rel}: og:image not absolute`);
        const expectedImage = BASE + pageOgImage(page, lang);
        check(image === expectedImage, `${rel}: og:image should be localized (${expectedImage})`);
        if (lang !== "en") {
            check(image !== BASE + pageOgImage(page, "en"), `${rel}: localized page should not reuse the English OG image`);
        }
        check(meta(html, "property", "og:image:width") === "1200", `${rel}: og:image:width`);
        check(meta(html, "property", "og:image:height") === "630", `${rel}: og:image:height`);
        check(!!meta(html, "property", "og:image:alt"), `${rel}: missing og:image:alt`);
        check(meta(html, "name", "twitter:card") === "summary_large_image", `${rel}: twitter:card`);
        check(meta(html, "name", "twitter:title") === meta(html, "property", "og:title"), `${rel}: twitter:title mismatch`);
        check(meta(html, "name", "twitter:description") === meta(html, "property", "og:description"), `${rel}: twitter:description mismatch`);
        check(meta(html, "name", "twitter:image") === image, `${rel}: twitter:image mismatch`);
        check(!!meta(html, "name", "twitter:image:alt"), `${rel}: missing twitter:image:alt`);
        if (image && image.startsWith(BASE)) {
            const imgFile = path.join(ROOT, image.slice(BASE.length));
            check(fs.existsSync(imgFile), `${rel}: og image missing on disk: ${image}`);
            if (fs.existsSync(imgFile)) {
                const size = pngSize(imgFile);
                check(size && size.width === 1200 && size.height === 630, `${rel}: og image not 1200x630`);
                check(fs.statSync(imgFile).size < 300 * 1024, `${rel}: og image too heavy`);
            }
        }
        // hreflang alternates are complete and reciprocal.
        const alternates = {};
        $('link[rel="alternate"][hreflang]').each((_, el) => {
            alternates[$(el).attr("hreflang")] = $(el).attr("href");
        });
        for (const l of LANGS) check(alternates[l] === canonicalFor(page, l), `${rel}: hreflang ${l} -> ${alternates[l]}`);
        check(alternates["x-default"] === canonicalFor(page, "en"), `${rel}: hreflang x-default`);
        check(!html.includes("hero_neon_ring.png"), `${rel}: stale hero_neon_ring.png reference`);
    }
}

// Legacy CV URLs redirect permanently to the locale paths.
for (const [legacy, lang] of [["cv/index_it.html", "it"], ["cv/index_es.html", "es"]]) {
    const html = fs.readFileSync(path.join(ROOT, legacy), "utf8");
    const $ = cheerio.load(html);
    const target = canonicalFor(PAGES.cv, lang);
    check($('link[rel="canonical"]').attr("href") === target, `${legacy}: canonical should point to ${target}`);
    check($('meta[http-equiv="refresh"]').attr("content") === `0; url=${target}`, `${legacy}: meta refresh target`);
    check($('meta[name="robots"]').attr("content") === "noindex", `${legacy}: redirect should be noindex`);
    check(html.includes(target), `${legacy}: redirect fallback link missing`);
    check(html.includes(`window.location.replace(${JSON.stringify(target)})`), `${legacy}: JS redirect target missing`);
}

console.log(`\n${passed} checks passed, ${failures.length} failed`);
if (failures.length) process.exit(1);
