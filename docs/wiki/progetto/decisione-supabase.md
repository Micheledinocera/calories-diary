---
tipo: decisione
stato: presa
aggiornato: 2026-12-20
fonti:
  - raw/compiled/legacy-hosting-shutdown/2026-12-20-obiettivo.md
  - raw/compiled/legacy-hosting-shutdown/2026-12-20-dismissione.md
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

I servizi gratuiti usati fino alla `v0.8.0` (Render, Neon, Upstash, GHCR) davano spesso errori. Per questo l'API è passata in una Edge Function di Supabase e il database sul Postgres di Supabase, togliendo l'infrastruttura che non serve a un'app personale usata da poche persone. Il passaggio è in produzione dalla `v0.9.0` (2026-12-20); com'è fatto oggi il deploy è in [Deploy](./deploy.md).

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
- **La produzione precedente non si tocca** finché il nuovo deploy non è provato: il passaggio avviene con una release.
- **Niente `supabase functions serve` in locale**: la funzione si prova sul progetto Supabase dopo il deploy. In locale resta l'API in Node.

Fatto con la release `v0.9.0` (2026-12-20):

- secret e variabili di GitHub e della funzione, con un `JWT_SECRET` nuovo (le sessioni sono ripartite da zero);
- `NUXT_PUBLIC_API_BASE` di Vercel puntato alla funzione;
- dati di prova tolti e schema `public` copiato da Neon. Le righe di ogni tabella sono risultate uguali;
- release: migrazioni, deploy della funzione e smoke test dal workflow. Al primo giro il deploy si è fermato per un permesso mancante del token, `edge_functions_secrets_write` (vedi [Deploy](./deploy.md#pipeline-dellapi)), poi il job rilanciato è riuscito.

L'utente ha verificato l'app in produzione. Dopo il passaggio il backup notturno parte da Supabase (provato a mano: riuscito). Render, Neon, Upstash e il pacchetto su GHCR sono dismessi, e il secret `RENDER_DEPLOY_HOOK` è stato tolto.

## Domande aperte

- Il `pg_dump` notturno conta come attività che evita la pausa del progetto dopo 7 giorni? La documentazione (https://supabase.com/docs/guides/platform/free-project-pausing) parla di «user database activity» e dice che di solito bastano poche richieste al giorno, ma non cita i dump. L'uso quotidiano dell'app basta comunque, e prima della pausa arriva un'email.
- Restore di un backup notturno di Supabase: non ancora provato. Il dump contiene anche gli schemi di Supabase, e per l'app si ripristina solo `public`.
- Memoria usata dal worker: il CLI non la mostra, si guarda dal pannello dopo il deploy.
