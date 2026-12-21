# Obiettivo — estimated-need-rework

Implementare il nuovo calcolo del fabbisogno stimato deciso nello studio `study-avg-calc`: [Nuovo calcolo del fabbisogno stimato](../../wiki/business/decisione-fabbisogno-stimato.md).

In sintesi: media mobile esponenziale al posto della retta sul peso, peso "del giorno prima" (kcal dalla prima pesata al giorno prima dell'ultima), stima mostrata come intervallo, arrotondamento a 10, almeno 28 giorni e 70% dei giorni registrati, periodo massimo di 3 mesi.

Da decidere all'inizio: fattore della media mobile, confidenza dell'intervallo, cosa salva il pulsante **Imposta**.
