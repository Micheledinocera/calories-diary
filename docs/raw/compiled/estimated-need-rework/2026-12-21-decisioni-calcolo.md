# Decisioni sul calcolo — estimated-need-rework

Dall'utente, dopo `2026-12-21-media-mobile.md` (che resta come prima proposta, superata da questa).

## Il dato di fondo

Le kcal si registrano ogni giorno, il peso **di solito una volta a settimana**. La lisciatura giornaliera del peso (proposta in `2026-12-21-media-mobile.md`) è pensata per pesate quotidiane: con pesate settimanali andrebbero inventati i giorni in mezzo e ogni pesata peserebbe troppo. **Scartata.**

L'utente: ha senso legare ogni pesata soprattutto alla media delle kcal della settimana prima, per cercare un pattern.

## Decise

- **Bilancio cumulativo**: a ogni pesata si confronta il peso con le kcal mangiate dalla prima pesata fino al giorno prima di questa. Tra due pesate settimanali è esattamente "la variazione di peso contro le kcal della settimana passata". Si cerca il fabbisogno che spiega meglio tutte le pesate insieme (regressione). Con kcal costanti dà lo stesso risultato del bilancio di oggi; con kcal che cambiano, le variazioni di peso spiegate dalle kcal non contano come rumore.
- **Giorni non registrati**: valgono la media dei giorni registrati tra le stesse due pesate (la "settimana" di quel giorno); se tra quelle due pesate non c'è nessun giorno registrato, la media di tutto il periodo.
- **Pesate recenti contano di più, ma poco**: il peso di una pesata si dimezza ogni **60 giorni** andando indietro dall'ultima.
- **Periodo massimo di 4 mesi** (non più 3), a ritroso dall'ultima pesata: serve a raggiungere ±50 kcal anche con pesate settimanali. Non 6 mesi: il fabbisogno cambia con il peso, e la stima sarebbe riferita a un periodo troppo vecchio.
- **Pesate anomale** (lontane dalle altre, es. dopo una cena salata) contano meno invece di spostare la stima.
- **Intervallo**: contiene il valore vero circa 4 volte su 5 (80%). Tiene conto solo delle oscillazioni del peso, non degli errori di modello (7.700 kcal/kg, acqua a inizio dieta, giorni non registrati).
- **Oscillazione minima assunta: 0,5 kg** per pesata, anche se i dati sembrano più regolari: evita intervalli strettissimi ma falsi quando poche pesate cadono per caso in linea.
- **Quando compare**: appena l'intervallo è **al massimo ± 100 kcal**, poi si stringe da solo verso ±50 e sotto. Paletti: almeno **4 pesate**, almeno **14 giorni** tra la prima e l'ultima, almeno il **70%** dei giorni che contano (dalla prima pesata al giorno prima dell'ultima) con alimenti registrati. Il minimo fisso di 28 giorni deciso nello studio è sostituito da questa regola.
- **Imposta** salva il valore a metà dell'intervallo.
- Restano: peso "del giorno prima", arrotondamento a 10, limiti 500–10.000.

Tempi indicativi (calcolati con uno script, una pesata a settimana, pesate regolari / meno regolari): 4 mesi → ± 34 / ± 48; 3 mesi → ± 50 / ± 70. Con due pesate a settimana i tempi si dimezzano circa.
