# Obiettivo — estimated-need-balance

Calcolo vecchio con migliorie nuove, rimaniamo sui 3 mesi però di storico senza la cosa delle più recenti. Va bene il margine in piccolo e colorato (tipo sopra i 150 in rosso, tra 150 e 100 giallo, sotto i 100 verde).

## Contesto

La v0.10.0 (`estimated-need-rework`) mostra la stima solo con un intervallo al massimo ± 100 kcal: con pesate settimanali servono circa 9 settimane, troppo. L'utente: oltre i 2 mesi le variabili sono così tante che il dato resta comunque spannometrico; tra il calcolo vecchio e quello nuovo preferisce il vecchio, e chiede una via di mezzo. Decisione da cui si parte: [Calcolo del fabbisogno stimato](../../wiki/business/decisione-fabbisogno-stimato.md).

Proposta accettata (dalla discussione):

- come il vecchio: si mostra presto (3 pesate, 14 giorni tra la prima e l'ultima, 70% dei giorni registrati), valore secco in evidenza, tutte le pesate contano uguale;
- dal nuovo: bilancio cumulativo (ogni pesata contro le kcal fino al giorno prima), pesate anomale che contano meno, giorni non registrati con la media della loro settimana, arrotondamento a 10;
- periodo massimo di **3 mesi**;
- sotto il valore, in piccolo, il **margine** (± kcal), colorato in base alla sua ampiezza.
