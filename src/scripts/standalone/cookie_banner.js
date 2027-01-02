/**
 * @file cookie_banner.js
 * @brief Gestione del consenso cookie GDPR per il portfolio.
 * @details Mostra il banner finché il visitatore non sceglie, salva la scelta
 *          in localStorage con una data di scadenza, carica Google Analytics 4
 *          solo dopo consenso esplicito e permette di modificare o revocare il
 *          consenso in qualsiasi momento. Espone una piccola API pubblica
 *          tramite window.CookieConsent.
 *
 *          Il sito non raccoglie dati personali propri: l'unico dato condiviso
 *          è quello inviato volontariamente via WhatsApp o email.
 * @author Alex Di Paolo
 * @date 2026-11-26
 */

/*
 * IIFE (funzione eseguita subito): racchiudere il codice in una funzione rende
 * private tutte le funzioni di supporto, così l'unica cosa esposta alla pagina è
 * window.CookieConsent e non si sporca lo scope globale.
 */
(function () {
        /**
     * @constant {Object} CONFIG
     * @description Punto unico per i valori del consenso: chiave localStorage,
     *              durata della scelta e ID di Google Analytics 4.
     */
    const CONFIG = {
        // Chiave localStorage usata per salvare le preferenze cookie del visitatore.
        storageKey: "alexdipaolo_cookie_consent",
        // Giorni di validità del consenso prima che il banner ricompaia.
        expiryDays: 365,
        // ID della proprietà Google Analytics 4 (misurazione anonima e aggregata).
        gaMeasurementId: "G-2M6V79H761"
    };

    // Riferimenti DOM memorizzati (gli elementi sono definiti in index.html).
    // Memorizzarli evita di ripetere getElementById a ogni interazione.

    // Contenitore del banner (#cookieBanner): la scheda mostrata alla prima visita.
    const banner = document.getElementById("cookieBanner");
    // Overlay delle preferenze (#cookiePreferences): la finestra con gli interruttori.
    const prefs = document.getElementById("cookiePreferences");
    // Casella Analytics (#cookiePrefsAnalytics): l'interruttore dentro la finestra.
    const analyticsToggle = document.getElementById("cookiePrefsAnalytics");
    // Elemento che aveva il focus prima di aprire la finestra; ci torna alla chiusura.
    let lastFocused = null;

        /**
     * @description Legge il consenso da localStorage. Restituisce null se non esiste
     *   un record, se il JSON salvato non è valido o se il consenso è scaduto.
     *   Un record scaduto viene eliminato.
     * @returns {Object|null} Il consenso ({ necessary, analytics, createdAt, expiresAt }) oppure null.
     */
    function readConsent() {
        try {
            // localStorage salva stringhe: legge prima il testo JSON grezzo.
            const raw = localStorage.getItem(CONFIG.storageKey);
            // Nessun valore salvato: il visitatore non ha ancora scelto.
            if (!raw) return null;

            // Converte la stringa JSON in un oggetto JavaScript.
            const consent = JSON.parse(raw);
            // Protezione da dati corrotti o vecchi record senza data di scadenza.
            if (!consent || !consent.expiresAt) return null;
            // Date.now() è in millisecondi; expiresAt è stato salvato allo stesso modo.
            if (Date.now() > consent.expiresAt) {
                // Consenso troppo vecchio: lo rimuove per richiedere di nuovo la scelta.
                localStorage.removeItem(CONFIG.storageKey);
                return null;
            }
            // Il record esiste ed è valido: lo restituisce al chiamante.
            return consent;
        } catch (e) {
            // localStorage o JSON.parse possono fallire (storage bloccato o
            // JSON malformato). Qualsiasi errore equivale a "nessun consenso valido".
            return null;
        }
    }

        /**
     * @description Salva la scelta di consenso in localStorage e aggiunge i timestamp
     *   createdAt/expiresAt usati da readConsent().
     * @param {Object} consent - Scelta del visitatore, es. { necessary: true, analytics: false }.
     * @returns {void} Niente. Gli errori di storage vengono ignorati di proposito.
     */
    function writeConsent(consent) {
        // Ora attuale in millisecondi, usata come data di creazione e base di scadenza.
        const now = Date.now();
        // Copia la scelta ricevuta e aggiunge i campi di metadati. Object.assign
        // evita di modificare l'oggetto passato dal chiamante.
        const record = Object.assign({}, consent, {
            createdAt: now,
            // Converte expiryDays in millisecondi:
            // giorni * 24 ore * 60 minuti * 60 secondi * 1000 millisecondi.
            expiresAt: now + CONFIG.expiryDays * 24 * 60 * 60 * 1000
        });
        try {
            // localStorage accetta solo stringhe: serializza il record in JSON.
            localStorage.setItem(CONFIG.storageKey, JSON.stringify(record));
        } catch (e) {
            // Lo storage può essere pieno o disabilitato (modalità privata). In quel caso
            // il consenso vale comunque per la sessione corrente, semplicemente non viene salvato.
        }
    }

        /**
     * @description Carica lo script di Google Analytics 4 e configura gtag.
     *   La funzione è idempotente: chiamarla due volte non inserisce due volte lo script.
     * @returns {void} Niente.
     */
    function initializeGoogleAnalytics() {
        // Se GA è già inizializzato non aggiunge di nuovo lo script:
        // aggiorna solo lo stato del consenso e termina.
        if (window.__gaInitialized) {
            updateGAConsent(true);
            return;
        }
        // Flag personalizzato che rende la funzione sicura da chiamare più volte.
        window.__gaInitialized = true;

        // Crea l'elemento script esterno gtag.js.
        const script = document.createElement("script");
        // async: true permette al browser di continuare a leggere la pagina mentre GA si carica.
        script.async = true;
        // Costruisce l'URL dello script con l'ID di misurazione da CONFIG.
        script.src = "https://www.googletagmanager.com/gtag/js?id=" + CONFIG.gaMeasurementId;
        // Lo aggiunge a <head> così il browser inizia a scaricarlo.
        document.head.appendChild(script);

        // Bootstrap standard di gtag: crea la coda dataLayer se manca.
        window.dataLayer = window.dataLayer || [];
        // gtag è un piccolo wrapper che spinge i suoi argomenti in dataLayer.
        // Deve usare l'oggetto arguments (non un array rest) perché è il
        // formato che lo script di Google Tag si aspetta nella coda.
        window.gtag = function () { window.dataLayer.push(arguments); };
        // Registra il timestamp corrente (richiesto dalla configurazione di gtag).
        window.gtag("js", new Date());
        // Configura la proprietà GA4; anonymize_ip maschera l'indirizzo IP del visitatore.
        window.gtag("config", CONFIG.gaMeasurementId, { anonymize_ip: true });
    }

        /**
     * @description Aggiorna la modalità consenso di Google dopo che il visitatore
     *   concede o revoca il consenso analytics.
     * @param {boolean} granted - true consente lo storage analytics, false lo nega.
     * @returns {void} Niente.
     */
    function updateGAConsent(granted) {
        // gtag esiste solo dopo initializeGoogleAnalytics(): controlla prima.
        if (typeof window.gtag === "function") {
            window.gtag("consent", "update", {
                // La condizione ternaria converte il booleano nella stringa attesa da Google.
                analytics_storage: granted ? "granted" : "denied"
            });
        }
    }

        /**
     * @description Applica una scelta salvata: carica Google Analytics se il consenso
     *   analytics è stato accettato, altrimenti nega lo storage analytics.
     * @param {Object} consent - Oggetto consenso con campo booleano `analytics`.
     * @returns {void} Niente.
     */
    function applyConsent(consent) {
        // Controllo di verità: solo un consenso esplicito carica lo script analytics.
        if (consent.analytics) {
            initializeGoogleAnalytics();
        } else {
            // Nessun consenso: assicura che GA non memorizzi nulla per questo visitatore.
            updateGAConsent(false);
        }
    }

        /**
     * @description Mostra il banner cookie aggiungendo la classe CSS che lo anima
     *   in entrata (vedi .cookie-banner.is-visible nel foglio di stile).
     * @returns {void} Niente.
     */
    function showBanner() {
        // Il controllo su null evita errori se il markup del banner manca.
        if (banner) banner.classList.add("is-visible");
    }

        /**
     * @description Nasconde il banner cookie rimuovendo la classe di visibilità.
     * @returns {void} Niente.
     */
    function hideBanner() {
        // Controllo su null come sopra: se manca, il banner resta semplicemente nascosto.
        if (banner) banner.classList.remove("is-visible");
    }

        /**
     * @description Apre la finestra preferenze e preseleziona l'interruttore analytics
     *   in base al consenso salvato (non selezionato se non c'è nulla di salvato).
     * @returns {void} Niente.
     */
    function openPrefs() {
        // Legge la scelta attualmente salvata così l'interruttore riflette la realtà.
        const saved = readConsent();
        // !! converte il risultato in un vero booleano: false se non c'è nulla
        // di salvato o se analytics è stato negato.
        if (analyticsToggle) analyticsToggle.checked = !!(saved && saved.analytics);
        // Ricorda dov'era il focus per ripristinarlo alla chiusura della finestra.
        if (prefs && !prefs.classList.contains("is-visible")) {
            lastFocused = document.activeElement;
        }
        // Aggiungere la classe rende visibile l'overlay tramite CSS.
        if (prefs) prefs.classList.add("is-visible");
        // Sposta il focus della tastiera dentro la finestra di dialogo.
        const first = getFocusable()[0];
        if (first) {
            first.focus();
            if (document.activeElement !== first) {
                window.requestAnimationFrame(() => first.focus());
            }
        }
    }

        /**
     * @description Restituisce i controlli focalizzabili attualmente dentro la finestra.
     * @returns {Array<HTMLElement>} Elementi focalizzabili visibili e abilitati.
     */
    function getFocusable() {
        if (!prefs) return [];
        return Array.from(
            prefs.querySelectorAll('a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])')
        ).filter((el) => el.getClientRects().length > 0);
    }

        /**
     * @description Chiude la finestra preferenze rimuovendo la classe di visibilità.
     * @returns {void} Niente.
     */
    function closePrefs() {
        if (!prefs || !prefs.classList.contains("is-visible")) return;
        // Rimuovere la classe avvia la transizione CSS di chiusura.
        prefs.classList.remove("is-visible");
        // Riporta il focus al controllo che aveva aperto la finestra.
        if (lastFocused && typeof lastFocused.focus === "function" && document.contains(lastFocused)) {
            lastFocused.focus();
        }
        lastFocused = null;
    }

        /**
     * @description Accetta tutte le categorie di cookie, salva la scelta, la applica
     *   e nasconde sia il banner sia la finestra.
     * @returns {void} Niente.
     */
    function acceptAll() {
        // necessary è sempre true (il sito non può funzionare senza);
        // analytics è true perché il visitatore ha cliccato "Accetta tutto".
        const consent = { necessary: true, analytics: true };
        // Salva la scelta così sopravvive ai ricaricamenti della pagina.
        writeConsent(consent);
        // Carica subito GA, senza aspettare un ricaricamento.
        applyConsent(consent);
        // Chiude l'interfaccia ora che la scelta è stata fatta.
        hideBanner();
        closePrefs();
    }

        /**
     * @description Accetta solo i cookie strettamente necessari, salva la scelta,
     *   nega analytics e nasconde sia il banner sia la finestra.
     * @returns {void} Niente.
     */
    function acceptNecessary() {
        // Il visitatore ha rifiutato i cookie opzionali: analytics resta false.
        const consent = { necessary: true, analytics: false };
        // Salva la scelta.
        writeConsent(consent);
        // Assicura che lo storage analytics sia negato.
        applyConsent(consent);
        // Chiude l'interfaccia.
        hideBanner();
        closePrefs();
    }

        /**
     * @description Salva le categorie selezionate nella finestra preferenze
     *   (i cookie necessari sono sempre attivi).
     * @returns {void} Niente.
     */
    function savePreferences() {
        // Costruisce l'oggetto consenso dallo stato dell'interruttore. La doppia negazione
        // gestisce un elemento mancante e converte il valore della checkbox in booleano.
        const consent = {
            necessary: true,
            analytics: !!(analyticsToggle && analyticsToggle.checked)
        };
        // Salva, applica e chiude l'interfaccia.
        writeConsent(consent);
        applyConsent(consent);
        hideBanner();
        closePrefs();
    }

        /**
     * @description Revoca completamente il consenso: elimina il record salvato,
     *   nega lo storage analytics, chiude la finestra e mostra di nuovo il banner.
     * @returns {void} Niente.
     */
    function withdraw() {
        try {
            // Eliminare la chiave fa sì che il prossimo caricamento conti come prima visita.
            localStorage.removeItem(CONFIG.storageKey);
        } catch (e) {
            // Ignora gli errori di storage: UI e stato analytics cambiano comunque.
        }
        // Dichiara a Google di smettere di usare lo storage analytics per questo visitatore.
        updateGAConsent(false);
        // Chiude la finestra e chiede di nuovo al visitatore di scegliere.
        closePrefs();
        showBanner();
    }

        /**
     * @description Restituisce il record di consenso corrente, o null se il visitatore
     *   non ha ancora scelto (o il record è scaduto).
     * @returns {Object|null} L'oggetto consenso salvato oppure null.
     */
    function getStatus() {
        // Delega a readConsent così scadenza e parsing vivono in un unico punto.
        return readConsent();
    }

        /**
     * @description Collega ogni pulsante di banner e finestra al proprio gestore e
     *   fa chiudere la finestra anche cliccando sullo sfondo scuro.
     * @returns {void} Niente.
     */
    function wireEvents() {
        // Cerca i pulsanti qui (non al caricamento del modulo) così il DOM è pronto.
        // Pulsante "Accetta tutto" nel banner.
        const acceptAllBtn = document.getElementById("cookieBannerAcceptAll");
        // Pulsante "Solo necessari" nel banner.
        const necessaryBtn = document.getElementById("cookieBannerNecessary");
        // Pulsante "Gestisci preferenze" nel banner.
        const manageBtn = document.getElementById("cookieBannerManage");
        // Pulsante "x" di chiusura nell'intestazione della finestra.
        const prefsClose = document.getElementById("cookiePrefsClose");
        // Pulsante "Salva preferenze" nel piè di pagina della finestra.
        const prefsSave = document.getElementById("cookiePrefsSave");
        // Pulsante "Accetta tutto" nel piè di pagina della finestra.
        const prefsAcceptAll = document.getElementById("cookiePrefsAcceptAll");

        // Clic su "Accetta tutto" -> abilita ogni categoria e chiude l'interfaccia.
        if (acceptAllBtn) acceptAllBtn.addEventListener("click", acceptAll);
        // Clic su "Solo necessari" -> rifiuta i cookie opzionali e chiude l'interfaccia.
        if (necessaryBtn) necessaryBtn.addEventListener("click", acceptNecessary);
        // Clic su "Gestisci preferenze" -> apre la finestra con lo stato salvato.
        if (manageBtn) manageBtn.addEventListener("click", openPrefs);
        // Clic sulla "x" -> chiude la finestra senza salvare.
        if (prefsClose) prefsClose.addEventListener("click", closePrefs);
        // Clic su "Salva preferenze" -> salva solo le categorie selezionate.
        if (prefsSave) prefsSave.addEventListener("click", savePreferences);
        // Clic su "Accetta tutto" nella finestra -> stesso comportamento del pulsante nel banner.
        if (prefsAcceptAll) prefsAcceptAll.addEventListener("click", acceptAll);

        // Cliccare l'area scura attorno alla finestra la chiude. La finestra
        // stessa è un figlio, quindi i clic al suo interno hanno un e.target diverso
        // e non attivano questo gestore.
        if (prefs) {
            prefs.addEventListener("click", (e) => {
                // e.target === prefs significa che il clic è arrivato sullo sfondo dell'overlay.
                if (e.target === prefs) closePrefs();
            });
        }

        // Supporto tastiera con la finestra aperta: Escape la chiude e Tab
        // scorre i controlli senza uscire nella pagina sottostante.
        document.addEventListener("keydown", (e) => {
            if (!prefs || !prefs.classList.contains("is-visible")) return;
            if (e.key === "Escape") {
                e.preventDefault();
                closePrefs();
                return;
            }
            if (e.key !== "Tab") return;
            const focusable = getFocusable();
            if (!focusable.length) {
                e.preventDefault();
                return;
            }
            const first = focusable[0];
            const last = focusable[focusable.length - 1];
            const active = document.activeElement;
            if (e.shiftKey) {
                if (active === first || !prefs.contains(active)) {
                    e.preventDefault();
                    last.focus();
                }
            } else if (active === last || !prefs.contains(active)) {
                e.preventDefault();
                first.focus();
            }
        });
    }

        /**
     * @description Avvia il flusso di consenso: collega i pulsanti, poi mostra il
     *   banner (nessun consenso valido) oppure applica silenziosamente quello salvato.
     * @returns {void} Niente.
     */
    function init() {
        // Collega tutti i gestori di clic prima di mostrare qualsiasi cosa.
        wireEvents();

        // Controlla se esiste un consenso già salvato e non scaduto.
        const consent = readConsent();
        if (!consent) {
            // Prima visita (o consenso scaduto): chiede al visitatore di scegliere.
            showBanner();
            return;
        }

        // Visitatore di ritorno con una scelta valida: la applica e tiene nascosto il banner.
        applyConsent(consent);
        hideBanner();
    }

    // API pubblica: permette ad altri script (o alla console) di riaprire il banner,
    // leggere lo stato corrente o revocare il consenso. Le funzioni sono esposte
    // per riferimento, così mantengono lo stesso scope interno.
    window.CookieConsent = {
        acceptAll,
        acceptNecessary,
        withdraw,
        getStatus,
        showBanner,
        openPreferences: openPrefs
    };

    // Avvia lo script appena il DOM è pronto.
    // Se il documento è ancora in caricamento, attende DOMContentLoaded; altrimenti
    // (script con defer o in fondo a <body>) parte subito.
    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", init);
    } else {
        init();
    }
})();
