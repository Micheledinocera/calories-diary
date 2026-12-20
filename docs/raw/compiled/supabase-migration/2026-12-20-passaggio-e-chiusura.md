# Passaggio a Supabase: cosa fa questa feature e cosa resta per la release — 2026-12-20

L'utente ha chiesto di chiudere la feature senza altri test intermedi. Il codice per il passaggio è pronto. Il passaggio vero (dati, variabili, spegnimento dei vecchi servizi) si fa con la prossima release, che avvia l'utente.

## Fatto nella feature

- Workflow `Deploy API` (solo da `main`): `bun install`, migrazioni sul database di Supabase via Session pooler, `bun edge:bundle`, `APP_VERSION` del commit come secret della funzione, `supabase functions deploy api`, smoke test su `/health` con la versione del commit. Niente più immagine, GHCR e Render.
- Tolti l'immagine Docker dell'API (`apps/api/Dockerfile`, `.dockerignore`) e il profilo `api` di `docker-compose.yml`. In locale Docker serve solo per Postgres.
- Backup notturno: se `DATABASE_URL_DIRECT` è di Supabase, `pg_dump` verifica il certificato con la CA di Supabase (`PGSSLROOTCERT`, presa da `apps/api/src/db/ca-supabase.ts`). Con Neon resta come prima, quindi funziona anche prima del cambio del secret. Provato in locale verso il Session pooler del progetto con `sslmode=verify-full`: dump riuscito. Il dump contiene anche gli schemi di Supabase (`auth`, `storage`…): per un restore si prende solo `public` (`pg_restore -n public`).
- `/release`: le migrazioni girano su Supabase, le variabili nuove vanno nei secret della funzione o su Vercel, e il controllo prima del push è `bun edge:bundle` invece della build dell'immagine.
- Install di Vercel corretto (`bun install --frozen-lockfile`): con `bunx bun@1.4.5` la build del web falliva.

## Checklist della release del passaggio

Prima di `/release`, a mano:

1. **GitHub, environment `production`**:
   - nuovo secret `SUPABASE_ACCESS_TOKEN` (token personale di Supabase);
   - nuova variabile `SUPABASE_PROJECT_REF`;
   - `DATABASE_URL_DIRECT`: la stringa del Session pooler di Supabase (porta 5432), con `?sslmode=verify-full`;
   - `API_URL`: `https://<ref>.supabase.co/functions/v1/api`.
2. **Secret della funzione** (`supabase/functions/.env`, poi `bunx supabase secrets set --env-file`):
   - `JWT_SECRET` nuovo, perché quello del prototipo è stato usato nelle prove. Le sessioni aperte scadono e si rifà il login;
   - `CORS_ORIGINS` con anche `https://calories-diary.vercel.app`.
3. **Dati**: togliere i dati di prova dal database di Supabase, poi copiare lo schema `public` da Neon. Dump col client 18 di Neon, `pg_restore --no-owner --no-privileges` verso il Session pooler. Va fatto subito prima della release, senza usare l'app nel frattempo.
4. **Vercel, Production**: `NUXT_PUBLIC_API_BASE` = l'URL della funzione. Togliere `ENABLE_EXPERIMENTAL_COREPACK`.
5. `/release`: il workflow migra e fa il deploy della funzione, Vercel fa la build del web da `main`.

Dopo la release, quando l'app funziona: spegnere il servizio Render, il progetto Neon e il database Upstash, e cancellare l'immagine su GHCR e il secret `RENDER_DEPLOY_HOOK`.
