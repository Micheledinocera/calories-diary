---
tipo: info
aggiornato: 2026-12-21
fonti:
  - raw/compiled/estimated-need-rework/2026-12-21-implementazione.md
  - raw/compiled/suggested-kcal/2026-11-30-obiettivo.md
  - raw/compiled/suggested-kcal/2026-11-30-calcolo-e-decisioni.md
  - raw/compiled/suggested-kcal/2026-11-30-finestra-e-calendario.md
  - raw/compiled/suggested-kcal/2026-11-30-periodo-visibile.md
  - raw/compiled/diary/2026-10-25-decisioni-diario.md
---

# Obiettivi

Modulo `src/modules/obiettivi/` (solo router): fabbisogno calorico e ripartizione dei macro dell'utente, e il fabbisogno stimato (`stima.ts`). Regole in [Prodotto](../../business/prodotto.md#requisiti-funzionali-dellmvp).

Un **valore unico per utente**, senza storico: vale per tutti i giorni, anche quelli passati. Sta in colonne dell'entità [`Utente`](./auth.md#entità-utente):

| Campo | Tipo | Note |
|---|---|---|
| `fabbisogno` | int, facoltativo | kcal al giorno, inserite a mano; `null` finché non impostato |
| `quotaCarboidrati`, `quotaGrassi`, `quotaProteine` | int | Percentuali delle kcal, default 50/30/20; vincolo `utente_quote_check`: somma 100 |

## Rotte

Dietro `richiediAutenticazione`:

| Rotta | Risposta |
|---|---|
| `GET /obiettivi` | `Obiettivi`: `{ fabbisogno, ripartizione: { carboidrati, grassi, proteine } }` |
| `PUT /obiettivi` | Body `Obiettivi` (fabbisogno da 500 a 10.000 o `null`, quote intere con somma 100); risponde con gli obiettivi salvati |
| `GET /obiettivi/stima` | `StimaFabbisogno`: `{ kcal, minimo, massimo, da, a, giorniRegistrati, pesate }` (`kcal` è il valore a metà dell'intervallo `minimo`–`massimo`), oppure `null` senza dati sufficienti o con un intervallo troppo largo |

## Fabbisogno stimato

`src/modules/obiettivi/stima.ts`. Regole in [Prodotto](../../business/prodotto.md#requisiti-funzionali-dellmvp), scelte in [Calcolo del fabbisogno stimato](../../business/decisione-fabbisogno-stimato.md).

- `stimaFabbisogno(em, utenteId)` carica l'ultimo `Peso`, i pesi da `mesiPrima(ultimo, MESI_FINESTRA)` (4) all'ultimo e le voci del diario dalla prima pesata al **giorno prima** dell'ultima, somma le kcal per giorno (`valoriVoce`) e passa tutto a `calcolaStima`.
- `calcolaStima(pesi, kcalPerGiorno)`, funzione pura:
  - riempie i giorni senza kcal con la media dei registrati tra le stesse due pesate (o del periodo);
  - per ogni pesata calcola `kg − kcal cumulate fino al giorno prima / KCAL_PER_KG` (7.700) e ne fa una retta dei minimi quadrati pesata: peso `0,5 ^ (giorni prima dell'ultima / DIMEZZAMENTO_GIORNI)` (60), per un fattore di Huber (soglia 1,5 volte la scala dalla mediana dei residui, almeno `OSCILLAZIONE_MINIMA_KG`) ricalcolato per 10 iterazioni. La stima è `−pendenza × 7.700`;
  - l'intervallo è `± t × 7.700 × errore della pendenza`, con l'oscillazione dei residui (almeno `OSCILLAZIONE_MINIMA_KG`, 0,5 kg) e la t di Student all'80% con n − 2 gradi di libertà (espansione di Cornish-Fisher);
  - arrotonda a 10. `null` sotto `MIN_PESATE` (4), `MIN_GIORNI` (14 tra prima e ultima pesata) o `MIN_COPERTURA` (70% dei giorni registrati), con un intervallo oltre `MAX_SEMIAMPIEZZA` (± 100), o fuori da 500–10.000.
- `mesiPrima` torna indietro di mesi fermandosi a fine mese (31 mag → 28 feb).
- Front-end: `FabbisognoStimato.vue` mostra `minimo`–`massimo` e "Circa `kcal`"; **Imposta** salva `kcal`.
- Test in `test/stima.test.ts`, con l'utente di test `stima` dedicato (i suoi pesi e diario non toccano gli altri test).
