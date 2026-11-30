# Implementazione — kcal-avg

- **Interpretazione**: il fabbisogno è un valore unico per l'utente, quindi "la media del fabbisogno" di un periodo è la **media delle kcal giornaliere assunte confrontata con il fabbisogno** (es. "1.850 kcal su 2.000 (150 in meno)").
- **Regola della media** (`mediaKcal` in `apps/web/app/utils/diario.ts`): solo i giorni con kcal > 0; un giorno vuoto è un giorno non registrato, non un digiuno. Sotto la media si dice su quanti giorni registrati si basa ("5 giorni registrati su 7").
- **Calendario**: pulsante "Media" accanto a "Esporta". In modalità media il calendario seleziona un periodo (al massimo 366 giorni, il limite di `GET /diario`) invece di aprire un giorno. I totali del periodo arrivano da `GET /diario?da&a`, perché il periodo può coprire più mesi rispetto a quelli già caricati.
- **Pagina del link condiviso**: la media del periodo compare solo se il link include il fabbisogno (`mostraFabbisogno`) e i giorni sono più di uno.
- **Export markdown**: stessa regola, riga `**Media giornaliera**: … · N giorni registrati su M` sotto gli obiettivi, solo con fabbisogno impostato e più di un giorno.
- Calcolo nel front-end, come `statoGiornata`: è una derivazione dei totali che l'API già restituisce, nessuna modifica all'API.
