# Calories Diary

PWA personale per il tracciamento giornaliero di calorie e macronutrienti: diario per pasti, alimenti locali consolidati nel tempo, lookup dei prodotti per codice a barre (tramite il back-end, con Open Food Facts come primo provider). Il server è l'unica fonte di verità: offline l'app mostra i dati già scaricati, in sola lettura.

## Stack

| Livello   | Tecnologia                                      |
| --------- | ----------------------------------------------- |
| Front-end | Nuxt 4 (SPA) + Nuxt UI + Vite PWA, TypeScript   |
| Back-end  | Node.js 24 LTS + Express 5, TypeScript          |
| ORM e DB  | MikroORM 7 + PostgreSQL 18                      |
| Cache     | Redis 8 (`ioredis`)                             |
| Condiviso | `packages/shared`: tipi e schemi zod            |
| Qualità   | ESLint, Prettier, Vitest, Supertest, commitlint |
| Monorepo  | bun workspaces                                  |

## Requisiti

- Node.js 24 (`.nvmrc`) e bun 1.4 (`packageManager` in `package.json`)
- Docker (per Postgres e Redis)

## Avvio locale

```bash
bun install
docker compose up -d
cp apps/api/.env.example apps/api/.env && cp apps/web/.env.example apps/web/.env
bun db:migrate && bun db:seed
bun dev
```

- Web: http://localhost:3000
- API: http://localhost:3001 (stato: `/health`); dal web in sviluppo si chiama `/api`, che Nuxt inoltra all'API.

`bun dev` usa Turborepo: una schermata con un pannello di log per processo (frecce per cambiare processo, `i` per scrivere nel processo selezionato, Ctrl+C per fermare tutto). Prima di partire chiude i processi di sviluppo rimasti appesi da un terminale chiuso male; `bun dev:stop` fa solo quello.

Da telefono (stessa rete Wi-Fi): il web è esposto anche sulla rete locale, all'URL `http://<ip-del-pc>:3000` stampato da Nuxt. La fotocamera (scansione del barcode) richiede HTTPS: per provarla usa `bun dev:https`, con certificato autofirmato da accettare sul telefono.

Per provare l'API dalla stessa immagine Docker della produzione: `docker compose --profile api up -d --build` (prima ferma `bun dev`, usa la porta 3001).

## Script principali (dalla root)

| Script                                                     | Cosa fa                                                               |
| ---------------------------------------------------------- | --------------------------------------------------------------------- |
| `bun dev`                                                  | API (tsx watch), web (Nuxt) e `shared` in watch, con Turborepo        |
| `bun dev:https`                                            | Come `bun dev`, con il web in HTTPS (serve per la fotocamera)         |
| `bun dev:stop`                                             | Chiude i processi di sviluppo rimasti appesi                          |
| `bun run build`                                            | Build di tutti i pacchetti (web: sito statico in `.output/public`)    |
| `bun typecheck` · `bun lint` · `bun run test`              | Controlli; i test dell'API richiedono `docker compose up -d`          |
| `bun format`                                               | Prettier su tutto il repo                                             |
| `bun db:migrate` · `bun db:seed`                           | Migrazioni e dati iniziali (oggi nessuno: i tipi di pasto sono fissi) |
| `bun --filter @calories-diary/api migration:create <nome>` | Nuova migrazione dalle differenze tra entità e schema                 |
| `bun --filter @calories-diary/api migration:down`          | Annulla l'ultima migrazione                                           |

## Struttura

```
apps/api         Express + MikroORM: src/modules/<dominio>/ (entity, service, routes), migrations/
apps/web         Nuxt SPA + PWA: app/pages, app/composables/useApi.ts
packages/shared  schemi zod e tipi condivisi
docker/          script di init di Postgres (database di test)
docs/            wiki di progetto e note (regole in docs/CLAUDE.md)
```

## Documentazione

- [AGENTS.md](AGENTS.md): principi del progetto e istruzioni per gli agenti AI.
- [CONTRIBUTING.md](CONTRIBUTING.md): rami (git-flow), commit, check, PR.
- [docs/wiki/index.md](docs/wiki/index.md): wiki di progetto.

## Dati

Parte dei dati sugli alimenti proviene da [Open Food Facts](https://world.openfoodfacts.org), disponibile con licenza [ODbL](https://opendatacommons.org/licenses/odbl/1-0/).
