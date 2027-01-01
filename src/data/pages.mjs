/**
 * Single source of truth for page metadata, translations and URLs.
 * Consumed by scripts/build.mjs (Nunjucks rendering) and by the test suite.
 */
import translations from "./translations.json" with { type: "json" };

export const SITE = {
    origin: "https://dipaoloalex-dev.github.io",
    basePath: "/Portfolio/",
    baseUrl: "https://dipaoloalex-dev.github.io/Portfolio/",
    name: "Alex Di Paolo — Portfolio",
};

export const LANGS = ["en", "it", "es"];

export const LANG_META = {
    en: { flag: "🇬🇧", ogLocale: "en_US", name: "English" },
    it: { flag: "🇮🇹", ogLocale: "it_IT", name: "Italiano" },
    es: { flag: "🇪🇸", ogLocale: "es_ES", name: "Español" },
};

export const PROJECT_ORDER = ["autotriage", "athena", "easywork", "akerus", "skyfly", "esgate", "kairos"];

export const PROJECT_LABELS = {
    autotriage: "AutoTriage NLP",
    athena: "Athena",
    easywork: "Easy Work",
    akerus: "Akerus S.C.A.R.L.",
    skyfly: "SkyFly",
    esgate: "ESGATE",
    kairos: "Kairos Tech Lab",
};

// Short in-page menu shown in the header of every project page:
// Home (site home) + four section anchors + Contact (site contact section).
const PROJECT_NAV = {
    athena: [
        { id: "journey", key: "short.flow" },
        { id: "capabilities", key: "short.architecture" },
        { id: "operations", key: "short.scenarios" },
        { id: "stack", key: "short.infrastructure" },
    ],
    autotriage: [
        { id: "journey", key: "short.flow" },
        { id: "capabilities", key: "short.architecture" },
        { id: "operations", key: "short.scenarios" },
        { id: "stack", key: "short.infrastructure" },
    ],
    easywork: [
        { id: "journey", key: "short.flow" },
        { id: "capabilities", key: "short.architecture" },
        { id: "operations", key: "short.scenarios" },
        { id: "stack", key: "short.infrastructure" },
    ],
    skyfly: [
        { id: "journey", key: "short.flow" },
        { id: "capabilities", key: "short.architecture" },
        { id: "operations", key: "short.scenarios" },
        { id: "stack", key: "short.infrastructure" },
    ],
    akerus: [
        { id: "journey", key: "short.flow" },
        { id: "capabilities", key: "short.architecture" },
        { id: "method", key: "short.scenarios" },
        { id: "stack", key: "short.infrastructure" },
    ],
    esgate: [
        { id: "journey", key: "short.flow" },
        { id: "capabilities", key: "short.architecture" },
        { id: "method", key: "short.scenarios" },
        { id: "stack", key: "short.infrastructure" },
    ],
    kairos: [
        { id: "journey", key: "short.flow" },
        { id: "stack", key: "short.architecture" },
        { id: "tour", key: "short.scenarios" },
        { id: "techstack", key: "short.infrastructure" },
    ],
};

export const PROJECTS = {
    athena: {
        name: "Athena",
        css: "projects/athena/athena.css",
        cssVersion: "1",
        ogAlt: {
            en: "Athena — Multi-tenant museum pass and access platform",
            it: "Athena — Piattaforma multi-tenant per abbonamenti e accessi museali",
            es: "Athena — Plataforma multiinquilino para abonos y accesos museísticos",
        },
        descriptions: {
            en: "Athena is the multi-tenant platform behind Abbonamento Musei and Torino Turismo e Provincia: sales, passes, vouchers, museum access, reporting and B2B APIs.",
            it: "Athena è la piattaforma multi-tenant dietro Abbonamento Musei e Torino Turismo e Provincia: vendite, abbonamenti, voucher, accessi museali, reportistica e API B2B.",
            es: "Athena es la plataforma multiinquilino detrás de Abbonamento Musei y Torino Turismo e Provincia: ventas, abonos, bonos, accesos a museos, informes y API B2B.",
        },
    },
    skyfly: {
        name: "SkyFly",
        css: "projects/skyfly/skyfly.css",
        cssVersion: "2",
        ogAlt: {
            en: "SkyFly — Vertical ERP for aeronautical spare parts",
            it: "SkyFly — Gestionale verticale per ricambi aeronautici",
            es: "SkyFly — ERP vertical para repuestos aeronáuticos",
        },
        descriptions: {
            en: "SkyFly is the vertical ERP for the international trading of aeronautical spare parts: contacts, items, delivery notes, quotes, orders, invoices, documents and reminders.",
            it: "SkyFly è il gestionale verticale per il commercio internazionale di ricambi aeronautici: contatti, articoli, DDT, offerte, ordini, fatture, documenti e promemoria.",
            es: "SkyFly es el ERP vertical para el comercio internacional de repuestos aeronáuticos: contactos, artículos, albaranes, ofertas, pedidos, facturas, documentos y recordatorios.",
        },
    },
    easywork: {
        name: "Easy Work",
        css: "projects/easywork/easywork.css",
        cssVersion: "1",
        ogAlt: {
            en: "Easy Work — Business management platform",
            it: "Easy Work — Piattaforma gestionale",
            es: "Easy Work — Plataforma de gestión",
        },
        descriptions: {
            en: "Easy Work is the business management platform: time tracking, projects and WBS, tickets, work sessions, purchasing, assets, tenders, documents and a controlled release flow in one system.",
            it: "Easy Work è la piattaforma gestionale: rilevamento presenze, progetti e WBS, ticket, sessioni di lavoro, acquisti, cespiti, gare, documenti e un flusso di rilascio controllato in un unico sistema.",
            es: "Easy Work es la plataforma de gestión: registro horario, proyectos y WBS, tickets, sesiones de trabajo, compras, activos, licitaciones, documentos y un flujo de publicación controlado en un solo sistema.",
        },
    },
    akerus: {
        name: "Akerus",
        css: "projects/akerus/akerus.css",
        cssVersion: "1",
        ogAlt: {
            en: "Akerus — Digital operating logs and plant maintenance",
            it: "Akerus — Registri di conduzione e manutenzione impianti",
            es: "Akerus — Registros de operación y mantenimiento de plantas",
        },
        descriptions: {
            en: "Akerus digitises the operating logs, signatures, maintenance plans, site presences and intervention requests of a wastewater treatment plant.",
            it: "Akerus digitalizza i registri di conduzione, le firme, i piani di manutenzione, le presenze in sito e le richieste di intervento di un impianto di depurazione.",
            es: "Akerus digitaliza los registros de operación, las firmas, los planes de mantenimiento, las presencias en planta y las solicitudes de intervención de una depuradora.",
        },
    },
    esgate: {
        name: "ESGATE",
        css: "projects/esgate/esgate.css",
        cssVersion: "1",
        ogAlt: {
            en: "ESGATE — ESG rule engine and verifiable assessment",
            it: "ESGATE — Motore di regole ESG e fascicolo verificabile",
            es: "ESGATE — Motor de reglas ESG y expediente verificable",
        },
        descriptions: {
            en: "ESGATE is a versioned ESG rule engine: company profile, 1,309 KPI catalogue, tri-state applicability, parametric scoring, evidence gate and immutable report snapshots.",
            it: "ESGATE è un motore di regole ESG versionato: profilo aziendale, catalogo di 1.309 KPI, applicabilità tri-stato, scoring parametrico, evidence gate e snapshot immutabili dei report.",
            es: "ESGATE es un motor de reglas ESG versionado: perfil de empresa, catálogo de 1.309 KPI, aplicabilidad tri-estado, puntuación paramétrica, evidence gate y snapshots inmutables de informes.",
        },
    },
    kairos: {
        name: "Kairos Tech Lab",
        css: "projects/kairos/kairos.css",
        cssVersion: "2",
        ogAlt: {
            en: "Kairos Tech Lab — Corporate website, privacy and ISO 27001 letterhead",
            it: "Kairos Tech Lab — Sito corporate, privacy e carta intestata ISO 27001",
            es: "Kairos Tech Lab — Sitio corporativo, privacidad y membrete ISO 27001",
        },
        descriptions: {
            en: "Kairos Tech Lab: corporate WordPress website with single-page navigation, privacy policy, cookie consent and a custom ISO/IEC 27001 letterhead, rebuilt as live HTML/CSS mock-ups.",
            it: "Kairos Tech Lab: sito corporate WordPress con navigazione single-page, privacy policy, cookie consent e carta intestata ISO/IEC 27001 personalizzata, ricostruiti come mock-up HTML/CSS live.",
            es: "Kairos Tech Lab: sitio corporativo WordPress con navegación single-page, política de privacidad, consentimiento de cookies y membrete ISO/IEC 27001 personalizado, recreados como mock-ups HTML/CSS en vivo.",
        },
    },
    autotriage: {
        name: "AutoTriage NLP",
        css: "projects/autotriage/autotriage.css",
        cssVersion: "1",
        ogAlt: {
            en: "AutoTriage NLP — Intelligent support ticket triage",
            it: "AutoTriage NLP — Classificazione intelligente dei ticket di supporto",
            es: "AutoTriage NLP — Clasificación inteligente de tickets de soporte",
        },
        descriptions: {
            en: "AutoTriage NLP is a university project that classifies and prioritises support tickets with NLP, hybrid priority rules and LIME explanations.",
            it: "AutoTriage NLP è un progetto universitario che classifica e assegna priorità ai ticket di supporto con NLP, regole ibride di priorità e spiegazioni LIME.",
            es: "AutoTriage NLP es un proyecto universitario que clasifica y prioriza tickets de soporte con NLP, reglas híbridas de prioridad y explicaciones LIME.",
        },
    },
};

export const PAGES = {
    index: {
        id: "index",
        kind: "home",
        base: "index.html",
        ogImage: "assets/og/home.png",
        ogAlt: {
            en: "Alex Di Paolo — Software Developer & IT System Designer",
            it: "Alex Di Paolo — Sviluppatore Software e IT System Designer",
            es: "Alex Di Paolo — Software Developer y IT System Designer",
        },
        titles: {
            en: "Alex Di Paolo — Software Developer & IT System Designer",
            it: "Alex Di Paolo — Sviluppatore Software e IT System Designer",
            es: "Alex Di Paolo — Software Developer y IT System Designer",
        },
        descriptions: {
            en: "I'm Alex Di Paolo, a Software Developer and IT System Designer at Netcaring in Naples. I design custom web platforms and management software, from planning to release.",
            it: "Sono Alex Di Paolo, sviluppatore software e IT System Designer in Netcaring a Napoli. Progetto piattaforme web e software gestionali su misura, dalla progettazione al rilascio.",
            es: "Soy Alex Di Paolo, desarrollador de software e IT System Designer en Netcaring, en Nápoles. Diseño plataformas web y software de gestión a medida, del diseño a la producción.",
        },
    },
    ...Object.fromEntries(
        PROJECT_ORDER.map((id) => [
            id,
            {
                id,
                kind: "project",
                base: `projects/${id}/${id}.html`,
                ...PROJECTS[id],
                projectNav: PROJECT_NAV[id],
                ogImage: `assets/og/${id}.png`,
                titles: translations.titles[id],
            },
        ])
    ),
    cv: {
        id: "cv",
        kind: "cv",
        base: "cv/index.html",
        ogImage: "assets/og/cv.png",
        ogAlt: {
            en: "Alex Di Paolo — Curriculum Vitae",
            it: "Alex Di Paolo — Curriculum Vitae",
            es: "Alex Di Paolo — Currículum Vitae",
        },
        titles: {
            en: "Alex Di Paolo — Software Developer & IT System Designer | CV",
            it: "Alex Di Paolo — Sviluppatore Software e IT System Designer | CV",
            es: "Alex Di Paolo — Software Developer y IT System Designer | CV",
        },
        descriptions: {
            en: "Curriculum Vitae of Alex Di Paolo, Software Developer and IT System Designer: experience, education, certifications and languages. Print-ready ATS version.",
            it: "Curriculum Vitae di Alex Di Paolo, Sviluppatore Software e IT System Designer: esperienze, formazione, certificazioni e lingue. Versione ATS pronta da stampare.",
            es: "Currículum Vitae de Alex Di Paolo, Software Developer y IT System Designer: experiencia, formación, certificaciones e idiomas. Versión ATS lista para imprimir.",
        },
    },
};

export function pageOgImage(page, lang) {
    if (lang === "en") return page.ogImage;
    return page.ogImage.replace(/\.png$/, `-${lang}.png`);
}

export function pageOutputPath(page, lang) {
    return lang === "en" ? page.base : `${lang}/${page.base}`;
}
