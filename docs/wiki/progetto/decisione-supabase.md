---
tipo: decisione
stato: presa
aggiornato: 2026-12-20
fonti:
  - raw/compiled/supabase-migration/2026-12-20-obiettivo.md
  - raw/compiled/supabase-migration/2026-12-20-domande-aperte.md
  - raw/compiled/supabase-migration/2026-12-20-decisioni.md
  - raw/compiled/supabase-migration/2026-12-20-preview-vercel.md
  - raw/compiled/supabase-migration/2026-12-20-passaggio-e-chiusura.md
  - raw/compiled/supabase-prototype/2026-12-20-decisione-orm.md
  - raw/compiled/supabase-prototype/2026-12-20-prototipo-edge-function.md
  - raw/compiled/supabase-prototype/2026-12-20-via-redis.md
  - raw/compiled/supabase-prototype/2026-12-20-obiettivo.md
  - raw/compiled/study-supabase/2026-12-20-obiettivo.md
  - raw/compiled/study-supabase/2026-12-20-analisi.md
  - raw/compiled/study-supabase/2026-12-20-semplificazioni.md
  - raw/compiled/study-supabase/2026-12-20-decisioni.md
---

# Spostamento su Supabase

I servizi gratuiti usati oggi ([Deploy](./deploy.md): Render, Neon, Upstash, GHCR) danno spesso errori. Lo studio valuta di portare l'API in una Edge Function di Supabase e il database sul Postgres di Supabase, togliendo l'infrastruttura che non serve a un'app personale usata da poche persone. Finché il passaggio non è completo, in produzione vale quanto descritto in [Deploy](./deploy.md) e [Scelte di deploy](./decisione-deploy.md).

## Già deciso

Confermato dall'utente il 2026-12-20:

- **In produzione solo Vercel (web) e Supabase** (API in un'unica Edge Function + database). GitHub resta per repository, deploy e backup. Render, Neon, Upstash e GHCR si dismettono.
- **Il front-end continua a parlare solo con la nostra API**: niente supabase-js nel web, niente Supabase Auth; restano i nostri token JWT ([Autenticazione](./decisione-autenticazione.md)).
- **Via Redis**:
  - il limite globale delle chiamate a Open Food Facts si toglie: quando Open Food Facts risponde 429 l'adapter restituisce già `PROVIDER_OCCUPATO`, lo stesso errore di oggi;
  - la cache dei barcode non trovati si toglie: costa solo una chiamata in più;
  - il limite dei tentativi di login e del cambio password passa su colonne di `utente`, **solo per utente, senza limite per IP**. Si perde il blocco di chi prova molti username dallo stesso IP; restano scrypt e il numero ridotto di username.
- **Via l'immagine Docker** (Dockerfile, profilo `api` di `docker-compose.yml`, build in `/release`): il deploy diventa migrazioni, `supabase functions deploy` e smoke test su `/health`.
- **Restano**: backup notturno cifrato (sul Free i backup di Supabase non si scaricano), CORS (domini diversi), Vercel per il web (le Edge Functions servono HTML solo con dominio custom), helmet e versioni di sessione. In locale resta Docker con il solo Postgres; l'API gira in Node come oggi e la Edge Function è un involucro sottile intorno all'app Express.

## Portabilità del back-end

Tutto il back-end è portabile: Express 5 gira in una Edge Function (esempio ufficiale), così come zod, helmet, cors, `jose`, `packages/shared`, la logica di dominio e l'adapter di Open Food Facts. Supabase consiglia una sola funzione con tutte le route, per ridurre i cold start; le route sono prefissate dal nome della funzione, quindi cambia solo `NUXT_PUBLIC_API_BASE`. I test HTTP restano in Node.

Limiti del piano Free che contano (https://supabase.com/docs/guides/functions/limits, verificati il 2026-12-20): 256 MB di memoria e 2 s di CPU per worker, 500.000 invocazioni al mese, disco di 2 GB, progetto in pausa dopo 7 giorni di poca attività (si riattiva a mano), pooler in modalità transaction senza prepared statement, `verify_jwt = false` necessario per usare i nostri token.

## ORM: MikroORM

Confermato dall'utente il 2026-12-20, dopo il prototipo: l'API resta su **MikroORM** anche nella Edge Function. Drizzle + postgres.js (riscrittura dei service, ~1.300 righe) è scartato.

Il criterio era: si tiene MikroORM se gira senza aggiustamenti fragili e il cold start è accettabile. Sul progetto di prova (Francoforte, Postgres 17):

- tutto il giro funziona: login, diario, alimenti, obiettivi, pasti preferiti, barcode da Open Food Facts, scritture, cambio password, limite dei login;
- tempi: prima chiamata dopo inattività ~1 s (boot del runtime ~230 ms + avvio dell'app ~70 ms + connessione), a caldo 100–180 ms, login ~450 ms; il worker si spegne dopo circa un minuto senza richieste;
- scrypt a 128 MiB (N=2^17) regge nei 256 MB del worker; MikroORM sul Transaction pooler funziona senza modifiche;
- tre aggiustamenti, descritti in [Struttura dell'API](../tecnico/api/struttura.md#edge-function-di-supabase): `process.env` scrivibile per MikroORM, `Buffer` da `node:buffer`, log di pino via `console.log`. Solo il primo è fragile (dipende da un dettaglio interno di MikroORM), ed è una riga isolata in `edge.ts`: se si rompe, la funzione non parte e si vede subito.

Il workspace si importa con un bundle (`bun edge:bundle`): il nostro codice e `packages/shared` in un file, le dipendenze npm mappate nel `deno.json` della funzione.

## Passaggio

Confermato dall'utente il 2026-12-20:

- **Progetto di produzione**: si riusa il progetto Supabase di prova (Francoforte, Postgres 17). Prima di importare i dati da Neon si tolgono i dati di prova e si cambia `JWT_SECRET`.
- **Certificato verificato**: verso Supabase la connessione usa `sslmode=verify-full`, con la CA pubblica di Supabase nel codice ([Database](../tecnico/api/database.md#configurazione)).
- **La produzione attuale non si tocca** finché il nuovo deploy non è provato. Il passaggio avviene con la release successiva, che avvia l'utente.
- **Niente `supabase functions serve` in locale**: la funzione si prova sul progetto Supabase dopo il deploy. In locale resta l'API in Node.

Il codice è pronto: deploy della funzione da `main`, backup verso Supabase, immagine Docker tolta ([Deploy](./deploy.md)). La funzione gira sul progetto con verify-full, e una preview del web su Vercel è stata costruita contro di essa. Non c'è stata una prova completa dall'interfaccia: il database del progetto ha solo i dati di prova.

### Checklist della release del passaggio

Prima di `/release`, a mano:

1. **GitHub**, environment `production`:
   - nuovo secret `SUPABASE_ACCESS_TOKEN`;
   - nuova variabile `SUPABASE_PROJECT_REF`;
   - `DATABASE_URL_DIRECT`: la stringa del Session pooler di Supabase (porta 5432), con `?sslmode=verify-full`;
   - `API_URL`: `https://<ref>.supabase.co/functions/v1/api`.
2. **Secret della funzione** (`supabase/functions/.env`, poi `bunx supabase secrets set --env-file`):
   - `JWT_SECRET` nuovo: le sessioni aperte scadono;
   - `CORS_ORIGINS` con anche `https://calories-diary.vercel.app`.
3. **Dati**: togliere i dati di prova, poi copiare lo schema `public` da Neon. Dump col client 18, `pg_restore --no-owner --no-privileges` verso il Session pooler. Va fatto subito prima della release, senza usare l'app nel frattempo.
4. **Vercel**, Production: `NUXT_PUBLIC_API_BASE` = l'URL della funzione. Togliere `ENABLE_EXPERIMENTAL_COREPACK`.
5. `/release`: il workflow migra il database e fa il deploy della funzione, Vercel fa la build del web.

Dopo la release, quando l'app funziona: spegnere il servizio Render, il progetto Neon e il database Upstash; cancellare l'immagine su GHCR e il secret `RENDER_DEPLOY_HOOK`.

## Domande aperte

- Il `pg_dump` notturno conta come attività che evita la pausa del progetto dopo 7 giorni? La documentazione (https://supabase.com/docs/guides/platform/free-project-pausing) parla di «user database activity» e dice che di solito bastano poche richieste al giorno, ma non cita i dump. L'uso quotidiano dell'app basta comunque, e prima della pausa arriva un'email.
- Restore sul progetto vero: un dump di Postgres 18 si ripristina su Postgres 17 (provato in locale con `pg_restore` 17 e 18), ma non ancora sul database di Supabase, con i suoi ruoli ed estensioni.
- Il workflow `Deploy API` su Supabase non è ancora girato su GitHub: si vede alla release del passaggio.
- Memoria usata dal worker: il CLI non la mostra, si guarda dal pannello dopo il deploy.
