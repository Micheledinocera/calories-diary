---
tipo: info
aggiornato: 2026-12-21
fonti:
  - raw/compiled/estimated-need-balance/2026-12-21-decisioni.md
  - raw/compiled/estimated-need-rework/2026-12-21-implementazione.md
  - raw/compiled/supabase-prototype/2026-12-20-passaggio-a-bun.md
  - raw/compiled/compare-meals/2026-12-20-obiettivo.md
  - raw/compiled/compare-meals/2026-12-20-implementazione.md
  - raw/compiled/sort-options/2026-12-20-obiettivo.md
  - raw/compiled/sort-options/2026-12-20-implementazione.md
  - raw/compiled/percentuale-fabbisogno/2026-12-20-obiettivo.md
  - raw/compiled/suggested-kcal/2026-11-30-obiettivo.md
  - raw/compiled/suggested-kcal/2026-11-30-calcolo-e-decisioni.md
  - raw/compiled/suggested-kcal/2026-11-30-finestra-e-calendario.md
  - raw/compiled/suggested-kcal/2026-11-30-periodo-visibile.md
  - raw/compiled/kcal-avg/2026-11-30-implementazione.md
  - raw/compiled/add-weight/2026-11-30-obiettivo.md
  - raw/compiled/add-weight/2026-11-30-regole.md
  - raw/compiled/tag-system/2026-11-20-implementazione.md
  - raw/compiled/new-reports-fixes/2026-11-16-obiettivo.md
  - raw/compiled/other-fixes/2026-11-04-implementazione.md
  - raw/compiled/minor-fixes/2026-10-30-obiettivo.md
  - raw/compiled/minor-fixes/2026-10-30-ordinamenti.md
  - raw/compiled/meals/2026-10-30-pasti-preferiti.md
  - raw/compiled/meals/2026-10-30-decisioni-utente.md
  - raw/compiled/meals/2026-10-30-modifiche.md
  - raw/compiled/meals/2026-10-30-decisioni-collegamento.md
  - raw/compiled/export-rework/2026-10-30-decisioni-utente.md
  - raw/compiled/export-rework/2026-10-30-vista-per-giorno.md
  - raw/compiled/first-develop/2026-10-25-scaffolding.md
  - raw/compiled/auth/2026-10-25-implementazione.md
  - raw/compiled/offline-cache/2026-10-25-cache-in-analisi.md
  - raw/compiled/foods/2026-10-25-implementazione.md
  - raw/compiled/diary/2026-10-25-decisioni-diario.md
  - raw/compiled/diary/2026-10-25-obiettivo.md
  - raw/compiled/barcode-scan/2026-10-25-libreria-scansione.md
  - raw/compiled/barcode-scan/2026-10-25-sviluppo-da-telefono.md
  - raw/compiled/export/2026-10-25-implementazione.md
  - raw/compiled/pre-deploy/2026-10-25-implementazione.md
  - raw/compiled/ui-tweaks/2026-10-27-task.md
  - raw/compiled/ui-tweaks/2026-10-27-task2.md
  - raw/compiled/ui-tweaks/2026-10-27-decisioni.md
  - raw/compiled/user-login/2026-10-27-implementazione.md
---

# App web

`apps/web`: Nuxt 4 con struttura `app/`. Documentazione: Nuxt (MCP `Nuxt`, https://nuxt.com/docs), Nuxt UI (MCP `nuxt-ui`), Vite PWA (https://vite-pwa-org.netlify.app/frameworks/nuxt).

## Configurazione (`nuxt.config.ts`)

- `ssr: false`: SPA generata come sito statico con `bun run build` (`nuxt generate`, output in `.output/public`).
- Moduli: `@nuxt/ui` (tema: vedi [Tema](#tema)), `@nuxt/eslint`, `@vite-pwa/nuxt`.
- `runtimeConfig.public.apiBase`: URL dell'API, da `NUXT_PUBLIC_API_BASE` (default `http://localhost:3001`), usato dalla build.
- In sviluppo (`$development`) `apiBase` è `/api` e `nitro.devProxy` inoltra `/api/*` a `http://localhost:3001`, togliendo il prefisso: il web chiama la propria origine, senza CORS, e dal telefono l'API si raggiunge attraverso Nuxt. Per questo nel `.env` del web `NUXT_PUBLIC_API_BASE` resta commentato in sviluppo.
- `lang="it"`; in `app.vue` `UApp` usa la locale italiana di Nuxt UI (etichette dei componenti e date del calendario).

## Tema

Linee guida e design system in [Design](../../progetto/design.md).

- `app/app.config.ts`: `primary: "sky"`, `neutral: "slate"`, `success`/`warning`/`error` green/yellow/red. Card con ombra leggera in chiaro e bordo in scuro; overlay di `UDrawer` e `UModal` col colore `velo`; pulsanti disattivati al 50% di opacità (il 75% predefinito si distingueva poco da quelli attivi).
- `app/assets/css/main.css`: i token del design system come variabili `--cd-*` (chiaro su `:root`, scuro su `.dark`), esposti a Tailwind come colori con `@theme inline` (`bg-sfondo`, `bg-traccia`, `bg-ok`, `bg-ok-tenue`, `bg-attenzione`, `bg-oltre`, `bg-carboidrati`, `stroke-proteine`, `shadow-card`…). `--ui-primary` è sky-700 in chiaro e sky-400 in scuro; il testo di stato usa i 700 in chiaro per il contrasto; `--ui-radius` 0.5rem (card da 16px). Il fondo della pagina è `sfondo`, le card `bg-default`.
- Font Figtree in `@theme` (`--font-sans`): `@nuxt/fonts`, incluso in Nuxt UI, lo scarica in build e lo serve dall'app (funziona offline).
- Chiaro/scuro/sistema con il color mode di Nuxt UI (`useColorMode().preference`), salvato sul dispositivo. Componente `SelettoreTema` (usa `ControlloSegmentato`, controllo segmentato generico con `v-model`, compatto: testo 12 px e icona 14 px, così tre opzioni stanno nel menu account anche a 320 px).

## PWA

- Manifest "Calories Diary" / "Calorie", `display: standalone`, `theme_color` `#0369a1` (il primario), `background_color` `#f1f5f9`.
- Icone generate in build da `public/logo.svg` (`pwa-assets.config.ts`, preset `minimal2023`) e inserite nel manifest; `<NuxtPwaAssets />` in `app.vue`.
- Service worker `generateSW` con aggiornamento automatico, fallback di navigazione su `/`, precache di JS, CSS, HTML, immagini e font (non del `.wasm` del lettore di barcode, che serve solo online).
- PWA disattivata in `nuxt dev` (`devOptions.enabled: false`): per provarla serve una build.
- `vite-plugin-pwa` è dipendenza diretta perché i tipi referenziati dal modulo siano risolvibili con i `node_modules` isolati (prima pnpm, ora bun, che migrando da pnpm usa lo stesso schema).

## Chiamate all'API

- `app/composables/useApi.ts`: `api<T>(path, opzioni)` è `$fetch` con `baseURL` dell'API e il token della sessione come `Authorization: Bearer`, un retry, timeout di **90 s** finché il server non ha risposto almeno una volta nella sessione (avvio a freddo dell'hosting gratuito), poi 15 s. Espone `sveglia` (il server ha già risposto).
- Un 401 `NON_AUTENTICATO` su una chiamata con token chiude la sessione e porta a `/login`.
- `app/composables/useAlimenti.ts`: chiamate di `/alimenti` e del lookup per barcode. `app/composables/useDiario.ts`: chiamate di `/diario` e `/obiettivi` (compresa `stimaFabbisogno`). `app/composables/usePastiPreferiti.ts`: chiamate di `/pasti-preferiti`, compresi i tag usati (`tagUsati`). `app/composables/useCondivisioni.ts`: chiamate di `/condivisioni` e `/pubblico`, più `copiaLink`. Le scritture (POST, PATCH, DELETE) non fanno retry: una richiesta scaduta lato client potrebbe essere già stata applicata.
- `app/utils/errori-api.ts`: `normalizzaErrore(err)` trasforma ogni errore in `{ codice, messaggio, status? }`: body di errore dell'API, `TIMEOUT`, `HTTP` o `RETE`.

## Sessione e login

Regole nelle decisioni [Autenticazione multiutente](../../progetto/decisione-autenticazione.md) e [Gestione delle utenze in app](../../progetto/decisione-gestione-utenze.md).

- `app/composables/useSessione.ts`: `sessione`, `accedi(credenziali)`, `rinnova()`, `cambiaUsername(username)` (aggiorna l'utente della sessione, stesso token), `cambiaPassword(dati)` (salva la nuova sessione restituita dall'API), `esci()`. La sessione (`Sessione` di shared) sta in `localStorage` (`calories-diary:sessione`) e viene validata con `sessioneSchema` alla lettura (`app/utils/sessione.ts`): una sessione salvata col vecchio formato (utente con `email`) viene scartata e si rifà il login. Login e scritture non fanno retry: ogni tentativo conta nel rate limit.
- `app/composables/useListaPaginata.ts`: lista caricata 20 elementi alla volta (`useAsyncData` sulla pagina). Da `sm` in su ogni pagina sostituisce la precedente, sotto si aggiunge alle righe già mostrate, senza doppioni; cambiando i filtri riparte dalla prima. La usano le liste di Alimenti e Pasti preferiti, con `components/PaginazioneLista.vue`: `UPagination` da `sm` in su, sotto un elemento in fondo alla lista che chiede la pagina dopo quella ricevuta quando entra in vista (`useIntersectionObserver` di `@vueuse/core`).
- `app/composables/useUtenti.ts`: chiamate di `/utenti` (admin): `elenca`, `crea`, `modifica`, `elimina`.
- `app/middleware/autenticazione.global.ts`: senza sessione ogni pagina porta a `/login`, tranne quelle sotto `/condivisi/`, aperte a chiunque abbia il link; con sessione `/login` porta alla home; `/utenti` porta alla home chi non è admin (l'API lo verifica comunque). Un token scaduto localmente non blocca l'app (uso offline): se ne accorge l'API alla prima chiamata.
- `app/plugins/rinnovo-sessione.client.ts`: rinnovo scorrevole. Chiama `POST /auth/rinnova` all'avvio, al ritorno online e quando l'app torna in primo piano, ma solo se il token ha più di un giorno (`daRinnovare`): resta sempre circa una settimana di margine offline senza chiamare l'API a ogni apertura. Gli errori di rete si ignorano.

## Pagine

- `layouts/default.vue`: le voci "Oggi", "Calendario", "Alimenti" e "Preferiti" ("Oggi" attiva solo sulla home, le altre anche sulle sotto-pagine). Sui telefoni (sotto `sm`) stanno in una barra fissa in basso, con icona e nome e il margine per la safe area, e l'header mostra logo e nome dell'app; da `sm` in su sono link a pillola nell'header. A destra dell'header il menu account in un `UPopover` con username, "Obiettivi", "Profilo", "Gestione utenti" (solo admin), `SelettoreTema` ed "Esci"; il pulsante account è evidenziato su queste pagine. In fondo un footer con la versione dell'app (vedi [Versione](#versione)). `login.vue` è senza layout.
- `pages/login.vue`: logo, titolo e `UAuthForm` di Nuxt UI in una card, con username e password, validato con `credenzialiSchema`; mostra il messaggio d'errore dell'API.
- `pages/index.vue` ("Oggi"): `DiarioGiornata` del giorno locale, sempre modificabile; il giorno si aggiorna quando l'app torna in primo piano (aperta a cavallo della mezzanotte).
- `pages/diario/index.vue`: calendario (`UCalendar`) in una card, con `KcalGiorno` sotto i giorni con voci o peso, posizionato fuori dal pulsante del giorno così l'hover resta centrato sul numero, e la legenda dei pallini, poi `FabbisognoStimato` in fondo alla card; senza fabbisogno solo le kcal e un invito a impostarlo. Carica i riepiloghi del mese mostrato più le settimane vicine; un giorno apre `/diario/<giorno>` (oggi apre `/`). Il bottone "Media" passa il calendario in `range` (al massimo 366 giorni, il limite di `GET /diario`): un giorno non si apre più, e sotto una card mostra `MediaPeriodo` del periodo scelto, con i riepiloghi chiesti a `GET /diario?da&a` (il periodo può uscire dai mesi già caricati). Il bottone "Esporta" apre `/diario/export`.
- `pages/diario/[giorno].vue`: stessa `DiarioGiornata`, in sola lettura finché non si preme "Modifica"; frecce per il giorno prima e dopo.
- `pages/diario/export.vue`: export di condivisione in markdown. `UCalendar` con `range`, `maximum-days` = `MAX_GIORNI_EXPORT` (7) e `max-value` oggi; parte dagli ultimi 7 giorni. "Genera" chiama in parallelo `GET /obiettivi` e `GET /diario/:giorno` per ogni giorno (nessun endpoint dedicato) e mostra l'anteprima; cambiare intervallo la svuota. Azioni: "Condividi" (apre `ModaleCondivisione`), "Scarica .md" (Blob e link `download`), "Copia" (appunti). File `diario-<da>_<a>.md` (`diario-<giorno>.md` per un giorno). In fondo "Link attivi": ogni link con periodo e scadenza, copia e revoca.
- `components/ModaleCondivisione.vue`: durata (`ControlloSegmentato`) e "Mostra il fabbisogno" (spento di default); creato il link mostra l'indirizzo, "Copia link" e, se c'è `navigator.share`, "Condividi".
- `pages/condivisi/[token].vue`: pagina pubblica, senza layout e con `noindex`. La settimana è il selettore del giorno (si apre sul primo con voci, `giornoIniziale`); sotto, il giorno scelto con `StatoGiornata`, `AnelloMacro` nella variante `piccolo`, grammi e percentuale di ogni macro e i pasti con le voci. Ogni giorno della settimana mostra `KcalGiorno` ("–" senza voci); con `obiettivi` e più di un giorno, sotto la legenda, `MediaPeriodo` dei giorni condivisi. Senza `obiettivi` non mostra pallini, confronti né media. Non usa `useAsyncData`, che scarterebbe il codice dell'errore: `NON_TROVATO` mostra "Questo link non è più valido".
- `app/utils/export.ts`: `markdownDiario(giornate, obiettivi)`, funzione pura. Titolo, periodo, obiettivi; con fabbisogno e più di un giorno la riga `**Media giornaliera**` (`mediaKcal`, scarto con la percentuale di `scartoConPercentuale`, giorni registrati su giorni del periodo); tabella "Riepilogo" (kcal e macro per giorno) solo con più giorni; per ogni giorno, in ordine di data, kcal rispetto al fabbisogno e grammi e quota di ogni macro rispetto alla ripartizione, poi una tabella per pasto (alimento e marca, quantità, kcal, macro, totale). Pasti vuoti saltati, giorno vuoto con "Nessun alimento registrato.". Numeri con `formattaValore`; i caratteri markdown dei nomi sono escapati per non rompere le tabelle.
- `pages/obiettivi.vue`: fabbisogno e ripartizione dei macro (validati con `obiettiviSchema`), con i grammi obiettivo sotto ogni quota, una barra della ripartizione, il totale delle quote e "Valori consigliati" (50/30/20); `FabbisognoStimato` nella card del fabbisogno. Qui portano gli inviti a impostare il fabbisogno.
- `pages/profilo.vue`: username (salva solo se valido e diverso dall'attuale), cambio password (attuale, nuova, ripeti; il pulsante si attiva solo quando i tre campi sono validi) e tema.
- `pages/utenti/index.vue` (solo admin): elenco degli utenti con badge "Admin"; "Nuovo" e la matita aprono lo stesso modale (username, password; in modifica la password vuota resta invariata) con "Elimina" e conferma. Il proprio utente rimanda al profilo.
- `components/InputPassword.vue`: `UInput` con il pulsante a occhio per mostrare la password.
- `pages/alimenti/index.vue`: ricerca (300 ms dopo l'ultimo tasto) con il pulsante di scansione (codice di un alimento salvato: lo apre; altrimenti `/alimenti/nuovo?barcode=…`), filtro "Attivi" / "Archiviati" a chip, `SelettoreOrdine` con `ordinamentiElenco` (Più usati, predefinito) e un solo elenco in una card, paginato con `useListaPaginata`.
- `components/SelettoreOrdine.vue`: tendina "Ordina" con le opzioni che riceve. Le opzioni di alimenti e pasti preferiti sono una sola lista, `ordinamentiElenco` in `app/utils/ordinamenti.ts` ("Più usati", "Kcal crescenti", "Kcal decrescenti"), usata dalle due schermate e dai due fogli di scelta.
- `pages/alimenti/nuovo.vue`: ricerca per codice a barre, inserito a mano o letto con la fotocamera (`ScansioneBarcode`; il codice letto va nel campo e avvia la ricerca). Con `?barcode=` nella query la ricerca parte all'apertura. Se il prodotto c'è, precompila il form con kcal, macro e la porzione del provider come predefinita, e mostra avvisi e attribuzione a Open Food Facts; se non c'è, il barcode resta nel form per l'inserimento manuale. Su 409 `ALIMENTO_ESISTENTE` propone di aprire l'alimento esistente. Dopo il salvataggio torna alla pagina da cui si era arrivati (Alimenti o il diario, via `router.back()`; senza storia `/alimenti`) con un toast; lo stesso fa la freccia indietro.
- `pages/alimenti/[id].vue`: in **sola lettura** per default: in cima kcal e macro per 100, barra della ripartizione, badge (verificato, archiviato, codice, Open Food Facts) e "usato N volte" (dall'utente), poi avvisi, porzioni e "Modifica". "Modifica" apre `AlimentoForm` con "Annulla"; salvando si torna alla lettura. In lettura anche archivia/ripristina (solo per sé, spiegato sotto il pulsante) ed elimina (solo se `eliminabile`).
- `components/AlimentoForm.vue`: form condiviso (validato con `nuovoAlimentoSchema`) a card: Prodotto, Valori ("per 100 g / per 100 ml" con `ControlloSegmentato`, kcal e macro col loro colore, barra della ripartizione delle kcal), Porzioni, flag verificato. Ogni campo si valida mentre si digita (`eager-validation`). Lo stato è `StatoFormAlimento` (`app/utils/alimenti.ts`), con valori vuoti mentre si compila; lì anche `statoDaProdotto` (segna il prodotto come verificato), `statoDaAlimento`, `leggiDecimale`, `formattaDecimale`, `arrotonda` e `formattaValore` (arrotondamento solo in visualizzazione).
- `components/InputDecimale.vue`: **l'unico campo numerico dell'app** (`UInputNumber` non si usa: aggiorna il valore solo al blur e, con `it-IT`, legge il punto come separatore delle migliaia). Un `UInput` che accetta virgola o punto come decimale, aggiorna il valore mentre si digita e non riscrive il testo in corso (`12,`). Prop: `decimali` (default 3, come il DB; 0 arrotonda all'intero), `min` (default 0), `max`, `passo` (mostra − e +). Il valore si limita a `min`/`max` al blur e con i pulsanti. Quantità di diario, `SceltaAlimento` e `PastoPreferitoForm`: passo 10; fabbisogno: intero, passo 50; quote dei macro: intere, massimo 100, senza pulsanti.
- `components/ModaleConferma.vue` e `app/composables/useConferma.ts`: ogni conferma dell'app (mai il `confirm()` del browser). `await conferma({ titolo, descrizione?, azione?, icona? })` apre la modale con `useOverlay` di Nuxt UI e risolve `true` solo con il pulsante rosso dell'azione ("Elimina" e cestino di default); "Annulla", Esc o clic fuori valgono no. La usano svuota pasto, elimina spuntino, stella piena, elimina alimento, elimina pasto preferito, elimina utente, revoca link.
- `components/ScansioneBarcode.vue`: modale a schermo pieno su fondo nero (`v-model:open`, evento `letto`) con la fotocamera posteriore (`getUserMedia`, `facingMode: "environment"`), riquadro di mira e "Scrivi il codice a mano" (chiude); una lettura ogni 200 ms, al primo codice valido ferma la fotocamera e si chiude. Lettore: ponyfill `BarcodeDetector` di `barcode-detector` (ZXing-C++ in WebAssembly, via `zxing-wasm`), uguale su tutti i browser (iOS Safari e Firefox non hanno l'API nativa). Ponyfill e `.wasm` (~950 KB) si caricano con `import()` solo all'apertura; il `.wasm` è servito dal nostro bundle (`prepareZXingModule` con `locateFile`), non dal CDN jsDelivr predefinito. Gli errori della fotocamera si mostrano con "Riprova". `getUserMedia` richiede un contesto sicuro: localhost o HTTPS.
- `app/utils/barcode.ts`: `FORMATI_BARCODE` (`ean_13`, `ean_8`, `upc_a`, `upc_e`), `codiceLetto` (primo valore di sole cifre, come la ricerca a mano), `messaggioErroreFotocamera` (errori di `getUserMedia` in italiano).
- `components/AlimentoRiga.vue`: riga di un alimento con marca, macro e kcal per 100; con `to` è un link (lista Alimenti), senza è un pulsante (scelta dell'alimento).
- `pages/pasti-preferiti/index.vue`: ricerca (300 ms dopo l'ultimo tasto), `FiltroPastiPreferiti` ("I miei pasti", predefinito, o "Tutti"), `SelettoreOrdine` con `ordinamentiElenco` (Più usati, predefinito) accanto al filtro, `FiltroTag`; "Confronta" accanto a "Nuovo" mette l'elenco in selezione (`UCheckbox` e riga come pulsante, al massimo `MAX_PIATTI`, "Annulla" per uscire) con il pulsante "Confronta N piatti" fisso in basso, sopra la barra del telefono e lista paginata con `useListaPaginata`, in `PastoPreferitoRiga` (con `to` è un link, senza un pulsante; mostra l'autore se non è dell'utente).
- `components/FiltroTag.vue`: filtro per tag (`v-model` con i tag scelti, in AND). Mostra i 5 più usati (`tagUsati`), più quelli scelti fuori dai 5, e "Altri tag (n)" che espande l'elenco completo ("Meno tag" lo richiude); niente se non ci sono tag. Lo usano `pages/pasti-preferiti/index.vue` e `SceltaPastoPreferito`, che come la pagina ha `FiltroPastiPreferiti` e `SelettoreOrdine` sulla stessa riga, con l'ordine di nuovo su "Più usati" a ogni apertura.
- `pages/pasti-preferiti/confronto.vue`: confronto a colonne (griglia CSS: etichette più una colonna per elemento). Query `piatti` (id separati da virgola, al massimo `MAX_PIATTI` = 3, o `MAX_PIATTI_CON_PASTO` = 2 con un pasto); dalla giornata anche `giorno`, `tipo` e `pasto` (id). Carica i piatti con `trova`, e con un pasto la giornata con la stessa chiave del diario (`giornata-<giorno>`), così dopo "Usa questo" il diario è già aggiornato. Con un pasto: prima colonna il pasto "Adesso", totali dei piatti con `totaliUsabili` (senza gli archiviati), riga "Giornata" con `kcalGiornataCon` e `scartoFabbisogno`, e "Usa questo" (`useConferma` se il pasto ha voci, poi `aggiungiPreferito` con `sostituisci: true` e ritorno a `/diario/<giorno>`). "Aggiungi un piatto" apre `SceltaPastoPreferito` con un titolo suo; la X sotto il nome toglie un piatto. Indietro: la giornata o la schermata dei piatti.
- `app/utils/confronto.ts`: `righeConfronto` (kcal e macro, con il valore da evidenziare: kcal `min`, proteine `max`), `totaliUsabili`, `migliori` (indici da evidenziare, sui valori arrotondati; nessuno con una colonna o valori uguali), `kcalGiornataCon`, `MAX_PIATTI`, `MAX_PIATTI_CON_PASTO`.
- `pages/pasti-preferiti/[id].vue`: tag come badge, totali e voci in sola lettura; "Modifica" ed "Elimina" solo per l'autore, agli altri un testo che spiega come usarlo. `pages/pasti-preferiti/nuovo.vue`: crea un pasto e lo apre.
- `components/PastoPreferitoForm.vue`: nome, tag (`UInputMenu` multiplo con `create-item`: suggerisce i tag esistenti, normalizza quello creato con `tagSchema` e svuota il testo dopo l'aggiunta), voci con quantità e rimozione, alimenti scelti con `SceltaAlimento`, totale aggiornato mentre si compila (`voceDaAlimento`, `conQuantita`, `totaliVoci` in `app/utils/pasti-preferiti.ts`). Validato con `nuovoPastoPreferitoSchema`.
- `components/DiarioGiornata.vue`: `RiepilogoGiornata`, `PesoGiornata` e pasti del giorno. Ogni scrittura sostituisce la giornata con quella restituita dall'API; gli errori vanno in un toast. Un alimento in un pasto principale si aggiunge con `POST /diario/:giorno/pasti` (il pasto può non avere ancora un id), in uno spuntino con `POST /diario/pasti/:id/voci`. Ogni pasto ha l'ancora `pasto-<id>`. In modifica, "Copia da un altro giorno" apre `ModaleCopiaGiorno` (`UCalendar` senza il giorno corrente, anteprima di alimenti e kcal del giorno scelto).
- Drag and drop degli spuntini: `useSortable` di `@vueuse/integrations` (con `sortablejs`, che gestisce anche il touch), solo dalla maniglia degli spuntini. `onUpdate` rimette il nodo dov'era (il DOM resta a Vue), calcola il nuovo ordine con `nuovoOrdine` (`app/utils/diario.ts`, rifiuta gli spostamenti che cambiano l'ordine dei principali) e lo invia con `PUT /diario/:giorno/ordine`.
- `components/DiarioPasto.vue`: un pasto con voci e totale (kcal arrotondate, e sotto il nome la somma dei grammi di carboidrati, proteine e grassi col loro colore, se ha voci); etichetta "Più pesante" e kcal in rosso sul pasto più pesante di una giornata oltre il fabbisogno; in modifica, tocco su una voce per cambiare la quantità o rimuoverla, "Aggiungi alimento", proposta "Come ieri" per un principale vuoto, eliminazione dello spuntino, scopa per svuotare il pasto (`DELETE /diario/pasti/:id/voci`, dopo `useConferma`). Con alimenti ha la stella (`StellaPreferito`, SVG in linea perché `UIcon` è una maschera CSS e non si riempie): vuota apre `ModaleSalvaPreferito`, piena chiede conferma con `useConferma` se il preferito è dell'utente, altrimenti scollega subito; in sola lettura si vede solo quella piena. In modifica ha sempre "Confronta" (link a `/pasti-preferiti/confronto` con `giorno`, `tipo` e `pasto`; per questo riceve la prop `giorno`). Da vuoto ha "Aggiungi preferito" (`SceltaPastoPreferito`, foglio dal basso come `SceltaAlimento`, con ricerca, filtro autore e `FiltroTag`).
- `components/SceltaAlimento.vue`: foglio dal basso (`UDrawer`) ad altezza fissa (90% dello schermo, come `SceltaPastoPreferito`): la ricerca resta in cima, scorre solo la lista e la tastiera del telefono non fa più crescere e calare il foglio. Uno per pasto, con chiave propria, carica i dati solo all'apertura. Fuori dal diario (`PastoPreferitoForm`) non riceve totali e fabbisogno, e non mostra come cambia la giornata. Passo 1: ricerca con pulsante di scansione (codice di un alimento salvato: passa alla quantità; altrimenti `/alimenti/nuovo?barcode=…`), lista con `AlimentoRiga` sotto l'etichetta "Alimenti" (o "Risultati" con una ricerca) e `SelettoreOrdine` con `ordinamentiElenco`, di nuovo su "Più usati" a ogni apertura; la ricerca tiene l'ordine scelto, "Nuovo alimento". Passo 2: chip delle porzioni (predefinita già scelta, più "100 g"; una chip è scelta quando la quantità coincide), `InputDecimale` a passi di 10, kcal e macro di quella quantità e come cambia la giornata (rosso se supera il fabbisogno), "Aggiungi a <pasto>".
- `components/RiepilogoGiornata.vue`: card in cima alla giornata con kcal rimaste (o "Oltre il fabbisogno", o "Imposta il fabbisogno"), `StatoGiornata`, `AnelloMacro`, legenda (grammi rispetto all'obiettivo, in giallo se oltre; sugli schermi stretti il valore va a capo sotto il nome del macro; senza obiettivi le barre mostrano la quota di kcal) e, se la giornata è oltre, la riga "Ha pesato di più…" che porta al pasto.
- `components/AnelloMacro.vue`: anello SVG (raggio 56, tratto 14) con gli spicchi di `anelloMacro`, 3 px di stacco tra uno e l'altro, giro esterno sottile per l'eccesso; al centro kcal e fabbisogno.
- `components/KcalGiorno.vue`: kcal di un giorno sulla stessa riga del pallino di `statoGiornata` (`pallini` in `app/utils/diario.ts`); senza stato solo il numero. Nel calendario e nella pagina condivisa. Con la prop `peso` (solo il calendario) aggiunge sotto il peso con l'icona `i-lucide-weight`, senza "kg" (resta nell'`aria-label` del giorno); le righe del calendario hanno lo spazio per le due righe (`pb-7`). Senza kcal mostra solo il peso.
- `components/FabbisognoStimato.vue`: fabbisogno stimato da `GET /obiettivi/stima` (chiave `stima-fabbisogno`) con `kcal`, il `margine` ("± 60 · affidabile") colorato da `affidabilitaStima` (`app/utils/diario.ts`: `text-success` sotto ± 100, `text-warning` fino a ± 150, `text-error` sopra), il periodo (`periodoStima`), giorni registrati e pesate; non mostra nulla senza stima. "Imposta" salva con `salvaObiettivi` gli obiettivi attuali con il fabbisogno stimato (`kcal`) e aggiorna i dati condivisi `obiettivi` (`useNuxtData`), così la pagina intorno si aggiorna; se il fabbisogno è già quello mostra "Impostato". Nel calendario e in Obiettivi.
- `components/MediaPeriodo.vue`: media giornaliera di un periodo (prop `media` da `mediaKcal`, `giorniPeriodo`, `fabbisogno`): kcal medie, con fabbisogno "su N" e lo scarto in kcal e in percentuale (`scartoConPercentuale`, verde o rosso), e "N giorni registrati su M"; senza giorni registrati "Nessun alimento registrato nel periodo.". Nel calendario e nella pagina condivisa.
- `components/PesoGiornata.vue`: card "Peso" della giornata. In modifica "Aggiungi" o "Modifica" apre una `UModal` con `InputDecimale` (un decimale, 20–400, passo 0,1), validata con `pesoGiornoSchema`, e "Elimina il peso" se c'è; in sola lettura la card c'è solo con un peso. Scrive con `salvaPeso` / `eliminaPeso` di `useDiario`.
- `components/StatoGiornata.vue`: badge con icona e parola per `ok`, `attenzione` (nomina i macro sforati) e `oltre` (kcal in più).
- `app/utils/diario.ts`: nomi e articoli dei pasti, `giornoLocale`, `spostaGiorno`, `formattaGiorno`, `formattaPeso` ("88,5 kg"), `nuovoOrdine`, e la logica del riepilogo: `macro` (ordine carboidrati, proteine, grassi) e `kcalPerGrammo` (4, 4, 9), `ripartizioneGiorno` (quota delle kcal da ogni macro), `obiettiviGrammi`, `statoGiornata` (regola in [Prodotto](../../business/prodotto.md)), `pastoPiuPesante` (più kcal, il primo a parità), `anelloMacro` (spicchi come frazioni di giro ed eccesso), `mediaKcal` (media delle kcal sui soli giorni con kcal > 0, null se nessuno) `scartoFabbisogno` ("150 in meno", "80 in più", "in linea"; usato anche dall'export), `scartoConPercentuale` (per le medie: aggiunge lo scarto in percentuale del fabbisogno, "150 in meno · −8%", arrotondato sul valore assoluto e omesso se fa 0%) e `periodoStima` ("tra il 2 set e l'8 dic", con l'articolo giusto).

## Versione

`nuxt.config.ts` calcola al build `runtimeConfig.public.versione`: `v<version di apps/web/package.json> · <commit corto>`. Il commit viene da `VERCEL_GIT_COMMIT_SHA` su Vercel (al build non c'è `.git`), da `git rev-parse` in locale. La versione cambia solo con una release, il commit a ogni deploy: dal footer si capisce se la PWA si è aggiornata.

## Test

Vitest in ambiente node per il codice puro (`test/`). Per testare i componenti servirà `@nuxt/test-utils`.

## Domande aperte

- Cache offline in sola lettura: contenuto e implementazione in analisi (vedi [Cache offline](../../progetto/decisione-cache-offline.md)).
