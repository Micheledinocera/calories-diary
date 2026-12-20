# Decisione: si tiene MikroORM

Confermato dall'utente il 2026-12-20, dopo il prototipo (`2026-12-20-prototipo-edge-function.md`): l'API resta su **MikroORM** anche nella Edge Function di Supabase. Drizzle + postgres.js scartato: niente riscrittura dei service.

Motivo: il criterio dello studio era rispettato. Il cold start (~1 s dopo inattività, 100–180 ms a caldo) va bene per un'app personale, e l'unico aggiustamento fragile è la copia scrivibile di `process.env` in `apps/api/src/edge.ts` (MikroORM scrive `MIKRO_ORM_COLORS` in `init`, il runtime di Supabase non lo permette). Se un aggiornamento di MikroORM o del runtime la rompe, si vede subito all'avvio della funzione.
