---
tipo: decisione
stato: presa
aggiornato: 2026-12-20
fonti:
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
- quattro aggiustamenti, descritti in [Struttura dell'API](../tecnico/api/struttura.md#edge-function-di-supabase): `sslmode=no-verify` per il certificato del pooler, `process.env` scrivibile per MikroORM, `Buffer` da `node:buffer`, log di pino via `console.log`. Solo il secondo è fragile (dipende da un dettaglio interno di MikroORM), ed è una riga isolata in `edge.ts`: se si rompe, la funzione non parte e si vede subito.

Il workspace si importa con un bundle (`bun edge:bundle`): il nostro codice e `packages/shared` in un file, le dipendenze npm mappate nel `deno.json` della funzione.

## Stato dell'implementazione

Fatto: Redis tolto dall'API (limite dei login su colonne di `utente`), Edge Function `api` e prototipo su un progetto Supabase di prova. Da fare, in una feature successiva: il web verso la funzione (`NUXT_PUBLIC_API_BASE`, CORS), il deploy con migrazioni, `supabase functions deploy` e smoke test su `/health`, il backup notturno da Supabase, il passaggio dei dati da Neon e la dismissione di Render, Neon, Upstash, GHCR e dell'immagine Docker.

## Domande aperte

- Progetto di produzione: si usa quello di prova o se ne crea uno nuovo?
- Certificato del pooler: oggi TLS senza verifica (`sslmode=no-verify`); passare a pg la CA di Supabase sarebbe più sicuro.
- Supabase ha **Postgres 17**, backup e Docker locale il 18: il `pg_dump` 18 del backup e del passaggio da Neon va provato con un restore su 17 (o il dump si fa con il client 17).
- Il `pg_dump` notturno conta come attività che evita la pausa del progetto dopo 7 giorni?
- `supabase functions serve` (stack locale completo in Docker) non è stato provato: in locale il bundle si prova con Deno, ma alcuni limiti del runtime si vedono solo dopo il deploy.
- Memoria usata dal worker: il CLI non la mostra; eventualmente dal pannello.
