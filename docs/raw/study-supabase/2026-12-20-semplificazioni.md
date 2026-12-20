# Semplificazioni dell'infrastruttura

Richiesta dell'utente (2026-12-20): con lo spostamento su Supabase, ripensare anche l'infrastruttura che si può togliere senza perdere funzioni. Il progetto è personale e lo usano poche persone.

Questa nota contiene proposte, non ancora confermate dall'utente.

## Da togliere senza perdere funzioni

### Redis e Upstash, del tutto

Oggi Redis serve a tre cose; nessuna richiede davvero un servizio a parte.

- **Limite globale delle chiamate a Open Food Facts** (12 al minuto): si toglie. Quando Open Food Facts risponde 429, l'adapter lo trasforma già in `PROVIDER_OCCUPATO` (`open-food-facts.ts`), cioè lo stesso errore che l'app mostra oggi quando scatta il nostro limite. Con poche persone il limite di Open Food Facts (15 letture al minuto) non si raggiunge, e i prodotti trovati restano salvati nel nostro catalogo.
- **Cache dei barcode non trovati** (24 ore): si toglie. Un barcode sconosciuto scansionato di nuovo costa una chiamata in più a Open Food Facts, e nessuno se ne accorge.
- **Limite dei tentativi di login e del cambio password**: si tiene la protezione, perché l'API è pubblica su internet, ma più semplice. Due colonne su `utente` (tentativi falliti e blocco fino a) invece dei contatori; solo per utente, **senza il limite per IP**. Così sparisce anche la domanda su quale intestazione porti l'IP del client dietro Supabase. Cosa si perde: il limite su chi prova tanti username diversi dallo stesso IP; resta il rallentamento di scrypt, e gli username sono pochi.

Spariscono anche `ioredis`, il servizio `redis` in `docker-compose.yml`, `REDIS_URL` e `REDIS_PREFIX`, il PING in `/health` e la pulizia delle chiavi nei test. Non servono nemmeno le tabelle di contatori previste nell'analisi.

### Render, immagine Docker e GHCR

L'API passa nella Edge Function: si tolgono `apps/api/Dockerfile`, `.dockerignore`, il profilo `api` di `docker-compose.yml`, il pacchetto su GHCR, il deploy hook di Render e la build dell'immagine dentro `/release`. Il workflow di deploy si riduce a: migrazioni, `supabase functions deploy`, smoke test su `/health`.

Sparisce anche la domanda aperta sul costo di `/health` (health check di Render che tiene sveglio Neon e consuma comandi Upstash).

### Neon

Il database passa su Supabase. Restano due connessioni, come oggi: quella del pooler per l'API e quella diretta per migrazioni, backup e CLI.

### Sviluppo locale

`docker-compose.yml` resta, solo con Postgres (e il database dei test). L'API in locale continua a girare in Node con `pnpm dev`: la Edge Function è solo un involucro sottile intorno all'app Express. Lo stack locale completo di Supabase (`supabase start`) serve solo per provare l'involucro, non tutti i giorni.

### Log (solo se serve)

Se pino o pino-http danno problemi su Deno, si passa a log JSON su `console`, che Supabase raccoglie già. Altrimenti restano.

## Da tenere, perché servono a una funzione

- **Backup notturno cifrato**: sul Free i backup di Supabase non si scaricano. Si cambia solo la connessione.
- **CORS**: web (Vercel) e API (supabase.co) restano su domini diversi. Il rewrite `/api` su Vercel era stato scartato anche per la cache delle risposte esterne, che resta un motivo valido.
- **Vercel per il web**: le Edge Functions servono HTML solo con un dominio custom.
- **helmet, versioni di sessione, rinnovo dei token, ruolo admin**: costano poco e sono funzioni o protezioni reali.
- Gli strumenti di sviluppo (turbo, husky, commitlint, lint-staged) non sono infrastruttura di produzione: fuori da questo studio.

## Risultato

Servizi in produzione da 5 (Vercel, Render, Neon, Upstash, GHCR) a 2 (Vercel, Supabase), più GitHub Actions per deploy e backup. Servizi locali da 2 (Postgres, Redis) a 1.

## Domande aperte

- Il limite dei login solo per utente, senza quello per IP, va bene all'utente?
- `supabase functions serve` richiede lo stack locale completo avviato? Da verificare nel prototipo.
