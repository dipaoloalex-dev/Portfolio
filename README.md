<div align="center">

# Portfolio

**Alex Di Paolo — Software Developer & IT System Designer**

[![HTML5](https://img.shields.io/badge/HTML5-E34F26?logo=html5&logoColor=white)](https://developer.mozilla.org/it/docs/Web/HTML)
[![TailwindCSS](https://img.shields.io/badge/TailwindCSS-06B6D4?logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![JavaScript](https://img.shields.io/badge/JavaScript-ES6%2B-F7DF1E?logo=javascript&logoColor=black)](https://developer.mozilla.org/it/docs/Web/JavaScript)
[![Live](https://img.shields.io/badge/sito-online-4ade80?logo=githubpages&logoColor=white)](https://dipaoloalex-dev.github.io/Portfolio/)

🔗 **[Visita il portfolio →](https://dipaoloalex-dev.github.io/Portfolio/)**

`⭐ Aggiungi una stella su GitHub per supportare il progetto!`

</div>

---

## 👋 Chi Sono

Sono **Alex Di Paolo**, Software Developer e IT System Designer in **Netcaring** a Napoli. Progetto piattaforme web e software gestionali su misura per aziende ed enti: dalla progettazione allo sviluppo, fino al rilascio in produzione.

Mi sono laureato con **110 e lode** in Informatica per le Aziende Digitali (L-31) e dal settembre 2025 lavoro in **Netcaring s.r.l.**

---

## ✨ Cosa Trovi sul Sito

Appena si apre il sito, la **hero** presenta Alex con il nome come titolo, ruolo e città, una breve presentazione in prima persona (Netcaring, piattaforme gestionali e progetti), i pulsanti per i progetti e il CV e i link diretti a GitHub, LinkedIn ed email. La **navbar** in alto resta sempre a portata di mano: nella home contiene Home, Progetti, Percorso, Gestionale, Metodo e Contatti, mentre nelle pagine progetto mostra il menu breve del progetto (Home, Flusso, Architettura, Scenari, Infrastruttura, Contatti) con le ancore alle sezioni. Permette anche di cambiare lingua (ogni lingua ha un URL dedicato: `/` per l'inglese, `/it/` per l'italiano, `/es/` per lo spagnolo), passare dal tema chiaro a quello scuro e aprire il menu su mobile. Più in basso, la sezione **Progetti** raccoglie sette card interattive — AutoTriage NLP, Athena, Easy Work, Akerus, Sky Fly, Kairos Tech Lab ed ESGATE — ognuna con etichetta di stato (Netcaring · anno / Progetto di tesi · 2026) e una piccola anteprima del sistema. Si prosegue con il **Percorso**, una linea del tempo con laurea, esperienza in Netcaring e attività attuali, poi con la **suite gestionale**, un demo a schede con menu laterale, il **Metodo** (tre card su bisogni, problemi comuni e automazione) e infine i **Contatti**, un pannello in stile chat con i canali diretti.

Ogni progetto ha poi una pagina dedicata, con tema chiaro/scuro e tre versioni linguistiche statiche (inglese nella cartella principale, italiano in `it/`, spagnolo in `es/`), collegate tra loro da `hreflang`. Qui il lavoro viene raccontato in modo più approfondito: un'anteprima interattiva apre la pagina, seguita dal flusso operativo, dalle funzioni principali, dagli scenari d'uso e dalle tecnologie utilizzate:

* **Pagina AutoTriage NLP** — `projects/autotriage/autotriage.html` racconta il progetto universitario di classificazione dei ticket: una demo interattiva mostra categoria, priorità e spiegazione della decisione, seguita dal flusso operativo, dalle sei aree funzionali, dagli scenari d'uso e dallo stack tecnologico, da Python e FastAPI a Next.js e Docker.
* **Pagina Athena** — `projects/athena/athena.html` presenta la piattaforma museale con una dashboard interattiva, il flusso operativo animato, sei card di architettura funzionale, scenari con tab e before/after e l'infrastruttura tecnologica completa, dall'ecosistema Laravel e Vue ai moduli multi-tenant, OAuth2, RBAC e audit log.
* **Pagina SkyFly** — `projects/skyfly/skyfly.html` è dedicata al gestionale per i ricambi aeronautici: hero con dashboard interattiva, flusso documentale, sei card di architettura funzionale, scenari operativi a tab e uno stack tecnologico che va da PHP ed Eloquent a Docker, con il trust "Utilizzato da SkyFly." e la CTA finale.
* **Pagina Easy Work** — `projects/easywork/easywork.html` racconta la piattaforma gestionale con una dashboard interattiva, il flusso di lavoro animato, l'architettura funzionale, gli scenari operativi, il processo di rilascio e lo stack tecnologico completo, da Eloquent a Jenkins, Gitea e CodeQL.
* **Pagina Kairos Tech Lab** — `projects/kairos/kairos.html` è la product page del sito corporate WordPress: hero concettuale, flusso operativo con demo, tour del sito con card interattive, stack e realizzazione, infrastruttura tecnologica e il trust "Utilizzato da Kairos Tech Lab."
* **Pagina ESGATE** — `projects/esgate/esgate.html` presenta il motore di regole ESG versionato: dashboard interattiva con KPI, regole e snapshot, flusso operativo, architettura funzionale, scenari con card tri-stato, mappa completa del back office, infrastruttura tecnologica e il trust "Utilizzata da Netcaring."
* **Pagina Akerus** — `projects/akerus/akerus.html` è dedicata alla digitalizzazione dei registri di conduzione e della manutenzione impianti: registro interattivo con toggle firmato/non firmato, flusso operativo, architettura funzionale, scenari con turni, firme e gate, infrastruttura tecnologica e il trust "Utilizzata da Akerus S.c.a.r.l."
* **CV** — Disponibile in inglese (`cv/index.html`), italiano (`it/cv/index.html`) e spagnolo (`es/cv/index.html`), con selettore a tre bandiere e la sezione Licenze e Certificazioni: 39 badge di certificazione (OpenAI e Anthropic) con anteprime e link alle pagine ufficiali di verifica. I vecchi indirizzi `cv/index_it.html` e `cv/index_es.html` reindirizzano alle nuove pagine.

---

## 🛠️ Stack Tecnologico

| Ambito | Tecnologie |
|---|---|
| **Markup** | HTML5 semantico |
| **Stile** | TailwindCSS precompilato in fase di build (`assets/tailwind.css`, nessun CDN a runtime) + CSS personalizzato in `src/styles/` (palette Grok chiara e scura, chrome Liquid Glass, token, animazioni, tab, pannelli demo), con CSS dedicati per le pagine progetto e per il CV, copiati in `style.css`, `banner/`, `cv/` e `projects/` dalla build |
| **Interattività** | JavaScript vanilla modulare in `src/scripts/` (core condiviso + moduli per pagina + script standalone), compilato in bundle dedicati `assets/js/<pagina>.js`: animazioni allo scroll, navbar, tab, mini-demo interattive, menu mobile e toggle tema; `cv/script.js` e `banner/cookie_banner.js` sono copiati da `src/scripts/standalone/`. Le traduzioni sono generate in fase di build: nessun dizionario linguistico nel JavaScript |
| **Tipografia** | Inter (corpo), Inter Tight (display) e Geist Mono (etichette) self-hosted nel sito e nel CV (`fonts/`, sorgenti in `src/assets/fonts/`), nessun Google Fonts a runtime |
| **Icone** | Solo quelle usate (98 Lucide + 33 Solar/Simple Icons) incorporate come SVG inline in fase di build da `src/icons/`: nessuna libreria o CDN di icone a runtime (`scripts/vendor/lucide.min.js` resta solo come sorgente per `scripts/extract-icons.mjs`, mai servito al browser) |
| **CV** | Pagine EN/IT/ES (`cv/`, `it/cv/`, `es/cv/`) con 39 badge di certificazione in WebP (`images/badges/`, sorgenti in `src/assets/images/badges/`), link di verifica e stampa ottimizzata |
| **Build** | Node.js + Nunjucks (template e partial condivisi) + Tailwind CLI; pagine, bundle JS, `sitemap.xml`, `404.html` e copia di font/immagini/CSS/script standalone sono generati con `npm run build` e committati |
| **SEO** | URL dedicati per lingua con `hreflang` e `x-default`, `canonical`, Open Graph/Twitter con immagini 1200×630 (`assets/og/`), `sitemap.xml`, `robots.txt` e dati strutturati JSON-LD |
| **Analytics** | Google Analytics 4, caricato solo dopo consenso GDPR esplicito |
| **Hosting** | GitHub Pages (statico: serve l'output già generato e committato) |

---

## 🧭 Sviluppo e build

### Sorgenti e file generati

Si modifica solo ciò che sta in `src/` (e gli strumenti in `scripts/`). Tutto il resto è generato o copiato dalla build e **non va modificato a mano**.

**Sorgenti (da modificare):**

* `src/templates/` — layout e partial condivisi (header, footer, banner cookie, 404, redirect)
* `src/pages/` — contenuto delle pagine (inglese) e dei CV nelle tre lingue
* `src/data/` — metadati delle pagine, URL e dizionari di traduzione
* `src/scripts/` — moduli JavaScript (`core/`, `shared/`, `pages/`) e script standalone (`standalone/`: banner cookie e toolbar CV)
* `src/styles/` — `tailwind.css` (entry Tailwind), `main.css`, `banner/`, `cv/` e `projects/<id>/<id>.css`
* `src/assets/` — font self-hosted (`fonts/`) e immagini sorgente (`images/`: avatar, badges, favicons)
* `src/icons/` — dati delle sole icone usate (estratte da Lucide e Iconify)
* `scripts/vendor/lucide.min.js` — sorgente usata solo da `scripts/extract-icons.mjs`, mai servita dal sito
* `scripts/` — `build.mjs`, `generate-og.mjs`, `extract-icons.mjs` e `lib/browser.mjs` (helper per Chrome headless)

**Output generati o copiati dalla build (committati, serviti da GitHub Pages):**

| Sorgente | Output |
|---|---|
| `src/templates/` + `src/pages/` + `src/data/` | `index.html`, `it/`, `es/`, `projects/<id>/<id>.html`, `cv/index.html`, `cv/index_it.html`, `cv/index_es.html` (redirect), `404.html`, `sitemap.xml` |
| `src/styles/tailwind.css` + classi nei sorgenti | `assets/tailwind.css` |
| `src/scripts/core/`, `shared/`, `pages/` | `assets/js/<pagina>.js` |
| `scripts/generate-og.mjs` + `src/assets/` | `assets/og/*.png` (anteprime social EN/IT/ES) |
| `src/styles/main.css` | `style.css` |
| `src/styles/banner/cookie_banner.css` | `banner/cookie_banner.css` |
| `src/scripts/standalone/cookie_banner.js` | `banner/cookie_banner.js` |
| `src/styles/cv/style.css` | `cv/style.css` |
| `src/scripts/standalone/cv.js` | `cv/script.js` |
| `src/styles/projects/<id>/<id>.css` | `projects/<id>/<id>.css` |
| `src/assets/fonts/` | `fonts/` |
| `src/assets/images/` | `images/` (avatar, badges, favicons) |

```bash
npm install      # dipendenze di sviluppo (Tailwind CLI, Nunjucks, generazione immagini social)
npm run build    # rigenera pagine, bundle JS, CSS, sitemap, redirect, 404 e copia gli asset statici
```

La build aggiunge automaticamente un parametro `?v=<hash>` ai collegamenti locali di CSS e JavaScript (in base al contenuto del file), così dopo un aggiornamento il browser non usa versioni vecchie in cache.

Per rigenerare le immagini social in `assets/og/`: `node scripts/generate-og.mjs` (usa Chrome/Chromium headless tramite `puppeteer-core`; su macOS viene rilevato automaticamente Google Chrome, altrimenti impostare `CHROME_PATH`). Per riestrarre le icone usate: `node scripts/extract-icons.mjs`.

---

## 🔒 Privacy, Cookie & Licenza

* Il sito **non raccoglie dati personali propri** e non usa cookie di profilazione.
* Le statistiche Google Analytics 4 (ID `G-2M6V79H761`) sono anonime e partono **solo dopo il consenso esplicito** dell'utente, tramite il banner personalizzato (sorgenti in `src/styles/banner/` e `src/scripts/standalone/`, output in `banner/`).
* Il consenso è revocabile in qualsiasi momento dal link "Cookie preferences" nel footer del sito.
* Tutte le risorse del sito (font, icone, CSS, JavaScript, immagini) sono servite localmente: aprire una pagina non genera chiamate a CDN, Google Fonts o API di icone. L'unica risorsa esterna è Google Analytics 4, caricata **solo dopo il consenso esplicito**. I link esterni (LinkedIn, GitHub, WhatsApp, email) vengono contattati solo se l'utente ci clicca sopra.

**Licenza:** vedi [LICENSE](LICENSE) per i dettagli.

---

## 📬 Contatti

* **Email:** [dipaoloalex.dev@gmail.com](mailto:dipaoloalex.dev@gmail.com)
* **LinkedIn:** [linkedin.com/in/alex-di-paolo](https://www.linkedin.com/in/alex-di-paolo)
* **GitHub:** [github.com/dipaoloalex-dev](https://github.com/dipaoloalex-dev)
* **Telefono/WhatsApp:** +39 331 464 3804

---

<div align="center">

**Alex Di Paolo — Software Developer & IT System Designer**

</div>
