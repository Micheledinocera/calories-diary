# Implementazione — estimated-need-rework

Calcolo in `apps/api/src/modules/obiettivi/stima.ts`, risposta `StimaFabbisogno` con `minimo` e `massimo` in più (`packages/shared/src/obiettivi.ts`), UI in `FabbisognoStimato.vue`: "Fabbisogno stimato 1.950–2.060 kcal" e, in piccolo, "Circa 2.000 kcal, stimato tra … su … giorni registrati e … pesate". **Imposta** salva `kcal`, il valore a metà.

## Come funziona

- A ogni pesata: `peso − kcal cumulate / 7.700`, dove le kcal cumulate vanno dalla prima pesata al giorno prima di quella pesata. Con il fabbisogno giusto questo valore scende di `fabbisogno / 7.700` al giorno: si stima con una retta pesata.
- Peso di una pesata nella retta: `0,5 ^ (giorni prima dell'ultima / 60)`, per la recenza, per un fattore di robustezza (Huber, soglia 1,5 volte l'oscillazione misurata sulla mediana dei residui, almeno 0,5 kg) per le pesate anomale.
- Oscillazione per l'intervallo: dispersione pesata dei residui, almeno 0,5 kg. Intervallo con la **t di Student** a n − 2 gradi di libertà invece della z: con poche pesate anche l'oscillazione stimata è incerta, e con la z l'intervallo era troppo ottimista.
- La query delle voci si ferma al giorno prima dell'ultima pesata.

## Quando compare, con dati perfetti

Per via dell'oscillazione minima di 0,5 kg, anche con pesate perfettamente regolari:

- una pesata a settimana: dalla **10ª pesata** (9 settimane), ± 90; a 13 pesate ± 55;
- una pesata al giorno: da **33 giorni**, ± 90.

## Verifica con simulazione

2.000 casi simulati per scenario, fabbisogno vero 2.100, kcal giornaliere variabili (± 500), rumore del peso σ:

| Pesate | σ 0,4 kg: mostrate · copertura · ± medio | σ 0,7 kg: mostrate · copertura · ± medio |
|---|---|---|
| 13 settimanali | 100% · 93% · 58 | 97% · 80% · 73 |
| 17 settimanali | 100% · 94% · 39 | 100% · 82% · 50 |
| 18, due a settimana | 100% · 92% · 68 | 82% · 78% · 83 |
| 35 quotidiane | 100% · 91% · 85 | 21% · 69% · 93 |

"Copertura" è quante volte il valore vero cade nell'intervallo (obiettivo 80%).

Limite noto: con pesate molto ballerine e appena sopra la soglia (ultima riga), la stima compare di rado e solo quando i dati sembrano per caso più tranquilli, quindi l'intervallo copre meno dell'80%. Provata una correzione (oscillazione "tipica" di 0,6 kg mescolata a quella misurata): non cambiava quasi nulla, tolta.

Una pesata anomala (+2,5 kg nella penultima settimana di 13) sposta la stima di circa 30 kcal.
