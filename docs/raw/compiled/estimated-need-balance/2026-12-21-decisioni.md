# Decisioni — estimated-need-balance

Dall'utente, dopo l'obiettivo.

- **Colori del margine**: verde, giallo e rosso, anche se la regola del design li riserva allo stato della giornata. Va aggiornata la regola: per la stima vogliono dire "affidabile / così così / poco affidabile". Soglie: **sotto ± 100 verde, da ± 100 a ± 150 giallo, sopra ± 150 rosso**.
- **Con 3 pesate** il margine viene approssimato (la formula è imprecisa con pochissimi dati): non importa, tanto è rosso e il colore dice che la stima non è chiara.
- **Il calcolo, spiegato all'utente**: non è la media dei "numeri magici" di ogni tratto tra due pesate. Quella, pesata sui giorni, si riduce a prima contro ultima pesata (le pesate in mezzo si annullano), e una pesata storta agli estremi sballa tutto. Si calcola invece a ogni pesata il "peso corretto" (peso − kcal mangiate dalla prima pesata al giorno prima / 7.700), che con fabbisogno F scende di F / 7.700 al giorno, e si traccia la retta che passa meglio tra tutti: dalla pendenza viene F, dalla dispersione dei punti il margine.
