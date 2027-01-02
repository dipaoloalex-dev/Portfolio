/**
 * Build del sito statico.
 *
 * Sorgenti:
 *   src/templates/      layout Nunjucks e partial condivisi
 *   src/pages/          contenuti delle pagine (inglese + CV localizzati)
 *   src/data/           metadati, traduzioni e URL delle pagine
 *   src/scripts/        moduli JavaScript per pagina + script standalone
 *   src/icons/          solo le icone usate dal sito (incorporate nella build)
 *   src/styles/         entry Tailwind, CSS globale, banner cookie, CSS di CV e progetti
 *   src/assets/         font self-hosted e immagini sorgente (avatar, badge, favicon)
 * Tutto il resto nella radice (pagine HTML, style.css, banner/, cv/style.css,
 * cv/script.js, projects/<id>/<id>.css, fonts/, images/, assets/) viene generato
 * o copiato da questa build. Modifica i sorgenti in src/ e lancia npm run build.
 *
 * Output (committati, serviti da GitHub Pages):
 *   pagine inglesi nella radice, italiane sotto it/, spagnole sotto es/,
 *   bundle JS per pagina in assets/js/, Tailwind compilato in assets/tailwind.css,
 *   immagini social localizzate in assets/og/, font/immagini/CSS/script copiati,
 *   redirect dei vecchi CV, 404.html e sitemap.xml.
 *
 * Uso: node scripts/build.mjs   (oppure npm run build)
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { execFileSync } from "node:child_process";
import crypto from "node:crypto";
import nunjucks from "nunjucks";
import * as cheerio from "cheerio";
import { SITE, LANGS, LANG_META, PAGES, PROJECT_ORDER, PROJECT_LABELS, pageOutputPath, pageOgImage } from "../src/data/pages.mjs";
import translations from "../src/data/translations.json" with { type: "json" };
import lucideIcons from "../src/icons/lucide.json" with { type: "json" };
import iconifyIcons from "../src/icons/iconify.json" with { type: "json" };

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SRC = path.join(ROOT, "src");
const env = nunjucks.configure([path.join(SRC, "templates"), SRC], { autoescape: false, trimBlocks: false, lstripBlocks: false });

const CORE = ["core/config.js", "core/reveal.js", "core/nav.js", "core/tabs.js", "core/theme.js"];
const JS_BUNDLES = {
    index: [...CORE, "shared/qr.js", "shared/sky-metric.js", "shared/skyfly-toggle.js", "pages/index.js"],
    athena: [...CORE, "shared/qr.js", "shared/sky-metric.js", "shared/flow.js", "pages/athena.js"],
    akerus: [...CORE, "shared/flow.js", "pages/akerus.js"],
    autotriage: [...CORE, "shared/sky-metric.js", "shared/flow.js", "pages/autotriage.js"],
    easywork: [...CORE, "shared/sky-metric.js", "shared/flow.js", "pages/easywork.js"],
    esgate: [...CORE, "shared/flow.js", "pages/esgate.js"],
    kairos: [...CORE, "shared/flow.js"],
    skyfly: [...CORE, "shared/skyfly-toggle.js", "shared/flow.js", "pages/skyfly.js"],
};

const PERSON_JOB_TITLE = {
    en: "Software Developer & IT System Designer",
    it: "Sviluppatore Software e IT System Designer",
    es: "Software Developer y IT System Designer",
};
const CV_TOOLBAR_LABEL = { en: "CV toolbar", it: "Barra strumenti CV", es: "Barra de herramientas del CV" };
const CV_PRINT_LABEL = { en: "Print CV", it: "Stampa CV", es: "Imprimir CV" };

function posixRel(fromFile, toFile) {
    const rel = path.posix.relative(path.posix.dirname(fromFile), toFile);
    return rel === "" ? "." : rel;
}

/** Aggiunge ?v=<hash> ai file CSS/JS locali, così il browser non usa copie vecchie in cache. */
function assetQuery(target) {
    const file = path.join(ROOT, target);
    if (!/\.(css|js)$/.test(target) || !fs.existsSync(file)) return "";
    const hash = crypto.createHash("sha256").update(fs.readFileSync(file)).digest("hex").slice(0, 10);
    return `?v=${hash}`;
}

function makeHelpers(page, lang, outPath) {
    return {
        asset: (target) => {
            const clean = target.replace(/^\/+/, "");
            return posixRel(outPath, clean) + assetQuery(clean);
        },
        url: (pageId, targetLang = lang) => {
            const target = PAGES[pageId];
            if (!target) throw new Error(`Unknown page id: ${pageId}`);
            return posixRel(outPath, pageOutputPath(target, targetLang));
        },
        t: (key) => {
            if (translations[lang] && translations[lang][key] !== undefined) return translations[lang][key];
            if (translations.en && translations.en[key] !== undefined) return translations.en[key];
            return key;
        },
    };
}

function escapeAttr(value) {
    return String(value).replace(/&/g, "&amp;").replace(/"/g, "&quot;");
}

function attrsToString(attrs) {
    return Object.entries(attrs)
        .map(([key, value]) => `${key}="${escapeAttr(value)}"`)
        .join(" ");
}

/** Converte un'icona Lucide in SVG inline, con lo stesso risultato di lucide.createIcons(). */
function renderLucideSvg(name, elementAttrs, defaultStrokeWidth) {
    const nodes = lucideIcons[name];
    if (!nodes) throw new Error(`Lucide icon not extracted: ${name}`);
    const attrs = { ...elementAttrs };
    const originalClass = attrs.class || "";
    const strokeWidth = attrs["stroke-width"] || String(defaultStrokeWidth);
    const extra = Object.fromEntries(
        Object.entries(attrs).filter(([key]) => !["class", "stroke-width", "data-lucide", "aria-hidden"].includes(key))
    );
    const children = nodes
        .map(([tag, childAttrs]) => `<${tag} ${attrsToString(childAttrs)}></${tag}>`)
        .join("");
    const extraStr = Object.keys(extra).length ? ` ${attrsToString(extra)}` : "";
    const cls = `lucide lucide-${name}${originalClass ? ` ${originalClass}` : ""}`;
    return `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${escapeAttr(strokeWidth)}" stroke-linecap="round" stroke-linejoin="round" data-lucide="${escapeAttr(name)}" aria-hidden="true" class="${escapeAttr(cls)}"${extraStr}>${children}</svg>`;
}

/** Converte un'icona Solar/Simple Icons in SVG inline, con gli stessi stili del componente iconify-icon. */
function renderIconifySvg(attrs, icon) {
    const data = iconifyIcons[icon];
    if (!data) throw new Error(`Iconify icon not extracted: ${icon}`);
    const rest = { ...attrs };
    delete rest.icon;
    delete rest.class;
    delete rest.style;
    const cls = `iconify-icon${attrs.class ? ` ${attrs.class}` : ""}`;
    const style = `${attrs.style ? `${attrs.style.replace(/;\s*$/, "")};` : ""}display:inline-block;vertical-align:0`;
    const extraStr = Object.keys(rest).length ? ` ${attrsToString(rest)}` : "";
    return `<svg xmlns="http://www.w3.org/2000/svg" width="1em" height="1em" viewBox="${escapeAttr(data.viewBox)}" aria-hidden="true" focusable="false" class="${escapeAttr(cls)}" style="${escapeAttr(style)}"${extraStr}>${data.body}</svg>`;
}

/**
 * Applica le traduzioni in fase di build (per le pagine non inglesi) e sostituisce
 * ogni segnaposto <i data-lucide> / <iconify-icon> con un SVG inline autonomo.
 */
function postprocessHtml(html, lang, defaultStrokeWidth) {
    const $ = cheerio.load(html);
    if (lang !== "en") {
        $("[data-i18n]").each((_, el) => {
            const key = $(el).attr("data-i18n");
            const value = translations[lang] && translations[lang][key];
            if (value !== undefined) $(el).html(value);
        });
    }
    $("i[data-lucide]").each((_, el) => {
        const $el = $(el);
        const attrs = { ...el.attribs };
        const name = attrs["data-lucide"];
        $el.replaceWith(renderLucideSvg(name, attrs, defaultStrokeWidth));
    });
    $("iconify-icon").each((_, el) => {
        const $el = $(el);
        const attrs = { ...el.attribs };
        $el.replaceWith(renderIconifySvg(attrs, attrs.icon));
    });
    return $.html();
}

function canonicalFor(page, lang, outPath) {
    if (page.id === "index" && lang === "en") return SITE.baseUrl;
    return SITE.baseUrl + outPath;
}

function buildJsonLd(page, lang, canonicalUrl) {
    const person = {
        "@type": "Person",
        "@id": `${SITE.baseUrl}#person`,
        name: "Alex Di Paolo",
        jobTitle: PERSON_JOB_TITLE[lang],
        url: SITE.baseUrl,
        image: `${SITE.baseUrl}images/avatar.png`,
        sameAs: ["https://www.linkedin.com/in/alex-di-paolo", "https://github.com/dipaoloalex-dev"],
        address: { "@type": "PostalAddress", addressLocality: "Naples", addressCountry: "IT" },
    };
    const website = {
        "@type": "WebSite",
        "@id": `${SITE.baseUrl}#website`,
        url: SITE.baseUrl,
        name: "Alex Di Paolo — Portfolio",
        inLanguage: lang,
    };
    const graph = [website, person];
    if (page.kind === "project") {
        graph.push({
            "@type": "CreativeWork",
            "@id": `${canonicalUrl}#project`,
            name: page.name,
            description: page.descriptions[lang],
            url: canonicalUrl,
            inLanguage: lang,
            author: { "@id": person["@id"] },
            isPartOf: { "@id": website["@id"] },
        });
        const homeUrl = canonicalFor(PAGES.index, lang, pageOutputPath(PAGES.index, lang));
        graph.push({
            "@type": "BreadcrumbList",
            "@id": `${canonicalUrl}#breadcrumb`,
            itemListElement: [
                { "@type": "ListItem", position: 1, name: "Home", item: homeUrl },
                { "@type": "ListItem", position: 2, name: page.name, item: canonicalUrl },
            ],
        });
    } else {
        graph.push({
            "@type": "ProfilePage",
            "@id": `${canonicalUrl}#webpage`,
            url: canonicalUrl,
            name: page.titles[lang],
            description: page.descriptions[lang],
            inLanguage: lang,
            isPartOf: { "@id": website["@id"] },
            about: { "@id": person["@id"] },
            mainEntity: { "@id": person["@id"] },
        });
    }
    return JSON.stringify({ "@context": "https://schema.org", "@graph": graph }).replace(/</g, "\\u003c");
}

function renderPage(pageId, lang) {
    const page = PAGES[pageId];
    const outPath = pageOutputPath(page, lang);
    const helpers = makeHelpers(page, lang, outPath);
    const canonicalUrl = canonicalFor(page, lang, outPath);
    const ogImageUrl = SITE.baseUrl + pageOgImage(page, lang);
    const alternateLangs = LANGS.filter((l) => l !== lang);
    const alternates = LANGS.map((l) => ({
        hreflang: l,
        href: canonicalFor(page, l, pageOutputPath(page, l)),
    }));
    alternates.push({ hreflang: "x-default", href: canonicalFor(page, "en", pageOutputPath(page, "en")) });
    const nextLang = lang === "en" ? "it" : lang === "it" ? "es" : "en";
    const ctx = {
        ...helpers,
        page,
        lang,
        SITE,
        LANG_META,
        PROJECT_ORDER,
        PROJECT_LABELS,
        canonicalUrl,
        ogImageUrl,
        alternateLangs,
        alternates,
        jsonLd: buildJsonLd(page, lang, canonicalUrl),
        bundle: `assets/js/${page.id}.js`,
        langNextUrl: helpers.url(page.id, nextLang),
        nextLang,
        homePrefix: page.kind === "home" ? "" : helpers.url("index"),
        homeLink: page.kind === "home" ? "#home" : helpers.url("index"),
    };

    if (page.kind === "cv") {
        ctx.content = env.render(`pages/cv/cv_${lang}.njk`, ctx);
        ctx.cvToolbarLabel = CV_TOOLBAR_LABEL[lang];
        ctx.cvPrintLabel = CV_PRINT_LABEL[lang];
        let html = env.render("cv-base.njk", ctx);
        html = postprocessHtml(html, lang, 1.5);
        return { outPath, html };
    }

    ctx.content = env.render(`pages/${page.id === "index" ? "index" : `projects/${page.id}`}.njk`, ctx);
    let html = env.render("base.njk", ctx);
    html = postprocessHtml(html, lang, 2);
    return { outPath, html };
}

function writeFile(rel, content) {
    const file = path.join(ROOT, rel);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, content);
}

export function build404() {
    const v = (target) => SITE.basePath + target + assetQuery(target);
    writeFile("404.html", env.render("404.njk", { base: SITE.basePath, v }));
}

export function buildCss() {
    const bin = path.join(ROOT, "node_modules", ".bin", "tailwindcss");
    if (!fs.existsSync(bin)) throw new Error("tailwindcss CLI not installed — run npm install");
    execFileSync(bin, ["-i", path.join("src", "styles", "tailwind.css"), "-o", path.join("assets", "tailwind.css"), "--minify"], {
        cwd: ROOT,
        stdio: ["ignore", "ignore", "inherit"],
    });
}

export function buildJs() {
    const outDir = path.join(ROOT, "assets", "js");
    fs.mkdirSync(outDir, { recursive: true });
    for (const [id, files] of Object.entries(JS_BUNDLES)) {
        const parts = files.map((rel) => fs.readFileSync(path.join(SRC, "scripts", rel), "utf8"));
        const content = `/* Generato da scripts/build.mjs per ${id} — modifica i moduli in src/scripts/. */\n"use strict";\n\n${parts.join("\n")}`;
        fs.writeFileSync(path.join(outDir, `${id}.js`), content);
    }
}

export function buildStatic() {
    const copyFile = (fromRel, toRel) => {
        const from = path.join(ROOT, fromRel);
        const to = path.join(ROOT, toRel);
        fs.mkdirSync(path.dirname(to), { recursive: true });
        fs.copyFileSync(from, to);
    };
    // Font self-hosted e immagini sorgente (le immagini social stanno in assets/og/).
    fs.cpSync(path.join(ROOT, "src", "assets", "fonts"), path.join(ROOT, "fonts"), { recursive: true });
    fs.cpSync(path.join(ROOT, "src", "assets", "images"), path.join(ROOT, "images"), { recursive: true });
    // CSS globale, banner cookie, CSS del CV e script standalone.
    copyFile("src/styles/main.css", "style.css");
    copyFile("src/styles/banner/cookie_banner.css", "banner/cookie_banner.css");
    copyFile("src/scripts/standalone/cookie_banner.js", "banner/cookie_banner.js");
    copyFile("src/styles/cv/style.css", "cv/style.css");
    copyFile("src/scripts/standalone/cv.js", "cv/script.js");
    // I CSS dei singoli progetti vengono copiati accanto alle relative pagine HTML generate.
    const projectStyles = path.join(ROOT, "src", "styles", "projects");
    for (const id of fs.readdirSync(projectStyles)) {
        const file = path.join(projectStyles, id, `${id}.css`);
        if (fs.existsSync(file)) copyFile(path.join("src", "styles", "projects", id, `${id}.css`), path.join("projects", id, `${id}.css`));
    }
}

export function buildPages() {
    const outputs = [];
    for (const id of Object.keys(PAGES)) {
        for (const lang of LANGS) outputs.push(renderPage(id, lang));
    }
    for (const { outPath, html } of outputs) writeFile(outPath, html);
    return outputs.map((o) => o.outPath);
}

export function buildRedirects() {
    for (const lang of ["it", "es"]) {
        const target = `${lang}/cv/index.html`;
        const targetUrl = SITE.baseUrl + target;
        const html = env.render("redirect.njk", {
            lang,
            sourceFile: `cv/index_${lang}.html`,
            targetUrl,
            targetUrlJson: JSON.stringify(targetUrl),
        });
        writeFile(`cv/index_${lang}.html`, html);
    }
}

function xmlEscape(value) {
    return String(value).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

export function buildSitemap() {
    const urls = [];
    for (const page of Object.values(PAGES)) {
        const links = LANGS.map((lang) => ({
            hreflang: lang,
            href: canonicalFor(page, lang, pageOutputPath(page, lang)),
        }));
        links.push({ hreflang: "x-default", href: canonicalFor(page, "en", pageOutputPath(page, "en")) });
        for (const lang of LANGS) {
            const loc = canonicalFor(page, lang, pageOutputPath(page, lang));
            const alternates = links
                .map((link) => `    <xhtml:link rel="alternate" hreflang="${link.hreflang}" href="${xmlEscape(link.href)}"/>`)
                .join("\n");
            urls.push(`  <url>\n    <loc>${xmlEscape(loc)}</loc>\n${alternates}\n  </url>`);
        }
    }
    const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<!-- Sitemap del portfolio: tutte le pagine nelle tre lingue con i link alternativi hreflang. -->\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${urls.join("\n")}\n</urlset>\n`;
    writeFile("sitemap.xml", xml);
}

export function buildAll() {
    buildCss();
    buildJs();
    buildStatic();
    build404();
    const pages = buildPages();
    buildRedirects();
    buildSitemap();
    return pages;
}

if (import.meta.url === `file://${process.argv[1]}`) {
    const written = buildAll();
    console.log(`Built ${written.length} pages + 404.html, CV redirects, sitemap.xml, assets/tailwind.css, ${Object.keys(JS_BUNDLES).length} JS bundles, fonts/images/CSS/standalone scripts:`);
    for (const f of written) console.log(`  ${f}`);
}
