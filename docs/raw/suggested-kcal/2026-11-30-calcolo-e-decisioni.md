# Fabbisogno suggerito — calcolo e decisioni

Discussione con l'utente sull'idea della nota obiettivo.

## Calcolo

Bilancio energetico: se il peso resta fermo, le kcal mangiate in media sono il fabbisogno reale; se cala o cresce, la differenza (circa **7.700 kcal per kg**) dice di quanto si è sotto o sopra.

**fabbisogno stimato ≈ media kcal dei giorni registrati − (pendenza del peso in kg/giorno × 7.700)**

- **Media delle kcal**: solo i giorni con alimenti registrati, come la media di periodo di `kcal-avg`. Un giorno non salvato è escluso, altrimenti abbasserebbe la media e falserebbe la stima. Un giorno registrato a metà non si distingue da uno completo: si accetta, perché è un caso più raro.
- **Tendenza del peso**: regressione lineare su **tutte le pesate della finestra**, non la differenza pesata per pesata. Il peso oscilla di 1–2 kg al giorno (acqua): su intervalli brevi l'errore è enorme (1 kg in 4 giorni ≈ 1.900 kcal/giorno), su tutta la finestra si attenua.
- **Finestra**: gli ultimi 3 mesi al massimo; se i dati coprono meno, si usa il periodo disponibile.
- **Soglia minima**: almeno **14 giorni registrati** e **3 pesate** nella finestra. Sotto la soglia il suggerimento non compare.
- **Calcolo nel back-end** (coerente con il server come fonte di verità).

## Presentazione

- Valore arrotondato (ai 50 kcal), con accanto su quanti dati si basa, es. "≈ 2.150 kcal, su 62 giorni e 9 pesate".
- Discreto, senza segnalazioni invasive.
- Mostrato in **due punti**: la schermata **Obiettivi** (dove si imposta il fabbisogno) e il **calendario**.
- Un **pulsante** per impostare il suggerimento come fabbisogno.

## Domande aperte

- Dove esattamente nel calendario (es. accanto alla media del periodo)?
- Il pulsante "usa questo valore" c'è in entrambi i punti o solo in Obiettivi?
- La finestra di 3 mesi parte da oggi o dall'ultimo giorno registrato?
