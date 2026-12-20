---
tipo: info
aggiornato: 2026-12-20
fonti:
  - raw/compiled/vercel-preview-env/2026-12-20-obiettivo.md
  - raw/compiled/legacy-hosting-shutdown/2026-12-20-obiettivo.md
  - raw/compiled/legacy-hosting-shutdown/2026-12-20-dismissione.md
  - raw/compiled/supabase-migration/2026-12-20-obiettivo.md
  - raw/compiled/supabase-migration/2026-12-20-preview-vercel.md
  - raw/compiled/supabase-migration/2026-12-20-passaggio-e-chiusura.md
  - raw/compiled/supabase-prototype/2026-12-20-via-redis.md
  - raw/compiled/supabase-prototype/2026-12-20-passaggio-a-bun.md
  - raw/compiled/deploy/2026-10-26-obiettivo.md
  - raw/compiled/deploy/2026-10-26-roadmap.md
  - raw/compiled/deploy/2026-10-26-checklist-manuale.md
  - raw/compiled/ui-tweaks/2026-10-27-decisioni.md
  - raw/compiled/ui-tweaks/2026-10-27-task.md
  - raw/compiled/user-login/2026-10-27-implementazione.md
  - raw/compiled/skill-release/2026-10-30-obiettivo.md
  - raw/compiled/skill-release/2026-10-30-decisioni.md
  - raw/compiled/workflows-main-only/2026-11-04-implementazione.md
---

# Deploy

Dove gira l'app in produzione, come ci arriva il codice e come si protegge il database. Il perché delle scelte è in [Scelte di deploy](./decisione-deploy.md); gli ambienti in [Sviluppo, check e ambienti](./sviluppo-e-ambienti.md). Con lo [spostamento su Supabase](./decisione-supabase.md) il codice pubblica l'API su una Edge Function di Supabase. In produzione dalla `v0.9.0` (2026-12-20).

## Mappa

Tutto su piani gratuiti, in Europa e nella stessa zona (Francoforte), così l'API non attraversa l'oceano a ogni query.

| Pezzo | Dove | Come arriva lì |
|---|---|---|
| Web (PWA statica, `nuxt generate`) | Vercel Hobby, root `apps/web`, dominio `*.vercel.app` | Integrazione git di Vercel, **solo da `main`** (`apps/web/vercel.json`) |
| API | Supabase Free, Edge Function `api`, progetto "Calories Diary" (`eu-central-1`) | Workflow `deploy-api.yml` |
| PostgreSQL 17 | Lo stesso progetto Supabase | **Transaction pooler** (porta 6543) per la funzione, **Session pooler** (porta 5432) per migrazioni e backup. La connessione diretta è solo IPv6, e i runner di GitHub non la raggiungono |

Il web chiama l'API direttamente: dominio diverso, CORS con `CORS_ORIGINS`, che accetta anche una wildcard per le preview di Vercel (`https://calories-diary-*-mdinocera.vercel.app`). L'indirizzo dell'API entra nel bundle alla build (`NUXT_PUBLIC_API_BASE`): se cambia, va rifatta la build su Vercel.

Render, Neon, Upstash e GHCR, usati fino alla `v0.8.0`, sono dismessi.

## Pipeline dell'API

`.github/workflows/deploy-api.yml`, su push a `main` (environment GitHub `production`):

1. Node (da `.nvmrc`), bun (da `packageManager`) e `bun install --frozen-lockfile`;
2. migrazioni sul database di Supabase via Session pooler (`bun run --cwd apps/api migration:up`), prima della nuova funzione. La CLI valida tutto l'env: le variabili che le migrazioni non usano ricevono segnaposto;
3. `bun edge:bundle`, poi `APP_VERSION` = sha del commit come secret della funzione, e `supabase functions deploy api --use-api`. Con `SUPABASE_ACCESS_TOKEN` e `--yes`, perché la CLI di Supabase chiede conferma prima di cambiare un progetto remoto;
4. smoke test: chiama `/health` per circa 4 minuti, finché risponde `ok` con la versione del commit.

`SUPABASE_ACCESS_TOKEN` è un token personale di Supabase limitato al progetto, con scadenza: va rinnovato su GitHub prima che scada. Serve almeno la scrittura sulle Edge Functions e sui loro secret (`edge_functions_secrets_write`): senza il secondo, `supabase secrets set` fallisce e il deploy si ferma.

Non c'è staging, e su `develop` il workflow non parte. Anche l'avvio manuale (`workflow_dispatch`) pubblica solo se lanciato su `main`.

## Configurazione

Nomi delle variabili; i valori stanno solo nei pannelli dei servizi e nei secret di GitHub.

- **GitHub**, environment `production` (branch ammessi `main` e `develop`: il backup schedulato gira sul branch di default): secret `DATABASE_URL_DIRECT` (Session pooler, `sslmode=verify-full`), `SUPABASE_ACCESS_TOKEN`; variabili `API_URL` (URL della funzione), `SUPABASE_PROJECT_REF`, `BACKUP_AGE_RECIPIENT`.
- **Secret della funzione** (Supabase, da `supabase/functions/.env` con `bunx supabase secrets set --env-file`): `NODE_ENV`, `DATABASE_URL` (Transaction pooler, `sslmode=verify-full`), `CORS_ORIGINS`, `JWT_SECRET`, `LOG_LEVEL`, `OFF_CONTATTO`. `APP_VERSION` la imposta il workflow. Significato in [Struttura dell'API](../tecnico/api/struttura.md).
- **Vercel**: `NUXT_PUBLIC_API_BASE`, la funzione di Supabase sia in Production sia in Preview. Una preview a mano usa quindi l'API di produzione senza `--build-env`. Vercel sceglie bun dal `bun.lock` e ha già bun 1.4. In `apps/web/vercel.json`, `installCommand` è `bun install --frozen-lockfile` e `buildCommand` è `bun run build`: valgono più delle impostazioni del pannello. Con `bunx bun@<versione> install` la build falliva: `bunx` usciva con 1 senza messaggi. `ENABLE_EXPERIMENTAL_COREPACK`, che serviva a pnpm, va tolta dal pannello con la release che porta bun su `main`: Corepack non gestisce bun. Branch di produzione `main` (di default Vercel prende `develop`, il branch di default del repo). In `apps/web/vercel.json`, `git.deploymentEnabled` spegne il deploy automatico su ogni branch (`"**": false`) tranne `main` (`"main": true`; se un branch combacia con più regole basta un `true`): niente build e niente mail di errore da `develop`, feature o PR, che si provano in locale. Vale per i commit che contengono il file.

Per provare il web prima di una release si può fare una preview a mano con la CLI di Vercel (`vercel link`, poi `vercel deploy`; con `--build-env NUXT_PUBLIC_API_BASE=<api>` si punta a un'altra API). Senza `--prod` la produzione non cambia. Due attenzioni:

- la CLI carica tutti i file della cartella e **non segue il `.gitignore`**, quindi dalla root del repo caricherebbe anche `supabase/functions/.env`. Si lancia da una copia con i soli file versionati (`git archive HEAD`, più `.vercel/project.json`);
- `vercel build` in locale (`--prebuilt`) non funziona su Windows senza modalità sviluppatore, perché crea symlink.

Le preview sono protette dal login di Vercel.

## Primo utente

I comandi utente si lanciano dal PC verso il database con la connessione delle migrazioni (Session pooler di Supabase): `DATABASE_URL='<session pooler>' bun utente:crea <username> --admin` (o `utente:admin <username>`). Le altre variabili arrivano dal `apps/api/.env` locale. Gli utenti normali li crea l'admin dall'app.

## Backup del database

`.github/workflows/backup-db.yml`, ogni notte alle 02:30 UTC e a mano: `pg_dump --format=custom` sulla connessione di `DATABASE_URL_DIRECT`, cifrato con [age](https://github.com/FiloSottile/age) verso `BACKUP_AGE_RECIPIENT`, salvato come artifact per 90 giorni. Il dump non lascia mai il runner in chiaro: gli artifact di un repo pubblico sono scaricabili da chiunque abbia un account GitHub.

- La chiave privata age sta solo nel password manager del maintainer: senza, i backup non si aprono.
- `pg_dump` viene da `postgres:18-alpine`: la sua versione deve essere maggiore o uguale a quella del server (Supabase ha il 17). Un dump del client 18 si ripristina su Postgres 17: provato in locale con `pg_restore` 17 e 18.
- Se `DATABASE_URL_DIRECT` è di Supabase, libpq verifica il certificato con la CA di Supabase (`PGSSLROOTCERT`, estratta da `apps/api/src/db/ca-supabase.ts`); con altri host usa le CA di sistema.
- Il dump contiene anche gli schemi di Supabase (`auth`, `storage`…): per ripristinare i dati dell'app si prende solo `public` (`pg_restore -n public`).

**Restore**, da Git Bash con Docker:

```bash
age -d -i calories-diary-backup.key -o backup.dump backup.dump.age
MSYS_NO_PATHCONV=1 docker run --rm -v "$(pwd -W):/b" postgres:18-alpine pg_restore --list /b/backup.dump
```

Il primo comando decifra l'artifact scaricato, il secondo ne elenca il contenuto. Per ripristinare si usa `pg_restore --no-owner --no-privileges -d '<connessione>'` sullo stesso file. Alla fine si cancellano dalla cartella il dump e la chiave.

## Release

Flusso git-flow ([CONTRIBUTING.md](../../../CONTRIBUTING.md)): la release porta `develop` su `main` con il tag `v<versione>`; il push su `main` pubblica l'API (workflow) e il web (Vercel). La prima è `v0.1.0`.

La skill `/release` esegue la procedura e la avvia solo l'utente, con una conferma esplicita prima del merge su `main`: prima controlla le migrazioni nuove (girano sul database prima che parta la nuova API, senza rollback automatico), le variabili d'ambiente nuove da impostare nei secret della funzione o su Vercel, e le modifiche a pipeline e hosting; prima del push fa `bun edge:bundle`; dopo il push aspetta il workflow `Deploy API` e lo stato `Vercel` del commit. Se un deploy fallisce si ferma, senza retry o revert. Gli hotfix seguono lo stesso percorso partendo da `main`.

Ogni versione ha una GitHub Release con le novità in italiano, creata a deploy riusciti: è l'unico changelog del progetto, non c'è un file `CHANGELOG.md`.

## Limiti dei piani gratuiti

Verificati sulla documentazione dei provider il 2026-10-26.

- **Supabase Free**: limiti della funzione e pausa del progetto dopo 7 giorni di poca attività in [Spostamento su Supabase](./decisione-supabase.md#portabilità-del-back-end). I backup di Supabase non si scaricano sul Free: per questo serve il nostro.
- **GitHub Actions**: in un repo pubblico i cron si disattivano dopo 60 giorni senza attività, backup compreso (arriva un'email; si riattiva da Actions).
- **Vercel Hobby**: solo uso personale e non commerciale.

## Domande aperte

- La skill `/release` è stata provata in locale per i comandi git-flow e l'allineamento delle versioni, non ancora su una release vera (push, attesa dei deploy, GitHub Release).
- Il ripristino di un backup reale (decifrare l'artifact con la chiave age e leggerlo con `pg_restore`) non è ancora stato provato; il resto della pipeline ha funzionato al deploy della `v0.1.1`. L'utente lo considera non prioritario.
- MCP ufficiali dei provider (Supabase, Vercel): utili per log e stato, non aggiunti a `.mcp.json`. Da decidere.
