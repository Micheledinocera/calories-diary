# Soglie confermate — fabbisogno stimato

Dall'utente, dopo `2026-12-21-decisioni-stima.md`.

- **Copertura minima: 70%** dei giorni del periodo con alimenti registrati.
- **Periodo: resta di 3 mesi** al massimo, a ritroso dall'ultima pesata.

Note dalla discussione:

- Con la media mobile i 3 mesi sono il **massimo di dati considerati**, non il peso di ogni giorno: i giorni recenti contano di più, quelli di inizio periodo poco. La finestra serve a non portarsi dietro dati vecchi e a limitare il carico della query.
- I 28 giorni minimi servono anche a far **assestare la media mobile**: le prime pesate la condizionano molto, e con meno di qualche settimana la tendenza non è ancora affidabile.
- La copertura del 70% si calcola sui giorni che contano per le kcal (dalla prima pesata al giorno prima dell'ultima).

## Domande aperte

- Fattore della media mobile (proposta α ≈ 0,1 per il peso) e se usare lo stesso per le kcal.
- Confidenza dell'intervallo (proposta circa 80%) e se nasconderlo sopra una certa larghezza.
