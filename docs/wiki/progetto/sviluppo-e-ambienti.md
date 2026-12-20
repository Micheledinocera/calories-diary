---
tipo: info
aggiornato: 2026-12-20
fonti:
  - raw/compiled/legacy-hosting-shutdown/2026-12-20-obiettivo.md
  - raw/compiled/legacy-hosting-shutdown/2026-12-20-dismissione.md
  - raw/compiled/supabase-migration/2026-12-20-passaggio-e-chiusura.md
  - raw/compiled/supabase-migration/2026-12-20-preview-vercel.md
  - raw/compiled/supabase-prototype/2026-12-20-prototipo-edge-function.md
  - raw/compiled/supabase-prototype/2026-12-20-via-redis.md
  - raw/compiled/supabase-prototype/2026-12-20-passaggio-a-bun.md
  - raw/compiled/supabase-prototype/2026-12-20-bun-ctrlc.md
  - raw/compiled/first-develop/setup-progetto.md
  - raw/compiled/first-develop/2026-10-25-decisioni-e-piano.md
  - raw/compiled/first-develop/2026-10-25-scaffolding.md
  - raw/compiled/auth/2026-10-25-bun-dev-ctrlc.md
  - raw/compiled/barcode-scan/2026-10-25-sviluppo-da-telefono.md
  - raw/compiled/deploy/2026-10-26-roadmap.md
  - raw/compiled/ui-tweaks/2026-10-27-decisioni.md
  - raw/compiled/user-login/2026-10-27-implementazione.md
  - raw/compiled/workflows-main-only/2026-11-04-obiettivo.md
  - raw/compiled/workflows-main-only/2026-11-04-implementazione.md
  - raw/compiled/workflows-main-only/2026-11-04-ci-solo-locale.md
---

# Sviluppo, check e ambienti

## Priorità: prima lo sviluppo locale

Ogni funzionalità si realizza e si verifica prima in locale con Docker. Il deploy è descritto in [Deploy](./deploy.md). Comandi di avvio nel `README.md` della root.

## Sviluppo locale

- `docker-compose.yml`: solo PostgreSQL. L'API non ha più un'immagine Docker: in produzione gira nella Edge Function di Supabase.
- Lo script di init di Postgres crea anche il database dei test (`calories_diary_test`).
- `bun dev` avvia API, web e `packages/shared` in watch con Turborepo (`turbo.json`, `ui: "tui"`): un pannello di log per processo, Ctrl+C chiude tutto, anche da Git Bash. Turborepo serve solo per `dev`; gli altri script usano `bun --filter` (vedi [Stack](./stack.md#scelte-e-vincoli)).
- `scripts/dev.mjs` lancia turbo con Node, non con `turbo` nello script: su Windows pnpm eseguiva gli script con `cmd /c`, `turbo` diventerebbe `node_modules/.bin/turbo.cmd` e a Ctrl+C cmd chiederebbe "Terminare il processo batch (S/N)?", lasciando il terminale appeso.
- Prima di partire chiude i processi di sviluppo del repo rimasti vivi (`scripts/ferma-dev.mjs`, anche da solo con `bun dev:stop`): un terminale chiuso senza Ctrl+C lascia vivi turbo, nuxt, tsx e tsc, che tengono occupate le porte.
- **Da telefono** (stessa rete): il web ascolta su `0.0.0.0`, quindi si apre `http://<ip-del-pc>:3000`; l'API passa dal proxy di Nuxt (vedi [App web](../tecnico/web/app.md)). La fotocamera richiede HTTPS: `bun dev:https` (task turbo `@calories-diary/web#dev:https`, con API e shared via `with`) usa un certificato autofirmato da accettare sul telefono. Il dev server è raggiungibile da chiunque sia sulla stessa rete: va bene a casa, non su reti pubbliche.
- Gli utenti si creano con `bun utente:crea <username> [--admin]` (o dall'app, da un admin); l'API richiede `JWT_SECRET` nel `.env` (vedi `apps/api/.env.example`).

## Test e check

- I test dell'API girano su un PostgreSQL reale (quello di `docker compose`), sul database di test ricreato dalle migrazioni a ogni esecuzione.
- Niente CI su GitHub (vedi [Scelte di deploy](./decisione-deploy.md)): i check (sezione *Comandi di check* di `CONTRIBUTING.md`) girano in locale, con `/close` prima di ogni PR e con `/release` prima di pubblicare. `/release` costruisce anche l'immagine Docker dell'API.
- Su GitHub Actions girano solo il deploy dell'API (push su `main`) e il backup notturno. Il backup parte da `develop` perché GitHub fa girare i workflow `schedule` sul branch di default (vedi [Deploy](./deploy.md#backup-del-database)).

## Ambienti

Hosting interamente gratuito (senza carta di credito né crediti a scadenza); cold start e sospensione per inattività sono accettati. L'API è un'app Express che gira sia in Node sia nella Edge Function: per spostarla basta cambiare l'entrypoint e il deploy.

| Ambiente | Branch | Web | API | DB |
|---|---|---|---|---|
| Locale | — | localhost:3000 (anche dalla rete locale) | localhost:3001 (dal web: `/api`) | Docker |
| Production | `main` | Vercel | Edge Function `api` di Supabase | Supabase |

- Niente staging: su `develop` non è collegato nessun ambiente.
- Il progetto Supabase di prova è diventato quello di produzione (vedi [Spostamento su Supabase](./decisione-supabase.md#passaggio)).
- Niente preview automatiche: Vercel fa il deploy solo da `main`, e feature e PR si provano in locale. Una preview a mano con la CLI di Vercel resta possibile (vedi [Deploy](./deploy.md#configurazione)).
- In locale il web può chiamare la funzione deployata invece dell'API locale: `NUXT_PUBLIC_API_BASE=https://<ref>.supabase.co/functions/v1/api` in `apps/web/.env`, che vale anche in sviluppo. La funzione accetta solo l'origine `http://localhost:3000`.
- Pipeline di deploy dell'API, configurazione e backup: [Deploy](./deploy.md).
- Le migrazioni non girano mai all'avvio dell'API: le lancia la pipeline di deploy.

## Identità git

I commit di questo repo usano l'email noreply dell'account GitHub `Micheledinocera` (`user.email` locale al repo).

