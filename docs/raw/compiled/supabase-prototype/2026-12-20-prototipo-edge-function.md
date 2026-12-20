# Prototipo della Edge Function su Supabase

Prova del 2026-12-20 sul progetto Supabase di prova "Calories Diary" (ref `jzmcbiikyqmwbzhdnrwr`, Francoforte `eu-central-1`, Postgres 17.12), con l'API attuale e **MikroORM**, come chiedeva il criterio dello studio.

## Come è fatta

- Una sola funzione `api` (`supabase/functions/api`), `verify_jwt: false` (creata con `supabase functions new api --auth none`): valgono i nostri token.
- Entry `apps/api/src/edge.ts`: la stessa app Express di `server.ts`, montata sotto `/api` (Supabase passa i percorsi con il nome della funzione davanti). URL: `https://<ref>.supabase.co/functions/v1/api/...`.
- `bun edge:bundle` (in `apps/api`) mette il nostro codice e `@calories-diary/shared` in un file solo, `dist/api.js` (87 KB, non committato), e scrive il `deno.json` della funzione con le dipendenze npm come `npm:<nome>@<versione esatta>`. Risponde alla domanda dello studio sull'import del workspace: niente import map a mano, niente `.ts` negli import.
- Supabase CLI 3.7 come dev dependency (`bunx supabase`). Con la v3 la config è `supabase/config.jsonc`, non più `config.toml`. Il CLI in modalità agente chiede conferma per ogni modifica al progetto (`--yes`).
- Secret della funzione da `supabase/functions/.env` (ignorato da git; modello in `.env.example`) con `supabase secrets set --env-file`.
- Migrazioni e creazione utenti dal PC con la CLI di sempre, sul **Session pooler** (stessa stringa del Transaction pooler, porta 5432): `DATABASE_URL_DIRECT='…' bun db:migrate`.

## Aggiustamenti che sono serviti

1. **Certificato**: il pooler di Supabase ha un certificato firmato dalla CA di Supabase, che Node non conosce (`SELF_SIGNED_CERT_IN_CHAIN`). Aggiunto `sslmode=no-verify`: TLS senza verifica del certificato, solo per Supabase; `require` resta con la verifica (Neon). Alternativa più sicura da valutare: passare a pg la CA di Supabase (scaricabile dal pannello).
2. **Variabili d'ambiente in sola lettura**: il runtime di Supabase rifiuta le scritture su `process.env` ("NotSupported") e MikroORM scrive `MIKRO_ORM_COLORS` in `init`. In `edge.ts` `process.env` diventa una copia scrivibile prima di `MikroORM.init`. È l'unico aggiustamento un po' fragile: dipende da un dettaglio interno di MikroORM.
3. **`Buffer` non è globale** nel runtime di Supabase (in Deno locale sì): `password.ts` lo importa da `node:buffer`. Correzione pulita, vale anche per Node.
4. **Log**: il runtime raccoglie solo l'output di `console`, non le scritture dirette su stdout di pino. Nella funzione pino scrive con `console.log` (parametro `destinazione` di `creaLogger`); così i log JSON compaiono in `supabase logs --service functions`.

In locale con Deno 2.9 (`deno run` del bundle) i problemi 2 e 3 non si vedono: vanno provati sul runtime vero.

## Risultati

- Tutto il giro funziona: `/health`, login (scrypt N=2^17), `/auth/io`, diario, alimenti, obiettivi, pasti preferiti, barcode da Open Food Facts poi salvato nel catalogo, creazione di un alimento, pasto con voce e totali giusti, cambio password (vecchio token rifiutato), limite dei login (429 al sesto tentativo).
- **Tempi**: boot del runtime ~230 ms + avvio dell'app ~70 ms. Prima chiamata dopo inattività ~1 s (dopo un deploy ~2 s); chiamate a caldo 100–180 ms; login ~450 ms; cambio password ~740 ms.
- **Memoria**: scrypt a 128 MiB su 256 MB del worker regge (login e cambio password ripetuti senza errori). Il CLI non mostra la memoria usata: eventualmente si guarda dal pannello.
- MikroORM sul **Transaction pooler** (porta 6543) funziona senza modifiche: nessun problema di prepared statement.
- Il worker si spegne dopo circa un minuto senza richieste.

## Conclusione proposta

Il criterio dello studio era: si tiene MikroORM se gira senza aggiustamenti fragili e il cold start è accettabile. Il cold start (~1 s) è accettabile per un'app personale; degli aggiustamenti, solo la copia di `process.env` è fragile, ed è una riga isolata in `edge.ts`. Proposta: **tenere MikroORM**, niente riscrittura con Drizzle. Da confermare con l'utente.

## Altro emerso

- `bun --filter` non passa lo stdin agli script: `echo pw | bun utente:crea …` riceveva la password vuota (anche il prompt interattivo ne risentiva). Gli script della root che girano solo nell'API ora usano `bun run --cwd apps/api …`.
- Supabase ha **Postgres 17**, mentre backup e Docker locale usano il 18: da considerare per il dump/restore dei dati da Neon (un `pg_dump` 18 potrebbe non ripristinarsi su 17).
- Utente di prova `prova` creato sul progetto Supabase (password solo locale, non nel repo).
