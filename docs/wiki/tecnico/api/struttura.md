---
tipo: info
aggiornato: 2026-12-20
fonti:
  - raw/compiled/supabase-prototype/2026-12-20-passaggio-a-bun.md
  - raw/compiled/supabase-prototype/2026-12-20-via-redis.md
  - raw/compiled/supabase-prototype/2026-12-20-prototipo-edge-function.md
  - raw/compiled/minor-fixes/2026-10-30-ordinamenti.md
  - raw/compiled/export-rework/2026-10-30-decisioni-utente.md
  - raw/compiled/first-develop/2026-10-25-scaffolding.md
  - raw/compiled/auth/2026-10-25-implementazione.md
  - raw/compiled/food-catalog/2026-10-25-open-food-facts-e-perimetro.md
  - raw/compiled/diary/2026-10-25-decisioni-diario.md
  - raw/compiled/user-login/2026-10-27-implementazione.md
---

# Struttura dell'API

`apps/api`: Express 5 + MikroORM 7, ESM, TypeScript compilato con `tsc` in `dist/`. Gira in Node (sviluppo, test, immagine Docker) e, come prototipo, in una [Edge Function di Supabase](#edge-function-di-supabase).

## Cartelle

| Percorso | Contenuto |
|---|---|
| `src/app.ts` | `creaApp(deps)`: costruisce l'app Express senza `listen`, usata anche dai test |
| `src/server.ts` | Entrypoint Node: carica env, inizializza l'ORM, `listen`, chiusura pulita su SIGTERM/SIGINT (timeout 10 s) |
| `src/edge.ts` | Entrypoint della Edge Function di Supabase (vedi sotto) |
| `src/config/env.ts` | `caricaEnv()`: variabili d'ambiente validate con zod; se mancano o non sono valide il processo termina con l'elenco degli errori |
| `src/modules/<dominio>/` | Un modulo per dominio: `*.entity.ts`, `*.service.ts`, `*.routes.ts` |
| `src/middlewares/` | `valida` (zod), `autenticazione` (Bearer), `errori` (404 e gestore centrale), `cors` |
| `src/lib/` | `logger` (pino; `creaLogger(env, destinazione?)`), `errori` (`ErroreApp`), `password` (scrypt), `paginazione` (`paginata`: una pagina di una lista già filtrata e ordinata) |
| `src/db/` | Configurazione ORM, elenco entità, CLI di migrazioni, seed e creazione utenti, seeder — vedi [Database](./database.md) |
| `migrations/` | Migrazioni versionate |
| `test/` | Test di integrazione con Supertest |
| `scripts/bundle-edge.mjs` | Bundle della Edge Function (`bun edge:bundle`) |

## Pattern di un modulo

- **Entity** con `defineEntity` di MikroORM, registrata in `src/db/entita.ts`.
- **Service** creato da una funzione che riceve l'`EntityManager` (`creaXService(em)`), restituisce DTO tipizzati con i tipi di `@calories-diary/shared`, mai entità.
- **Router** creato da una funzione (`xRouter(em)`), montato in `app.ts`. Ogni richiesta ha il proprio fork dell'EntityManager tramite `RequestContext`.
- Validazione con il middleware `valida({ params, query, body })`: i valori validati si leggono con `datiValidati(res, parte)`, perché in Express 5 `req.query` è in sola lettura.

Esempio: [Diario](./diario.md). Le rotte protette leggono l'utente con `utenteCorrente(res)` (vedi [Autenticazione e utenti](./auth.md)).

## Middleware, in ordine

1. `helmet`; CORS limitato a `CORS_ORIGINS` (lista separata da virgole, `*` vale qualsiasi sequenza: es. `https://calories-diary-*.vercel.app`; le richieste senza `Origin` passano).
2. `pino-http` (escluso `/health` dai log di accesso), `express.json` (max 1 MB).
3. `GET /health`, fuori dal `RequestContext`.
4. `RequestContext` di MikroORM, poi le rotte dei moduli: `/auth` e, dietro `richiediAutenticazione`, `/diario`, `/obiettivi`, `/alimenti`, `/catalogo`, `/condivisioni` e (anche dietro `richiediAdmin`) `/utenti`. `/pubblico/:token` è fuori dall'autenticazione: il token nel link è l'unica credenziale.
5. 404 JSON per le rotte sconosciute, gestore centrale degli errori.

## Formato degli errori

Ogni errore è un JSON `{ errore: { codice, messaggio, dettagli? } }` (schema `erroreApiSchema` in shared):

| Caso | Status | `codice` |
|---|---|---|
| `ErroreApp` lanciato dal codice | il suo | il suo (es. `NON_TROVATO`) |
| Validazione zod | 400 | `VALIDAZIONE` (`dettagli` = issue di zod) |
| JSON del body non valido | 400 | `JSON_NON_VALIDO` |
| Token mancante, non valido o scaduto | 401 | `NON_AUTENTICATO` |
| Login con credenziali errate | 401 | `CREDENZIALI_ERRATE` |
| Troppi tentativi di login | 429 | `TROPPI_TENTATIVI` (`dettagli.riprovaTraS`) |
| Prodotto sconosciuto anche al provider | 404 | `PRODOTTO_NON_TROVATO` |
| Provider irraggiungibile o in errore | 503 | `PROVIDER_NON_DISPONIBILE` |
| Troppe chiamate al provider | 429 | `PROVIDER_OCCUPATO` (`dettagli.riprovaTraS`) |
| Ordine dei pasti non valido | 400 | `ORDINE_NON_VALIDO` |
| Eliminazione di un pasto principale | 409 | `PASTO_NON_ELIMINABILE` |
| Prime scritture concorrenti dello stesso giorno | 409 | `CONFLITTO` |
| Rotta sconosciuta | 404 | `NON_TROVATO` |
| Altro | 500 | `ERRORE_INTERNO` (loggato) |

## Health check

`GET /health` risponde `{ stato, db, versione }`: 200 se il DB risponde, 503 altrimenti. Il DB si verifica con `select 1`, perché MikroORM 7 si connette in modo lazy. `versione` è `APP_VERSION` (sha git passato all'immagine Docker, `dev` in locale). È usato dall'HEALTHCHECK Docker, dall'health check di Render e dallo smoke test del [deploy](../../progetto/deploy.md).

## Variabili d'ambiente

Documentate in `apps/api/.env.example`: `NODE_ENV`, `PORT`, `DATABASE_URL` (Neon pooled), `DATABASE_URL_DIRECT` (Neon diretta, solo migrazioni), `CORS_ORIGINS`, `LOG_LEVEL`, `JWT_SECRET` (chiave dei token, almeno 32 caratteri), `APP_VERSION`, `OFF_BASE_URL` (Open Food Facts, default produzione), `OFF_CONTATTO` (email nello User-Agent di OFF, obbligatoria).

## Immagine Docker

`apps/api/Dockerfile`, build dalla root del monorepo: installazione e build con `oven/bun` (`bun install --frozen-lockfile --filter "@calories-diary/api"`), poi un secondo install con `--production`; il runtime su `node:24-slim` riceve la stessa struttura del repo (`/app/apps/api`, `/app/packages/shared`, `node_modules` della root), perché i `node_modules` isolati di bun puntano ai pacchetti con percorsi relativi. `.dockerignore` lascia passare `apps/web/package.json`: bun vuole i manifest di tutti i workspace del lockfile. Utente `node`, HEALTHCHECK su `/health`, cartella di lavoro `/app/apps/api`, `CMD node dist/src/server.js`.

## Edge Function di Supabase

Prototipo dello [spostamento su Supabase](../../progetto/decisione-supabase.md): tutta l'API in una sola funzione, `api`.

- `supabase/` (CLI 3, config in `supabase/config.jsonc`): funzione `api` con `verify_jwt: false`, perché l'autenticazione è la nostra.
- `src/edge.ts`: la stessa app di `creaApp`, montata sotto `/api`, perché Supabase passa i percorsi con il nome della funzione davanti. URL pubblico `https://<ref>.supabase.co/functions/v1/api/...`.
- `bun edge:bundle` (`scripts/bundle-edge.mjs`) mette il nostro codice e `@calories-diary/shared` in `supabase/functions/api/dist/api.js` (non versionato): Deno non risolve `./x.js` in `./x.ts` né il workspace. Le dipendenze npm restano esterne e il `deno.json` della funzione, rigenerato dallo script, le mappa su `npm:<nome>@<versione>` con le versioni esatte di `package.json`. `index.ts` della funzione importa solo il bundle.
- Adattamenti al runtime di Supabase, in `edge.ts`:
  - `process.env` diventa una copia scrivibile prima di `MikroORM.init`: il runtime rifiuta le scritture sull'ambiente e MikroORM scrive `MIKRO_ORM_COLORS`. Dipende da un dettaglio interno di MikroORM;
  - pino scrive con `console.log`: il runtime raccoglie solo l'output di `console`.
- `Buffer` non è globale nel runtime: chi lo usa lo importa da `node:buffer` (oggi `lib/password.ts`).
- Secret della funzione in `supabase/functions/.env` (non versionato; modello `.env.example`), caricati con `bunx supabase secrets set --env-file`. `DATABASE_URL` è la stringa del **Transaction pooler** con `sslmode=no-verify`.
- Deploy: `bun edge:bundle`, poi `bunx supabase functions deploy api --use-api` (bundle lato server, senza Docker). Log: `bunx supabase logs --service functions`.
- In locale il bundle si prova con Deno (`deno run -A --config deno.json index.ts` nella cartella della funzione), ma alcuni limiti del runtime di Supabase (ambiente in sola lettura, `Buffer`) si vedono solo dopo il deploy.
