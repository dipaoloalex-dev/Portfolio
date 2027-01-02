/**
 * Genera le immagini di anteprima social 1200x630 in assets/og/, una per pagina
 * e per lingua (inglese: <id>.png, italiano: <id>-it.png, spagnolo: <id>-es.png).
 * Le card vengono disegnate con Chrome headless usando gli stessi font self-hosted
 * e la stessa palette del sito. Uso: node scripts/generate-og.mjs
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { launchBrowser } from "./lib/browser.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const OUT = path.join(ROOT, "assets", "og");
fs.mkdirSync(OUT, { recursive: true });

const base64 = (file) => fs.readFileSync(path.join(ROOT, file)).toString("base64");
const inter = base64("src/assets/fonts/inter-latin.woff2");
const interTight = base64("src/assets/fonts/intertight-latin.woff2");
const geistMono = base64("src/assets/fonts/geistmono-latin.woff2");
const avatar = base64("src/assets/images/avatar.png");

const LANGS = ["en", "it", "es"];
const ROLE = {
    en: "Software Developer · IT System Designer",
    it: "Sviluppatore Software · IT System Designer",
    es: "Software Developer · IT System Designer",
};
const FOOTER = {
    en: "Software · Architecture · SDLC",
    it: "Software · Architettura · SDLC",
    es: "Software · Arquitectura · SDLC",
};

// id -> contenuto localizzato della card. L'inglese mantiene i nomi originali,
// italiano e spagnolo usano il suffisso -it / -es.
const CARD_TEXT = {
    home: {
        large: true,
        en: { eyebrow: "Portfolio", title: "Alex Di Paolo", subtitle: "Software Developer & IT System Designer based in Naples, Italy.", url: "dipaoloalex-dev.github.io/Portfolio" },
        it: { eyebrow: "Portfolio", title: "Alex Di Paolo", subtitle: "Sviluppatore Software e IT System Designer a Napoli.", url: "dipaoloalex-dev.github.io/Portfolio/it/" },
        es: { eyebrow: "Portfolio", title: "Alex Di Paolo", subtitle: "Software Developer y IT System Designer en Nápoles.", url: "dipaoloalex-dev.github.io/Portfolio/es/" },
    },
    athena: {
        en: { eyebrow: "Project · Athena", title: "Athena", subtitle: "Multi-tenant museum pass & access platform", url: "…/Portfolio/projects/athena/" },
        it: { eyebrow: "Progetto · Athena", title: "Athena", subtitle: "Piattaforma multi-tenant per abbonamenti e accessi museali", url: "…/Portfolio/it/projects/athena/" },
        es: { eyebrow: "Proyecto · Athena", title: "Athena", subtitle: "Plataforma multiinquilino para abonos y accesos museísticos", url: "…/Portfolio/es/projects/athena/" },
    },
    skyfly: {
        en: { eyebrow: "Project · SkyFly", title: "SkyFly", subtitle: "Vertical ERP for aeronautical spare parts", url: "…/Portfolio/projects/skyfly/" },
        it: { eyebrow: "Progetto · SkyFly", title: "SkyFly", subtitle: "Gestionale verticale per ricambi aeronautici", url: "…/Portfolio/it/projects/skyfly/" },
        es: { eyebrow: "Proyecto · SkyFly", title: "SkyFly", subtitle: "ERP vertical para repuestos aeronáuticos", url: "…/Portfolio/es/projects/skyfly/" },
    },
    easywork: {
        en: { eyebrow: "Project · Easy Work", title: "Easy Work", subtitle: "Business management platform", url: "…/Portfolio/projects/easywork/" },
        it: { eyebrow: "Progetto · Easy Work", title: "Easy Work", subtitle: "Piattaforma gestionale per i processi aziendali", url: "…/Portfolio/it/projects/easywork/" },
        es: { eyebrow: "Proyecto · Easy Work", title: "Easy Work", subtitle: "Plataforma de gestión para los procesos de empresa", url: "…/Portfolio/es/projects/easywork/" },
    },
    akerus: {
        en: { eyebrow: "Project · Akerus", title: "Akerus", subtitle: "Digital operating logs & plant maintenance", url: "…/Portfolio/projects/akerus/" },
        it: { eyebrow: "Progetto · Akerus", title: "Akerus", subtitle: "Registri di conduzione e manutenzione impianti", url: "…/Portfolio/it/projects/akerus/" },
        es: { eyebrow: "Proyecto · Akerus", title: "Akerus", subtitle: "Registros de operación y mantenimiento de plantas", url: "…/Portfolio/es/projects/akerus/" },
    },
    esgate: {
        en: { eyebrow: "Project · ESGATE", title: "ESGATE", subtitle: "ESG rule engine & verifiable assessment", url: "…/Portfolio/projects/esgate/" },
        it: { eyebrow: "Progetto · ESGATE", title: "ESGATE", subtitle: "Motore di regole ESG e fascicolo verificabile", url: "…/Portfolio/it/projects/esgate/" },
        es: { eyebrow: "Proyecto · ESGATE", title: "ESGATE", subtitle: "Motor de reglas ESG y expediente verificable", url: "…/Portfolio/es/projects/esgate/" },
    },
    kairos: {
        en: { eyebrow: "Project · Kairos Tech Lab", title: "Kairos Tech Lab", subtitle: "Corporate website, privacy & ISO 27001 letterhead", url: "…/Portfolio/projects/kairos/" },
        it: { eyebrow: "Progetto · Kairos Tech Lab", title: "Kairos Tech Lab", subtitle: "Sito corporate, privacy e carta intestata ISO 27001", url: "…/Portfolio/it/projects/kairos/" },
        es: { eyebrow: "Proyecto · Kairos Tech Lab", title: "Kairos Tech Lab", subtitle: "Sitio corporativo, privacidad y membrete ISO 27001", url: "…/Portfolio/es/projects/kairos/" },
    },
    autotriage: {
        en: { eyebrow: "Project · AutoTriage NLP", title: "AutoTriage NLP", subtitle: "Intelligent support ticket triage", url: "…/Portfolio/projects/autotriage/" },
        it: { eyebrow: "Progetto · AutoTriage NLP", title: "AutoTriage NLP", subtitle: "Classificazione intelligente dei ticket di supporto", url: "…/Portfolio/it/projects/autotriage/" },
        es: { eyebrow: "Proyecto · AutoTriage NLP", title: "AutoTriage NLP", subtitle: "Clasificación inteligente de tickets de soporte", url: "…/Portfolio/es/projects/autotriage/" },
    },
    cv: {
        en: { eyebrow: "Curriculum Vitae", title: "Alex Di Paolo", subtitle: "Software Developer · IT System Designer", url: "dipaoloalex-dev.github.io/Portfolio/cv/" },
        it: { eyebrow: "Curriculum Vitae", title: "Alex Di Paolo", subtitle: "Sviluppatore Software · IT System Designer", url: "dipaoloalex-dev.github.io/Portfolio/it/cv/" },
        es: { eyebrow: "Currículum Vítae", title: "Alex Di Paolo", subtitle: "Software Developer · IT System Designer", url: "dipaoloalex-dev.github.io/Portfolio/es/cv/" },
    },
};

export const OG_CARDS = [];
for (const [id, entry] of Object.entries(CARD_TEXT)) {
    for (const lang of LANGS) {
        OG_CARDS.push({
            id,
            lang,
            file: lang === "en" ? `${id}.png` : `${id}-${lang}.png`,
            large: !!entry.large,
            role: ROLE[lang],
            footer: FOOTER[lang],
            ...entry[lang],
        });
    }
}

function cardHtml(card) {
    return `<!DOCTYPE html>
<html lang="${card.lang}">
<head>
<meta charset="utf-8">
<style>
@font-face { font-family: 'Inter'; font-weight: 400; src: url(data:font/woff2;base64,${inter}) format('woff2'); }
@font-face { font-family: 'Inter Tight'; font-weight: 200 800; src: url(data:font/woff2;base64,${interTight}) format('woff2'); }
@font-face { font-family: 'Geist Mono'; font-weight: 400 600; src: url(data:font/woff2;base64,${geistMono}) format('woff2'); }
* { margin: 0; box-sizing: border-box; }
html, body { width: 1200px; height: 630px; }
body {
  font-family: 'Inter', sans-serif; color: #0a0a0a;
  background: #f8f8f6; position: relative; overflow: hidden;
}
.ring { position: absolute; right: -170px; top: -150px; width: 560px; height: 560px; border-radius: 50%;
  border: 1px solid rgba(10,10,10,.10); box-shadow: 0 0 0 60px rgba(16,132,254,.035), 0 0 0 120px rgba(255,106,0,.03); }
.ring::after { content: ""; position: absolute; inset: 150px; border-radius: 50%; border: 1px solid rgba(10,10,10,.09); }
.frame { position: absolute; inset: 26px; border: 1px solid #e6e5e3; border-radius: 28px; background: rgba(253,252,251,.72); padding: 44px 56px; display: flex; flex-direction: column; justify-content: space-between; }
.top { display: flex; align-items: center; gap: 14px; }
.avatar { width: 44px; height: 44px; border-radius: 50%; object-fit: cover; }
.who { font-family: 'Geist Mono', monospace; font-size: 15px; letter-spacing: .04em; text-transform: uppercase; }
.role { font-size: 14px; color: #7e7a74; margin-top: 3px; }
.eyebrow { font-family: 'Geist Mono', monospace; font-size: 16px; letter-spacing: .06em; text-transform: uppercase; color: #7e7a74; margin-bottom: 16px; }
h1 { font-family: 'Inter Tight', 'Inter', sans-serif; font-weight: 560; font-size: 78px; line-height: 1.0; letter-spacing: -0.025em; max-width: 900px; }
h1.small { font-size: 92px; }
.sub { font-size: 26px; color: #4a4743; margin-top: 20px; max-width: 820px; line-height: 1.32; letter-spacing: -0.01em; }
.bottom { display: flex; justify-content: space-between; align-items: center; border-top: 1px solid #e6e5e3; padding-top: 18px; font-family: 'Geist Mono', monospace; font-size: 15px; color: #7e7a74; letter-spacing: .02em; }
.dot { display: inline-block; width: 8px; height: 8px; border-radius: 50%; background: #1084fe; margin-right: 10px; }
</style>
</head>
<body>
  <div class="ring"></div>
  <div class="frame">
    <div class="top">
      <img class="avatar" src="data:image/png;base64,${avatar}" alt="">
      <div><div class="who">Alex Di Paolo</div><div class="role">${card.role}</div></div>
    </div>
    <div>
      <div class="eyebrow">${card.eyebrow}</div>
      <h1 class="${card.large ? "" : "small"}">${card.title}</h1>
      <div class="sub">${card.subtitle}</div>
    </div>
    <div class="bottom"><span><span class="dot"></span>${card.url}</span><span>${card.footer}</span></div>
  </div>
</body>
</html>`;
}

if (import.meta.url === `file://${process.argv[1]}`) {
    const browser = await launchBrowser();
    try {
        const page = await browser.newPage();
        await page.setViewport({ width: 1200, height: 630, deviceScaleFactor: 1 });
        for (const card of OG_CARDS) {
            await page.setContent(cardHtml(card), { waitUntil: "load" });
            await page.evaluate(() => document.fonts.ready);
            await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
            await page.screenshot({ path: path.join(OUT, card.file), type: "png" });
            console.log(`assets/og/${card.file}`);
        }
    } finally {
        await browser.close();
    }
}

export { cardHtml };
