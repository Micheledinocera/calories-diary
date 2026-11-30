---
tipo: info
aggiornato: 2026-11-30
fonti:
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
| `GET /obiettivi/stima` | `StimaFabbisogno`: `{ kcal, da, a, giorniRegistrati, pesate }`, oppure `null` senza dati sufficienti |

## Fabbisogno stimato

`src/modules/obiettivi/stima.ts`. Regole in [Prodotto](../../business/prodotto.md#requisiti-funzionali-dellmvp).

- `stimaFabbisogno(em, utenteId)` carica l'ultimo `Peso`, i pesi da `mesiPrima(ultimo, 3)` all'ultimo e le voci del diario dalla prima all'ultima pesata, somma le kcal per giorno (`valoriVoce`) e passa tutto a `calcolaStima`.
- `calcolaStima(pesi, kcalPerGiorno)`, funzione pura: media delle kcal dei giorni con kcal > 0 tra prima e ultima pesata, meno la pendenza dei minimi quadrati del peso (kg al giorno) × `KCAL_PER_KG` (7.700), arrotondata a 50. `null` sotto `MIN_PESATE` (3) o `MIN_GIORNI_REGISTRATI` (14), o fuori da 500–10.000.
- `mesiPrima` torna indietro di mesi fermandosi a fine mese (31 mag → 28 feb).
- Test in `test/stima.test.ts`, con l'utente di test `stima` dedicato (i suoi pesi e diario non toccano gli altri test).
