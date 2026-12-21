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
---

# Calcolo del fabbisogno stimato

Come si calcola il [fabbisogno stimato](./prodotto.md#requisiti-funzionali-dellmvp) e perché. Le regole che valgono sono in [Prodotto](./prodotto.md#requisiti-funzionali-dellmvp), il codice in [Obiettivi](../tecnico/api/obiettivi.md#fabbisogno-stimato). La [media di un periodo](./prodotto.md) resta com'è: conta solo i giorni registrati e dice su quanti si basa.

## Perché il calcolo è cambiato

Il primo calcolo (media delle kcal − pendenza della retta del peso × 7.700, arrotondato a 50, con 3 pesate e 14 giorni registrati) usava il metodo giusto, il bilancio energetico, che corregge da solo chi sottostima sempre le porzioni. I limiti erano altrove:

- **Soglie troppo basse rispetto al rumore del peso**, che oscilla di 0,5–1 kg da una pesata all'altra: con 3 pesate in 14 giorni l'errore valeva circa ± 550 kcal, e il valore arrotondato a 50 sembrava più preciso di quanto fosse.
- **Una retta su 3 mesi** reagiva lentamente ai cambiamenti e mescolava fasi diverse (mantenimento, poi dieta).
- **Il peso di un giorno riflette le kcal del giorno prima** (ci si pesa al mattino), ma si contavano le kcal fino al giorno dell'ultima pesata compreso.

## Scelte

- **Il peso si segna di solito una volta a settimana**, le kcal ogni giorno. Una media mobile giornaliera del peso, pensata per chi si pesa ogni giorno, è stata scartata: avrebbe dovuto inventare i giorni in mezzo.
- **Bilancio cumulativo**: ogni pesata si confronta con le kcal mangiate dalla prima pesata al giorno prima di quella. Tra due pesate settimanali è la variazione di peso contro le kcal della settimana passata, come voleva l'utente. Si cerca il fabbisogno che spiega meglio tutte le pesate insieme. Con kcal costanti dà lo stesso risultato del calcolo precedente; con kcal che cambiano, le variazioni di peso spiegate dalle kcal non contano come rumore.
- **Pesate recenti contano di più, ma poco** (si dimezzano ogni 60 giorni): il periodo non è lungo e l'utente non voleva far pesare troppo le ultime misure.
- **Periodo massimo di 4 mesi**, non 3: serve per arrivare a ± 50 kcal con pesate settimanali. Non 6: il fabbisogno cambia con il peso, la stima sarebbe riferita a un periodo troppo vecchio.
- **Intervallo invece di un valore secco**, all'80%: il valore vero cade dentro circa 4 volte su 5. Più largo sarebbe inutile, più stretto spesso sbagliato.
- **Si mostra appena ha senso**: quando l'intervallo è al massimo ± 100 kcal, non dopo un numero fisso di giorni (il minimo di 28 giorni deciso nello studio è stato tolto). L'utente punta a ± 50, che arriva da solo con il tempo; ± 300 (es. 1.650–1.950 su 1.800) sarebbe inutile, perché tra il minimo e il massimo si passa dal dimagrire all'ingrassare.
- **Oscillazione minima di 0,5 kg** anche quando i dati sembrano più regolari: poche pesate che cadono per caso in linea darebbero un intervallo strettissimo ma falso.
- **Pesate anomale** (es. dopo una cena salata) contano meno.
- **Arrotondamento a 10**, non più a 50.

## Limiti accettati

- Il ± tiene conto solo delle oscillazioni del peso, non degli errori di modello: 7.700 kcal/kg vale per il grasso (a inizio dieta si perdono acqua e glicogeno e la stima esce più alta) e i giorni non registrati valgono la media della loro settimana (se sono quelli in cui si mangia di più, la stima esce più bassa).
- Con pesate quotidiane molto ballerine e appena sopra la soglia, la stima compare di rado e l'intervallo copre meno dell'80% (circa 69% in simulazione). Una correzione provata non cambiava quasi nulla.
- Una pesata molto anomala sposta ancora la stima di qualche decina di kcal.
