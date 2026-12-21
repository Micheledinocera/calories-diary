---
tipo: decisione
stato: presa
aggiornato: 2026-12-21
fonti:
  - raw/compiled/study-avg-calc/2026-12-21-obiettivo.md
  - raw/compiled/study-avg-calc/2026-12-21-analisi-media-e-stima.md
  - raw/compiled/study-avg-calc/2026-12-21-decisioni-stima.md
  - raw/compiled/study-avg-calc/2026-12-21-soglie-confermate.md
---

# Nuovo calcolo del fabbisogno stimato

Revisione del [fabbisogno stimato](./prodotto.md#requisiti-funzionali-dellmvp), decisa e **non ancora implementata**: finché una feature non la realizza, vale il calcolo descritto in [Prodotto](./prodotto.md#requisiti-funzionali-dellmvp) e in [Obiettivi](../tecnico/api/obiettivi.md#fabbisogno-stimato). La [media di un periodo](./prodotto.md) resta com'è: conta solo i giorni registrati e dice su quanti si basa.

## Perché

Il metodo di oggi (bilancio energetico: media delle kcal − tendenza del peso × 7.700) è quello giusto, e corregge da solo chi sottostima sempre le porzioni. I limiti sono altrove:

- **Soglie troppo basse rispetto al rumore del peso**, che oscilla di 0,5–1 kg al giorno. Con 3 pesate in 14 giorni l'errore della pendenza vale circa ± 550 kcal; con pesate settimanali per 8 settimane circa ± 110; con una pesata al giorno per 3 mesi circa ± 20. Mostrata arrotondata a 50, la stima sembra più precisa di quanto sia.
- **Una retta su 3 mesi** reagisce lentamente ai cambiamenti (passaggio dal mantenimento alla dieta, peso più basso) e mescola fasi diverse.
- **Il peso di un giorno riflette le kcal del giorno prima** (ci si pesa al mattino), ma oggi si contano le kcal fino al giorno dell'ultima pesata compreso.
- Limiti accettati: 7.700 kcal/kg vale per il grasso, quindi nelle prime settimane di una dieta (acqua e glicogeno) la stima esce più alta; i giorni non registrati si assumono "nella media", e se sono quelli in cui si mangia di più la stima esce più bassa. La copertura minima limita il secondo effetto.

## Regole decise

- **Media mobile esponenziale** al posto della retta dei minimi quadrati: tendenza del peso giorno per giorno, con più peso ai giorni recenti; la variazione di peso è la differenza tra le tendenze agli estremi del periodo.
- **Peso "del giorno prima"**: tra la pesata del giorno _p_ e quella del giorno _u_ contano le kcal dei giorni da _p_ a _u − 1_.
- **Intervallo**: la stima si mostra come intervallo (es. "1.620–1.780 kcal"), non come valore secco.
- **Arrotondamento a 10 kcal**, non più a 50.
- **Soglie**: almeno **28 giorni** tra la prima e l'ultima pesata, e almeno il **70%** dei giorni che contano per le kcal con alimenti registrati.
- **Periodo**: resta di **3 mesi** al massimo, a ritroso dall'ultima pesata. Con la media mobile è il massimo dei dati considerati, non il peso di ogni giorno. I 28 giorni minimi servono anche a far assestare la media mobile.

## Proposte da confermare nell'implementazione

- Tendenza `T(d) = T(d−1) + α · (peso(d) − T(d−1))` con α ≈ 0,1; nei giorni senza pesata il peso si interpola tra le pesate vicine; kcal con la stessa pesatura esponenziale.
- Intervallo dalla deviazione standard dei pesi attorno alla tendenza (incertezza della variazione di peso × 7.700) più l'incertezza della media delle kcal, a una confidenza di circa l'80%.
- Il pulsante **Imposta** salva il centro dell'intervallo.

## Domande aperte

- Valore di α, e se usare lo stesso fattore per le kcal.
- Confidenza dell'intervallo, e se nasconderlo quando è molto largo (es. oltre ± 300 kcal) o mostrarlo sempre.
- Cosa salva **Imposta** (proposta: il centro dell'intervallo).
