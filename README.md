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

Sono **Alex Di Paolo**, Software Developer e IT System Designer di Napoli, Italia. Progetto e sviluppo ecosistemi web complessi in contesti ingegneristici, gestendo **l'intero ciclo di vita del software (SDLC)** — dall'architettura al rilascio in produzione.

Realizzo piattaforme gestionali su misura, coniugando solidità strutturale, scalabilità, interoperabilità e un'ottima esperienza utente finale. Attualmente in **NETCaring s.r.l.**, laureato con **110 e lode** in Informatica per le Aziende Digitali (L-31).

---

## ✨ Cosa Trovi sul Sito

* **Hero** — Chi sono, cosa faccio e le mie competenze principali (Full-Stack, architettura software, piattaforme scalabili), con cluster visivo fluttuante interattivo e badge di specializzazione.
* **Navbar** — Pill compatta con link alle sezioni, switch lingua IT/EN (bandierina) e toggle tema chiaro/scuro, entrambi persistenti.
* **I Miei Progetti** — Otto card interattive, ognuna una miniatura viva del sistema reale: triage ticket, validazione pass museali, approvazioni ferie, firme dei registri di impianto, tracciabilità LLP, mockup one-page, KPI ESG e mappa IoT live.
* **Da Offline a Online** — Un percorso in 3 passi che spiega perché un'azienda ha bisogno di un sito (benefici → problemi comuni → automazione).
* **Contatti** — Canali diretti: **WhatsApp**, **Email**, **LinkedIn** e **GitHub**.
* **CV** — Pagine `cv/` in inglese e italiano con sezione Licenze e Certificazioni: 21 badge Claude Academy con anteprime e link alle pagine ufficiali di verifica.

---

## 🧩 Progetti in Evidenza

| Progetto | Cos'è | Dettagli tecnici |
|---|---|---|
| **AutoTriage NLP** ([repo](https://github.com/dipaoloalex-dev/AutoTriageNLP)) | Tesi universitaria: pipeline ML/NLP per l'automazione del supporto clienti enterprise | Python, Scikit-Learn, Pandas, vettorizzazione TF-IDF + bigrammi, MultiOutputClassifier, LIME (Explainable AI), FastAPI, Next.js/Streamlit, Docker |
| **Athena** | Piattaforma multi-livello per vendita, gestione e controllo accessi museali (Abbonamento Musei, Turismo Torino) | Laravel 11, PHP 8.3, MS SQL Server, MySQL 8, Apache, Tomcat 8.5, app Android in Modalità Kiosk, QR code, anti-passback, MFA, SSL/TLS, audit log GDPR |
| **Easy Work** | Soluzione cloud all-in-one per la digitalizzazione dei processi aziendali (web + app native iOS/Android) | Motore di workflow (ferie/permessi/malattie), dashboard Gantt, timbratura geolocalizzata, integrazioni ERP/paghe, autenticazione RBAC |
| **Akerus** | Digitalizzazione di registri operativi e richieste di intervento per un impianto di depurazione | Compilazione collaborativa fedele al cartaceo, validazione real-time, "Firma" irreversibile delle misurazioni, report PDF automatici |
| **Sky Fly** | Gestionale verticale per il trading internazionale di ricambi aeronautici | Tracciabilità LLP (Time/Cycles Remaining), conformità EAR/ITAR, moduli ATA 106, fatture USD, invio SMTP automatizzato |
| **Kairos Tech Lab** | Sito aziendale WordPress con navigazione single-page | Template personalizzato, form di contatto, pagine Privacy e Termini |
| **ESGATE** | Piattaforma di raccolta, valutazione e tracciabilità dei parametri ESG | Librerie KPI versionate, Applicabilità Dinamica, RBAC, registro immutabile, dossier CSRD/ESRS/VSME |

<!-- Progetto MAGIS temporaneamente commentato (da riattivare a breve).
| **MAGIS** | Piattaforma IoT multi-tenant geografica per dispositivi, telemetria, allarmi e mappe live | Go (BFF/API Gateway), React + TS + Vite + MapLibre, Magistrala, Keycloak OIDC, SpiceDB, TimescaleDB, PostgreSQL, Redis, FluxMQ MQTT, GeoServer, SeaweedFS S3, collector OPC-UA/Modbus/S7, ingress MQTT/SenML/LoRaWAN |
-->

---

## 🛠️ Stack Tecnologico

| Ambito | Tecnologie |
|---|---|
| **Markup** | HTML5 semantico |
| **Stile** | TailwindCSS (CDN) + `style.css` personalizzato (design token, animazioni, glassmorphism, navbar, light theme) |
| **Interattività** | JavaScript vanilla (`script.js`: animazioni allo scroll, micro-interazioni delle card, toggle tema dark/light, switch lingua IT/EN con persistenza) |
| **Tipografia** | Inter self-hosted (latin 400/500/600) |
| **Icone** | Lucide self-hosted (pinnato) + Iconify |
| **Sfondo** | Aura UnicornStudio (solo tema chiaro) + anelli e glow statici in CSS |
| **CV** | Pagine `cv/` EN/IT con 21 badge Claude Academy (`images/badges/`) e link di verifica, stampa ottimizzata |
| **Analytics** | Google Analytics 4, caricato solo dopo consenso GDPR esplicito |
| **Hosting** | GitHub Pages (statico, senza build) |

---

## 🚀 Avvio in Locale

Nessuna build, nessuna dipendenza — è statico:

```powershell
# dalla root del progetto
python -m http.server 8000
# poi apri http://localhost:8000
```

oppure con Node:

```powershell
npx serve .
```

> In VS Code apri direttamente la cartella **`Portfolio`** (non la sua parent) così Live Server trova `index.html` nella root.

```
Portfolio/
├── index.html              # sezioni + nav compatta + meta SEO/OG + favicon
├── style.css               # token, animazioni, glass, navbar, light theme, tipografia responsive
├── script.js               # animazioni scroll, QR/approval/stepper, tema dark-light, i18n IT/EN
├── images/                 # hero_* + favicons/ + badges/ (21 badge Claude Academy)
├── fonts/                  # Inter latin self-hosted
├── vendor/                 # Lucide self-hosted e pinnato
├── banner/                 # banner cookie GDPR + loader GA4
└── cv/                     # CV inglese/italiano + sezione Licenze e Certificazioni
```

---

## 🔒 Privacy, Cookie & Licenza

* Il sito **non raccoglie dati personali propri** e non usa cookie di profilazione.
* Le statistiche Google Analytics 4 (ID `G-2M6V79H761`) sono anonime e partono **solo dopo il consenso esplicito** dell'utente, tramite il banner personalizzato in `banner/`.
* Il consenso è revocabile in qualsiasi momento dal link "Cookie preferences" nel footer del sito.
* Font (Inter) e icone (Lucide) della pagina principale sono self-hosted: nessuna chiamata esterna a Google Fonts o CDN di icone. Le pagine in `cv/` usano invece Tailwind, Lucide e Google Fonts da CDN.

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
