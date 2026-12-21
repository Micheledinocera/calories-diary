---
tipo: info
aggiornato: 2026-12-21
fonti:
  - raw/compiled/study-avg-calc/2026-12-21-decisioni-stima.md
  - raw/compiled/estimated-need-rework/2026-12-21-decisioni-calcolo.md
  - raw/compiled/estimated-need-rework/2026-12-21-implementazione.md
  - raw/compiled/estimated-need-balance/2026-12-21-obiettivo.md
  - raw/compiled/estimated-need-balance/2026-12-21-decisioni.md
  - raw/compiled/compare-meals/2026-12-20-obiettivo.md
  - raw/compiled/compare-meals/2026-12-20-implementazione.md
  - raw/compiled/sort-options/2026-12-20-obiettivo.md
  - raw/compiled/sort-options/2026-12-20-implementazione.md
  - raw/compiled/percentuale-fabbisogno/2026-12-20-obiettivo.md
  - raw/compiled/suggested-kcal/2026-11-30-obiettivo.md
  - raw/compiled/suggested-kcal/2026-11-30-calcolo-e-decisioni.md
  - raw/compiled/suggested-kcal/2026-11-30-finestra-e-calendario.md
  - raw/compiled/suggested-kcal/2026-11-30-periodo-visibile.md
  - raw/compiled/kcal-avg/2026-11-30-obiettivo.md
  - raw/compiled/kcal-avg/2026-11-30-decisioni-utente.md
  - raw/compiled/kcal-avg/2026-11-30-implementazione.md
  - raw/compiled/add-weight/2026-11-30-obiettivo.md
  - raw/compiled/add-weight/2026-11-30-regole.md
  - raw/compiled/tag-system/2026-11-20-obiettivo.md
  - raw/compiled/tag-system/2026-11-20-task.md
  - raw/compiled/tag-system/2026-11-20-decisioni-utente.md
  - raw/compiled/tag-system/2026-11-20-implementazione.md
  - raw/compiled/new-reports-fixes/2026-11-16-obiettivo.md
  - raw/compiled/other-fixes/2026-11-04-obiettivo.md
  - raw/compiled/minor-fixes/2026-10-30-obiettivo.md
  - raw/compiled/minor-fixes/2026-10-30-ordinamenti.md
  - raw/compiled/minor-fixes/2026-10-30-toast-pwa.md
  - raw/compiled/meals/2026-10-30-obiettivo.md
  - raw/compiled/meals/2026-10-30-pasti-preferiti.md
  - raw/compiled/meals/2026-10-30-decisioni-utente.md
  - raw/compiled/meals/2026-10-30-modifiche.md
  - raw/compiled/meals/2026-10-30-decisioni-collegamento.md
  - raw/compiled/export-rework/2026-10-30-condividi.md
  - raw/compiled/export-rework/2026-10-30-decisioni-utente.md
  - raw/compiled/first-develop/analisi-iniziale-calorie-tracker.md
  - raw/compiled/first-develop/2026-10-25-decisioni-e-piano.md
  - raw/compiled/auth/2026-10-25-decisioni-utente.md
  - raw/compiled/food-catalog/2026-10-25-obiettivo.md
  - raw/compiled/offline-cache/2026-10-25-decisione-niente-sync.md
  - raw/compiled/foods/2026-10-25-note-ui-ux.md
  - raw/compiled/foods/2026-10-25-decisioni-utente.md
  - raw/compiled/diary/2026-10-25-obiettivo.md
  - raw/compiled/diary/2026-10-25-decisioni-diario.md
  - raw/compiled/export/2026-10-25-obiettivo.md
  - raw/compiled/export/2026-10-25-decisioni-utente.md
  - raw/compiled/pre-deploy/2026-10-25-tasks.md
  - raw/compiled/pre-deploy/2026-10-25-design.md
  - raw/compiled/ui-tweaks/2026-10-27-task.md
  - raw/compiled/user-login/2026-10-27-implementazione.md
---

# Prodotto

Applicazione **personale** per tracciare ogni giorno calorie e macronutrienti. È una PWA installabile, usata soprattutto da Android; offline si possono consultare i dati già scaricati. Può essere resa disponibile a qualche amico, ognuno per uso personale e con i propri dati (vedi [Autenticazione multiutente](../progetto/decisione-autenticazione.md)).

## Obiettivi

- Registrare rapidamente cosa si mangia, per pasto e per giorno.
- Calcolare kcal e macronutrienti a partire da grammi o porzioni.
- Costruire nel tempo una **base dati locale consolidata** degli alimenti abituali, riducendo la dipendenza da fonti esterne. Le regole sono in [Dati degli alimenti](./dati-alimenti.md).

## Non obiettivi (prima versione)

- Qualsiasi interazione social o condivisione tra utenti: ognuno vede solo i propri dati.
- Piani dietetici.
- Micronutrienti dettagliati (vitamine, minerali). Nell'MVP si tracciano solo kcal e macro (carboidrati, grassi, proteine).

## Requisiti funzionali dell'MVP

**Diario**
- Pagina **"Oggi"** divisa per pasti, in quest'ordine: Colazione, Pranzo, Cena (tipi fissi; nessuna schermata di configurazione nell'MVP).
- Colazione, Pranzo e Cena: **uno per giorno**, visibili vuoti anche prima di aggiungerli. Lo **Spuntino** può essere più di uno, si aggiunge con un bottone e si **sposta** in qualsiasi posizione, anche tra gli altri pasti (drag and drop). Gli altri pasti restano nel loro ordine.
- In un pasto vuoto l'app propone gli alimenti dello stesso pasto del giorno prima, da accettare e poi modificare.
- Aggiunta di una voce: alimento e quantità, sempre **in grammi o ml**. Le porzioni dell'alimento sono scorciatoie che impostano la quantità (la predefinita è già scelta); prima di confermare si vedono kcal e macro di quella quantità e come cambia la giornata. Modifica della quantità ed eliminazione.
- Un pasto con alimenti si può **svuotare** in un colpo (pulsante con la scopa accanto alla stella), dopo una conferma: il pasto resta nella giornata, vuoto.
- Nei campi numerici virgola e punto valgono sempre come **separatore decimale**, in tutta l'app.
- Calcolo automatico di kcal e macro; totali per pasto e per giorno: kcal, proteine, carboidrati, grassi.
- Navigazione tra i giorni.

**Obiettivi ed equilibrio** (in `diary`)
- **Fabbisogno calorico giornaliero** dell'utente, inserito a mano nella schermata **Obiettivi**, confrontato con quanto consumato nella giornata. È un valore unico, che vale per tutti i giorni; in futuro forse uno storico.
- **Rapporto carboidrati/grassi/proteine**: l'app propone il valore indicativo **50/30/20**, modificabile a mano, e mostra il rapporto della giornata per far capire se la dieta è equilibrata.
- **Obiettivo in grammi** di ogni macro: fabbisogno × quota ÷ kcal per grammo (4 per carboidrati e proteine, 9 per i grassi). Con 2000 kcal e 50/30/20: 250 g di carboidrati, 100 g di proteine, 67 g di grassi.
- **Stato della giornata**, uguale nella giornata e nel calendario, sempre con colore e parola:
  - **verde** (entro il fabbisogno): kcal ≤ fabbisogno e ogni macro entro il suo obiettivo in grammi;
  - **giallo** (macro oltre l'obiettivo): kcal ≤ fabbisogno, ma almeno un macro oltre il suo obiettivo;
  - **rosso** (oltre il fabbisogno): kcal > fabbisogno.
  Senza fabbisogno impostato non c'è stato.
- **Fabbisogno stimato** (in `suggested-kcal`, rivisto in `estimated-need-rework` e `estimated-need-balance`): l'app stima il fabbisogno reale dalle pesate e dal diario, con il **bilancio energetico cumulativo**: ogni pesata si confronta con le kcal mangiate dalla prima pesata **fino al giorno prima** (ci si pesa al mattino), a 7.700 kcal/kg, e si cerca il fabbisogno che spiega meglio tutte le pesate. Arrotondato a 10, con il **margine** che dice quanto fidarsi. Perché: [Calcolo del fabbisogno stimato](./decisione-fabbisogno-stimato.md).
  - **Periodo**: finisce all'**ultima pesata** e parte dalla **prima pesata entro i 3 mesi** precedenti. Le pesate contano tutte uguale, tranne una lontana dalle altre, che conta meno.
  - **Giorni non registrati**: valgono la media dei giorni registrati tra le stesse due pesate (la loro "settimana"), o di tutto il periodo se tra quelle due pesate non c'è nulla. Un giorno registrato a metà non si distingue: si accetta, è raro.
  - **Soglia**: almeno **3 pesate**, **14 giorni** tra la prima e l'ultima e il **70%** dei giorni (dalla prima pesata al giorno prima dell'ultima) registrato; sotto, o fuori dai limiti del fabbisogno (500–10.000 kcal), non compare nulla.
  - **Margine**: ± kcal a circa l'80% (il valore vero cade dentro 4 volte su 5), dalle oscillazioni delle pesate attorno alla retta, assumendo almeno 0,5 kg di oscillazione. Colore e parola: **verde** "affidabile" sotto ± 100, **giallo** "abbastanza affidabile" da ± 100 a ± 150, **rosso** "poco affidabile" sopra. Con pesate settimanali regolari: rosso all'inizio (± 1.050 con 3 pesate), giallo da circa 7 pesate, verde da circa 10, ± 60 a 3 mesi.
  - **Dove**: sotto il calendario e nella schermata Obiettivi, discreto: "Fabbisogno stimato 2.000 kcal ± 60 · affidabile" e, in piccolo, "Stimato tra il 2 mar e il 25 mag, su 84 giorni registrati e 13 pesate". Il pulsante **Imposta** lo salva come fabbisogno; se è già quello, "Impostato".
- **Pasto più pesante**: solo quando la giornata è oltre il fabbisogno, l'app segnala il pasto con più kcal (a parità, il primo della giornata), con la sua quota sul totale.

**Storico** (in `diary`)
- Vista a **calendario** per il colpo d'occhio (sotto ogni giorno con voci le kcal consumate, sulla stessa riga di un pallino nel colore del suo stato: a colpo d'occhio colore e numero; sotto, il peso del giorno se registrato, con l'icona di una bilancia), poi il dettaglio giorno per giorno: stessa identica visualizzazione della pagina "Oggi", in sola lettura, con un tasto "Modifica".

**Media di un periodo** (in `kcal-avg`): nel calendario il tasto "Media" fa scegliere un periodo (primo e ultimo giorno) e ne mostra la **media delle kcal giornaliere** confrontata con il fabbisogno, es. "1.850 kcal su 2.000 (150 in meno · −8%)": lo scarto in kcal e lo stesso scarto in percentuale del fabbisogno (in `percentuale-fabbisogno`), omessa quando si arrotonda a 0%; senza fabbisogno solo la media. La media conta **solo i giorni con alimenti registrati**: un giorno vuoto è un giorno non registrato, non un digiuno, quindi non la abbassa. Sotto la media si dice su quanti giorni si basa ("5 giorni registrati su 7"). La stessa media, sul periodo esportato, compare nell'export markdown e nel link pubblico quando contengono il fabbisogno.

**Peso** (in `add-weight`): il peso corporeo del giorno, in **kg**, **uno solo per giorno**. Si aggiunge, modifica ed elimina dalla giornata, in modifica; in sola lettura si vede solo se c'è. Nel calendario compare sotto le kcal, con l'icona di una bilancia. Un giorno con il solo peso mostra solo quello. Non è nei link pubblici né nell'export.

**Ricerca e aggiunta alimenti**, in quest'ordine:
1. alimenti locali, ordinati per frequenza e recenza d'uso;
2. codice a barre, con la **fotocamera** o inserito a mano: prima nel nostro DB, poi presso il provider esterno;
3. ricerca testuale presso il provider (fase 2);
4. creazione manuale.

**Ordinamenti** (in `sort-options`): gli stessi per alimenti e pasti preferiti, nelle schermate Alimenti e Pasti preferiti e nei fogli di scelta del diario ("Aggiungi alimento", "Aggiungi preferito"), scelti da una tendina:
- **Più usati**, il predefinito ovunque: quante volte l'utente l'ha usato, poi il più recente, poi per nome; i mai usati in fondo, per nome;
- **Kcal crescenti** e **Kcal decrescenti**: per 100 g/ml per un alimento, del pasto intero per un preferito.

Non ci sono ordinamenti alfabetici né per data: per trovare qualcosa per nome c'è la ricerca. Nei fogli di scelta l'ordine torna a "Più usati" a ogni apertura e la ricerca lo mantiene.

Un pasto preferito è "usato" quando l'utente lo **aggiunge al diario** (anche se alcuni alimenti archiviati vengono saltati); toglierlo dopo non abbassa il conteggio, e salvare un pasto del diario come preferito non conta. I conteggi dei preferiti già esistenti sono partiti dai pasti del diario degli ultimi 30 giorni ancora collegati.

**Schermata Alimenti** (in `minor-fixes`): un solo elenco completo, con l'ordinamento della tendina.

**Pasti preferiti** (in `meals`): composizioni di alimenti salvate per riusarle in altri giorni.
- Un pasto con alimenti ha una **stella**: vuota lo salva tra i preferiti con un nome, piena dice che è identico a un preferito. Un pasto vuoto propone invece "Aggiungi preferito": un preferito si aggiunge **solo a un pasto vuoto**.
- Il **collegamento** tra pasto e preferito si perde quando cambiano le voci del pasto, o quando l'autore cambia quelle del preferito. Cambiare solo il nome o i tag del preferito non lo toglie. Un preferito aggiunto saltando alimenti archiviati non collega il pasto, perché non è identico.
- Toccare la stella piena elimina il preferito se è proprio, dopo una conferma: tutti i pasti collegati perdono il collegamento e il diario non cambia. Su un preferito di un altro utente toglie solo il collegamento di quel pasto.
- Schermata **Pasti preferiti**, come Alimenti: ci sono i pasti di tutti gli utenti, filtrati di base su "I miei pasti". Tutti li vedono, con lo username dell'autore, e li aggiungono al diario; solo l'autore li modifica o li elimina. L'elenco usa gli **Ordinamenti** comuni (sopra).
- **Tag** (in `tag-system`): un solo vocabolario **condiviso** tra tutti gli utenti. Solo l'autore aggiunge o toglie i tag di un preferito, nella sua schermata, scegliendo tra quelli esistenti o creandone di nuovi. Un tag si salva in minuscolo con spazi singoli ("Pre Allenamento" e "pre allenamento" sono lo stesso), da 1 a 30 caratteri, al massimo 10 per pasto. Un tag che nessun pasto ha più non si propone. "Salva come preferito" dal diario crea il pasto senza tag.
- **Filtro per tag**, sempre visibile nella ricerca dei pasti (schermata Pasti preferiti e "Aggiungi preferito" del diario): i **5 tag più usati**, contati sui pasti di tutti gli utenti, e gli altri dietro "Altri tag", che espande l'elenco. Con più tag scelti si vedono solo i pasti che li hanno **tutti**.

**Confronto dei pasti preferiti** (in `compare-meals`): pasti preferiti (piatti) affiancati in colonne, con kcal, carboidrati, proteine e grassi; in verde le kcal più basse e le proteine più alte. Solo piatti, non alimenti: le quantità sono già fissate nel piatto.
- **Dalla giornata**, con "Confronta" sotto ogni pasto (quando la giornata è modificabile): la prima colonna è il pasto com'è adesso, poi **al massimo 2 piatti**. Serve a "aggiustarsi" in una giornata sforata senza togliere e rimettere piatti: la riga **Giornata** dice quante kcal avrebbe il giorno con ciascun piatto al posto del pasto, rispetto al fabbisogno. Gli alimenti archiviati dall'utente non contano, perché il diario li salterebbe.
- **Usa questo**, sotto ogni piatto: sostituisce il pasto con il piatto in un colpo solo (dopo una conferma, se il pasto ha alimenti) e torna alla giornata. Il pasto resta al suo posto, diventa identico al piatto (stella piena) e il piatto conta un uso.
- **Dalla schermata Pasti preferiti**: "Confronta" fa scegliere da 2 a **3 piatti**; senza pasto attuale non c'è la riga Giornata.

**Copia di una giornata** (in `meals`): si valorizza una giornata con i pasti di un'altra del proprio diario. Le voci si **aggiungono** a quelle presenti: ogni pasto principale riceve quelle del pasto corrispondente, gli spuntini vanno in fondo. Non si cancella nulla.

**Porzioni**: porzioni personalizzate per alimento (es. "1 vasetto = 125 g"); se il provider fornisce la porzione, viene proposta come predefinita.

**Export di condivisione** (in `export`): si sceglie un intervallo di giorni, **al massimo una settimana**, e si ottiene un file **markdown**, facile da mandare in giro o da convertire in PDF. Contiene gli obiettivi (fabbisogno e ripartizione dei macro), con fabbisogno impostato e più di un giorno la media giornaliera del periodo (vedi **Media di un periodo**), un riepilogo dei giorni e, per ogni giorno, i totali di consumo rispetto agli obiettivi e il dettaglio di cosa si è mangiato per pasto, con kcal e macro di ogni alimento. Lo genera il front-end dai dati del diario.

**Link pubblico** (in `export-rework`): dall'export si crea un link a una copia fissa dei giorni scelti, che chiunque lo riceva vede senza login, un giorno per volta. Regole in [Link pubblici al diario](../progetto/decisione-link-pubblici.md).

**Niente backup nell'app**: non c'è export/import dei dati in JSON o CSV. Il requisito veniva dall'analisi iniziale local-first, quando i dati stavano solo sul dispositivo; con il [server come fonte di verità](../progetto/decisione-server-fonte-di-verita.md) i dati stanno in PostgreSQL, e la protezione dai guasti è il [backup notturno del database](../progetto/deploy.md#backup-del-database) lato server.

## Requisiti non funzionali

- **Offline in sola lettura**: senza rete si consultano i dati già scaricati, ma non si registra né si modifica nulla (vedi [Server come fonte di verità](../progetto/decisione-server-fonte-di-verita.md)).
- **Inserimento rapido**: un alimento già noto si aggiunge in pochi tocchi.
- **Privacy**: dati solo locali o sul nostro back-end, nessuna telemetria.
- **Attribuzione**: l'app indica che parte dei dati viene da Open Food Facts (licenza ODbL).
- Interfaccia in italiano, tema chiaro, scuro o come il sistema. Linee guida grafiche in [Design](../progetto/design.md).

## Fasi

| Fase | Contenuto |
|---|---|
| **MVP** | Diario, alimenti manuali, lookup per barcode con import (anche da fotocamera), consolidamento locale, recenti e più usati, porzioni, totali, fabbisogno e rapporto macro, storico a calendario, cache offline in sola lettura, export di condivisione in markdown |
| **Fase 2** | Ricette (ingredienti + peso finale, usate come alimenti), grafici dello storico, ricerca testuale presso il provider |
| **Fase 3** | Import di tabelle generiche (CIQUAL, USDA, BDA), ri-sincronizzazione di un alimento dal provider con diff |

Ordine delle feature dell'MVP: `first-develop` (scaffolding), `auth`, `food-catalog`, `offline-cache` (decisione, cache in analisi), `foods`, `diary`, `barcode-scan`, `export`, `deploy` (con il backup del database), poi release `v0.1.0`.

## Domande aperte

- **Da fare**: un toast che inviti a installare la PWA. Era previsto in `minor-fixes` ed è stato rimandato.
- La UI dell'MVP è provvisoria: flussi ed esperienza si validano con un giro di design verso la fine dell'MVP.
- I **non obiettivi** escludono la condivisione tra utenti ("ognuno vede solo i propri dati"), mentre il link pubblico mostra i dati di un utente a chiunque abbia il link: da chiarire se riformulare il non obiettivo (ad esempio escludendo solo le interazioni tra utenti dentro l'app).
- Lo stesso non obiettivo si scontra con i **pasti preferiti** (`meals`), visibili a tutti gli utenti con lo username dell'autore: va riformulato insieme al punto precedente.
