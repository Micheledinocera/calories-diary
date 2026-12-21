# Media mobile — quanto pesano i giorni recenti

L'utente: i giorni recenti devono pesare di più, ma non troppo, perché il periodo (al massimo 3 mesi) non è lungo. Il valore lo sceglie l'agente.

Due cose distinte, con due parametri:

1. **Lisciare il peso** (togliere le oscillazioni d'acqua): tendenza `T(d) = T(d−1) + 0,1 · (peso(d) − T(d−1))`, il valore classico dei calcolatori adattivi. Nei giorni senza pesata si interpola tra le pesate vicine. Questo non decide quanto pesano i giorni recenti, toglie solo il rumore.
2. **Pesare i giorni recenti**: ogni giorno del periodo ha un peso che si **dimezza ogni 45 giorni** andando indietro dall'ultimo. Un giorno di 45 giorni fa conta la metà dell'ultimo, uno di 90 giorni fa (inizio del periodo massimo) un quarto. Su un periodo di 28 giorni la differenza tra primo e ultimo giorno è piccola (circa 0,65 contro 1).

Calcolo: per ogni giorno _d_ da _p_ (prima pesata) a _u − 1_ (giorno prima dell'ultima), fabbisogno del giorno = kcal(d) − (T(d+1) − T(d)) × 7.700. La stima è la **media pesata** (pesi del punto 2), con la media delle kcal fatta sui soli giorni registrati e la variazione di tendenza su tutti i giorni. Con pesi tutti uguali torna esattamente il bilancio energetico di oggi (media kcal − variazione di peso / giorni × 7.700).
