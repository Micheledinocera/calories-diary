# Decisioni — fabbisogno stimato

Dall'utente, dopo l'analisi in `2026-12-21-analisi-media-e-stima.md`.

## Decise

- **Media di un periodo**: resta com'è.
- **Intervallo**: la stima si mostra sempre come intervallo (es. "1.620–1.780 kcal"), non come valore secco.
- **Durata minima**: almeno **28 giorni** tra la prima e l'ultima pesata del periodo.
- **Media mobile**: l'andamento del peso (e delle kcal) si calcola con una **media mobile esponenziale**, che pesa di più i giorni recenti, al posto della retta dei minimi quadrati su 3 mesi.
- **Arrotondamento a 10 kcal**, non più a 50.
- **Il peso di un giorno è "del giorno prima"**: ci si pesa al mattino, quindi il peso del giorno _d_ riflette le kcal mangiate fino al giorno _d − 1_. Le kcal da abbinare al periodo tra la pesata del giorno _p_ e quella del giorno _u_ sono quelle dei giorni da _p_ a _u − 1_.
  - Oggi il calcolo non ne tiene conto: conta le kcal da _p_ a _u_ compreso, quindi include l'ultimo giorno (che non ha ancora effetto sul peso misurato).

## Proposte da confermare nella feature di implementazione

- Media mobile come quella dei calcolatori adattivi: peso di tendenza giornaliero `T(d) = T(d−1) + α · (peso(d) − T(d−1))`, con α ≈ 0,1. Nei giorni senza pesata si interpola tra le pesate vicine. Variazione di peso = differenza tra le tendenze ai due estremi, kcal con la stessa pesatura esponenziale.
- Intervallo: dall'oscillazione dei pesi attorno alla tendenza (deviazione standard dei residui) si ricava l'incertezza della variazione di peso, × 7.700, sommata all'incertezza della media delle kcal. Estremi arrotondati a 10.
- Se l'intervallo è molto largo (es. più di ± 300 kcal) si mostra comunque, perché è stato deciso di mostrare sempre l'intervallo. In alternativa si può nascondere solo sopra quella soglia.
- Il pulsante **Imposta** salva il centro dell'intervallo.

## Domande aperte

- Copertura minima dei giorni registrati nel periodo (proposta: 70%)?
- Valore di α (quanto in fretta la stima segue i cambiamenti) e se la finestra di 3 mesi resta.
- Livello di confidenza dell'intervallo (proposta: circa 80%, per non avere intervalli troppo larghi).
- L'intervallo largo va nascosto sopra una soglia, o mostrato sempre?
