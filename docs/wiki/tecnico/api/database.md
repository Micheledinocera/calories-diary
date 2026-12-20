---
tipo: info
aggiornato: 2026-12-20
fonti:
  - raw/compiled/supabase-migration/2026-12-20-decisioni.md
  - raw/compiled/supabase-migration/2026-12-20-passaggio-e-chiusura.md
  - raw/compiled/supabase-prototype/2026-12-20-passaggio-a-bun.md
  - raw/compiled/supabase-prototype/2026-12-20-via-redis.md
  - raw/compiled/supabase-prototype/2026-12-20-prototipo-edge-function.md
  - raw/compiled/first-develop/2026-10-25-scaffolding.md
  - raw/compiled/auth/2026-10-25-implementazione.md
  - raw/compiled/food-catalog/2026-10-25-open-food-facts-e-perimetro.md
  - raw/compiled/diary/2026-10-25-decisioni-diario.md
  - raw/compiled/pre-deploy/2026-10-25-implementazione.md
  - raw/compiled/ui-tweaks/2026-10-27-decisioni.md
  - raw/compiled/user-login/2026-10-27-implementazione.md
---

# Database, migrazioni e seed

Documentazione di MikroORM: https://mikro-orm.io/docs (qui solo le scelte del progetto).

## Configurazione

`src/db/mikro-orm.config.ts`, funzione `creaConfigOrm(env, { diretta })`:
- driver PostgreSQL, `clientUrl` da `DATABASE_URL`, oppure da `DATABASE_URL_DIRECT` con `diretta: true` (migrazioni);
- entità elencate in `src/db/entita.ts`;
- estensioni `Migrator` e `SeedManager`;
- `sslmode` della stringa di connessione diventa l'opzione `ssl` di pg. MikroORM prende dalla stringa solo host, porta, utente, password e database, quindi `sslrootcert` non arriverebbe a pg:
  - `require` e `verify-*` attivano TLS con il certificato sempre verificato. Per gli host `*.supabase.com` e `*.supabase.co` (pooler e connessione diretta) si usa la CA pubblica di Supabase, in `src/db/ca-supabase.ts` (`CN=Supabase Root 2021 CA`, scade il 26 aprile 2031). Il file è nel codice, così finisce nel bundle della funzione. Con le CA di sistema il pooler fallisce (`SELF_SIGNED_CERT_IN_CHAIN`). Per gli altri host si usano le CA di sistema;
  - senza `sslmode`, niente TLS (Docker locale);
  - qualsiasi altro valore (`no-verify` compreso) blocca l'avvio, così un valore rimasto non diventa una connessione senza TLS;
- naming di default: proprietà camelCase → colonne snake_case (`creatoIl` → `creato_il`).

## Migrazioni e seed

Si usa uno script nostro, `src/db/cli.ts`, non la CLI di MikroORM: lo stesso comando funziona in sviluppo (tsx, con `.env`) e nel workflow di deploy (`bun run --cwd apps/api migration:up`, verso il Session pooler).

| Comando (in `apps/api`) | Cosa fa |
|---|---|
| `bun migration:create <nome>` | Genera una migrazione TS dalle differenze tra entità e snapshot |
| `bun migration:up` | Applica le migrazioni pendenti (anche `bun db:migrate` dalla root) |
| `bun migration:down` | Annulla l'ultima migrazione |
| `bun seed` | Lancia `DatabaseSeeder` (anche `bun db:seed` dalla root) |
| `bun seed:demo <username>` | Dati finti per i test di usabilità (anche `bun db:seed:demo` dalla root) |
| `bun utente:crea <username> [--admin]` | Crea un utente, o un admin (anche dalla root) — vedi [Autenticazione e utenti](./auth.md#creazione-degli-utenti) |
| `bun utente:admin <username>` | Rende admin un utente esistente (anche dalla root) |

- Dalla root questi comandi usano `bun run --cwd apps/api`, non `bun --filter`, che non passa lo stdin (serve alla password di `utente:crea`).
- Le migrazioni stanno in `apps/api/migrations/` con lo snapshot dello schema (`.snapshot-*.json`, aggiornato solo da `migration:create`); vengono compilate in `dist/migrations/`.
- Le migrazioni **non** girano all'avvio dell'API: le lancia la [pipeline di deploy](../../progetto/deploy.md#pipeline-dellapi), prima di pubblicare la funzione.
- `DatabaseSeeder` oggi non inserisce nulla: i tipi di pasto sono fissi nel codice e gli utenti si creano con `utente:crea`. Resta come posto per dati futuri.
- `seed:demo` (`src/db/seeders/demo.seeder.ts`) riempie un utente già creato con `utente:crea` e **senza diario** (altrimenti rifiuta: non si mescola a dati veri) e non gira mai con `NODE_ENV=production`. Imposta fabbisogno 2000 e 50/30/20, crea 27 alimenti con porzioni (entrano nel pool condiviso, con l'utente come autore) e circa 5 settimane di diario da menu tipo: per lo più entro il fabbisogno, un macro oltre ogni qualche giorno, oltre il fabbisogno il sabato, due giorni vuoti, oggi solo colazione e pranzo. Il test `test/demo.test.ts` verifica che ogni menu tipo dia lo stato dichiarato.
- La migrazione `diario` ha trasformato `pasto` da lista dei tipi di pasto per utente a pasti di un giorno, cancellando le righe esistenti (non avevano un giorno).
- La migrazione `alimenti_condivisi` ha reso gli alimenti un pool condiviso: uso e archivio di ogni proprietario sono passati in `uso_alimento`, `utente_id` è diventato `autore_id`, e gli alimenti con lo stesso barcode di utenti diversi sono stati uniti nel più aggiornato (voci e usi spostati, porzioni dei doppioni perse). Il `down` torna a un proprietario per alimento (l'autore) ma non separa i doppioni uniti.

## Test

Il `globalSetup` di Vitest ricrea il database `calories_diary_test` (drop, migrazioni, utenti di test, seed). I test dell'API usano un provider finto: Open Food Facts non viene mai chiamato. Le variabili di test sono in `vitest.config.ts`; l'URL del database si può cambiare con `DATABASE_URL_TEST`.
