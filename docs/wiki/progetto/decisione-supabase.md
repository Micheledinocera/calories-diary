---
tipo: decisione
stato: in analisi
aggiornato: 2026-12-20
fonti:
  - raw/compiled/study-supabase/2026-12-20-obiettivo.md
  - raw/compiled/study-supabase/2026-12-20-analisi.md
  - raw/compiled/study-supabase/2026-12-20-semplificazioni.md
  - raw/compiled/study-supabase/2026-12-20-decisioni.md
---

# Spostamento su Supabase

I servizi gratuiti usati oggi ([Deploy](./deploy.md): Render, Neon, Upstash, GHCR) danno spesso errori. Lo studio valuta di portare l'API in una Edge Function di Supabase e il database sul Postgres di Supabase, togliendo l'infrastruttura che non serve a un'app personale usata da poche persone. Finché non è implementato, vale quanto descritto in [Deploy](./deploy.md) e [Scelte di deploy](./decisione-deploy.md).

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

## Da decidere: ORM

| Opzione | Pro | Contro |
|---|---|---|
| **MikroORM** dentro la Edge Function | Nessuna riscrittura di entità e service; migrazioni e test invariati | Nessuna guida per Deno o Supabase (solo per Cloudflare Workers, con funzioni pre-compilate); costo di avvio a ogni cold start da misurare |
| **Drizzle + postgres.js** | Strada documentata da Supabase per database ed Edge Functions; leggero all'avvio; `drizzle-kit pull` ricava lo schema dal database di oggi | Riscrittura dei service (~1.300 righe) senza unit of work; i test HTTP fanno da verifica |

Kysely è un'alternativa più minimale, ma Supabase non la documenta.

**Criterio**: prima un prototipo, cioè una feature di codice su un progetto Supabase di prova, con l'API attuale e MikroORM. Se gira senza aggiustamenti fragili e il cold start è accettabile si tiene MikroORM, altrimenti si passa a Drizzle. Poi si spostano i dati da Neon con dump e restore e si spengono i vecchi servizi.

## Domande aperte

- scrypt usa 128 MiB (N=2^17) su 256 MB del worker: da provare. Se non regge si scende a N=2^16; i parametri sono salvati nell'hash, quindi si ricalcola al login senza invalidare le password.
- pino e pino-http su Deno: da provare; in alternativa log JSON su `console`.
- La Edge Function può importare il workspace pnpm (`@calories-diary/shared`, `apps/api/src`) o serve un bundle o una import map?
- `supabase functions serve` richiede lo stack locale completo avviato?
- Il `pg_dump` notturno conta come attività che evita la pausa del progetto?
- Versione di Postgres su Supabase e compatibilità con il `pg_dump` 18 del backup e del restore iniziale.
- Region: Francoforte anche per Supabase, come oggi.
