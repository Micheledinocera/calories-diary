---
tipo: decisione
stato: presa
aggiornato: 2026-12-21
fonti:
  - raw/compiled/study-avg-calc/2026-12-21-obiettivo.md
  - raw/compiled/study-avg-calc/2026-12-21-analisi-media-e-stima.md
  - raw/compiled/study-avg-calc/2026-12-21-decisioni-stima.md
  - raw/compiled/study-avg-calc/2026-12-21-soglie-confermate.md
  - raw/compiled/estimated-need-rework/2026-12-21-obiettivo.md
  - raw/compiled/estimated-need-rework/2026-12-21-media-mobile.md
  - raw/compiled/estimated-need-rework/2026-12-21-decisioni-calcolo.md
  - raw/compiled/estimated-need-rework/2026-12-21-implementazione.md
  - raw/compiled/estimated-need-balance/2026-12-21-obiettivo.md
  - raw/compiled/estimated-need-balance/2026-12-21-decisioni.md
---

# Calcolo del fabbisogno stimato

Come si calcola il [fabbisogno stimato](./prodotto.md#requisiti-funzionali-dellmvp) e perché. Le regole che valgono sono in [Prodotto](./prodotto.md#requisiti-funzionali-dellmvp), il codice in [Obiettivi](../tecnico/api/obiettivi.md#fabbisogno-stimato). La [media di un periodo](./prodotto.md) resta com'è: conta solo i giorni registrati e dice su quanti si basa.

## Da dove si è partiti

- **Primo calcolo** (`suggested-kcal`): media delle kcal − pendenza della retta del peso × 7.700, arrotondata a 50, da 3 pesate e 14 giorni registrati. Il metodo, il bilancio energetico, è giusto e corregge da solo chi sottostima sempre le porzioni. Però con poche pesate la stima oscillava di centinaia di kcal (il peso varia di 0,5–1 kg da una pesata all'altra) senza dirlo, e contava anche le kcal del giorno dell'ultima pesata, che non sono ancora nel peso del mattino.
- **v0.10.0** (`estimated-need-rework`): mostrava la stima solo con un intervallo al massimo ± 100 kcal, su 4 mesi, con le pesate recenti che contavano di più. Con pesate settimanali servivano circa 9 settimane: troppo. Per l'utente oltre i 2 mesi le variabili sono tante che il dato resta comunque spannometrico, e tra i due calcoli preferiva il vecchio.

## Scelte (via di mezzo, `estimated-need-balance`)

- **Si mostra presto, come il primo calcolo**: 3 pesate, 14 giorni tra la prima e l'ultima, 70% dei giorni registrati. Valore secco in evidenza.
- **Il margine dice quanto fidarsi**: sotto il valore, in piccolo, "± kcal" (circa 80%: il valore vero cade dentro 4 volte su 5), colorato **verde** sotto ± 100, **giallo** da ± 100 a ± 150, **rosso** sopra, con una parola ("affidabile", "abbastanza affidabile", "poco affidabile"). Con 3 pesate il margine è molto largo e approssimato: non importa, è rosso e dice già che la stima non è chiara.
- **3 mesi di pesate, tutte uguali**: far contare di più le recenti su un periodo così cambiava poco e complicava.
- **Bilancio cumulativo** (dal calcolo della v0.10.0): il peso si segna di solito una volta a settimana e le kcal ogni giorno, quindi ogni pesata si confronta con le kcal mangiate fino al giorno prima. Per ogni pesata si calcola un "peso corretto" (peso − kcal mangiate dalla prima pesata / 7.700), che con fabbisogno F scende di F / 7.700 al giorno, e si traccia la retta che passa meglio tra tutti. Non è la media dei fabbisogni di ogni tratto tra due pesate: quella, pesata sui giorni, si riduce a prima contro ultima pesata, e una pesata storta agli estremi sballa tutto.
- **Pesate anomale** (es. dopo una cena salata) contano meno; **giorni non registrati** valgono la media dei registrati della loro settimana; **arrotondamento a 10**.

## Limiti accettati

- Il margine tiene conto solo delle oscillazioni del peso, non degli errori di modello: 7.700 kcal/kg vale per il grasso (a inizio dieta si perdono acqua e glicogeno e la stima esce più alta) e un giorno non registrato in cui si è mangiato di più abbassa la stima.
- Una pesata molto anomala sposta ancora la stima di qualche decina di kcal.
