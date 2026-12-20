# Domande aperte — verifiche del 2026-12-20

Risposte alle domande aperte di [Spostamento su Supabase](../../wiki/progetto/decisione-supabase.md#domande-aperte).

## Certificato del pooler

Provato sul progetto di prova (Transaction pooler, porta 6543), con `pg` 8.23.1 sia in Node (bun) sia in Deno (immagine `denoland/deno`):

- con le CA di sistema (`ssl: true`) la connessione fallisce: `SELF_SIGNED_CERT_IN_CHAIN`. È il motivo di `sslmode=no-verify`;
- con la CA di Supabase (`ssl: { ca, rejectUnauthorized: true }`) la connessione riesce e il nome del server è verificato (`*.pooler.supabase.com`).

La CA è pubblica e uguale per tutti i progetti e per il pooler condiviso (https://supabase.com/docs/guides/database/connecting-to-postgres, sezione SSL): `prod-ca-2021.crt`, da https://supabase-downloads.s3-ap-southeast-1.amazonaws.com/prod/ssl/prod-ca-2021.crt. Soggetto `CN=Supabase Root 2021 CA`, scade il 26 aprile 2031, SHA-256 `80:70:25:AD:50:D4:ED:21:9D:2C:9C:7D:29:9C:00:4F:82:4E:B0:0C:F7:F6:5A:FE:F6:07:D0:7B:72:E6:CA:FA`.

MikroORM prende dalla stringa di connessione solo host, porta, utente, password e database: `sslrootcert` non arriva a `pg`, la CA va passata in `driverOptions.ssl.ca`. Essendo pubblica si può tenere nel repository e includere nel bundle, senza leggere file a runtime.

## Dump 18 e restore su 17

Provato in locale con il database di sviluppo (Postgres 18, 15 tabelle, ~2.500 righe): dump `pg_dump --format=custom --no-owner --no-privileges` del client 18, restore su un Postgres 17 (`postgres:17-alpine`, 17.12, la versione del progetto di prova):

- con `pg_restore` 17.12: riuscito;
- con `pg_restore` 18 verso il server 17, `--exit-on-error`: riuscito.

In tutti e due i casi il numero di righe di ogni tabella coincide con l'originale. Il backup notturno può restare su `postgres:18-alpine`, e il passaggio da Neon può usare il client 18. Il restore vero sul progetto di produzione resta da provare (estensioni e ruoli di Supabase).

## Il pg_dump notturno evita la pausa?

Non è garantito. Per la documentazione (https://supabase.com/docs/guides/platform/free-project-pausing) un progetto Free va in pausa se nell'ultima settimana non riceve abbastanza «user database activity». Di solito bastano poche richieste al giorno. Il dump è una connessione con query sul database, quindi probabilmente conta, ma la documentazione non lo dice. L'uso quotidiano dell'app basta comunque. Prima della pausa arriva un'email di avviso, e si può riattivare il progetto dal pannello.

## Memoria del worker

Il CLI non la mostra. Si guarda dal pannello (Edge Functions → `api` → metriche) dopo il deploy.
