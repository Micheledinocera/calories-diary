# Passaggio da pnpm a bun

Fatto il 2026-12-20 con bun 1.4.5 (Node resta il runtime di API, web e test).

## Cosa cambia

- `bun install` ha convertito `pnpm-lock.yaml` in `bun.lock` e spostato la lista dei workspace in `package.json` (`workspaces`). Tolti `pnpm-lock.yaml`, `pnpm-workspace.yaml` e `scripts/solo-pnpm.mjs` (il controllo "solo pnpm" di `bun dev`: vedi la nota sulla prova di Ctrl+C).
- Migrando da pnpm bun usa il **linker isolato** (`configVersion: 1` nel lockfile): `node_modules` ha la stessa forma di pnpm, quindi restano valide le dipendenze dirette messe per pnpm (`zxing-wasm`, `vite-plugin-pwa`). Verificato: la build del web include il `.wasm`.
- `allowBuilds` di pnpm diventa `trustedDependencies` in `package.json` (esbuild, unrs-resolver, vue-demi: bun bloccava il postinstall di unrs-resolver).
- `savePrefix: ""` diventa `install.exact = true` in `bunfig.toml`: versioni esatte anche con `bun add`.
- Script della root: `pnpm -r <script>` diventa `bun --filter "@calories-diary/*" <script>` (rispetta l'ordine delle dipendenze, come `pnpm -r`; il filtro per nome esclude la root, che ha script con lo stesso nome). `pnpm --filter` diventa `bun --filter`.
- **Attenzione**: `bun build` e `bun test` sono comandi di bun (bundler e test runner), non i nostri script: si lanciano con `bun run build` e `bun run test`. Gli altri script vanno anche senza `run` (`bun dev`, `bun lint`, `bun db:migrate`…).
- Husky: `bunx commitlint` e `bunx lint-staged`.
- Versione dei pacchetti in `/release`: `npm pkg set version=<v> --workspaces` (npm legge `workspaces` di `package.json`, senza installare niente).

## Docker dell'API

- Niente equivalente di `pnpm deploy`. L'immagine installa con `oven/bun` (`bun install --frozen-lockfile --filter "@calories-diary/api"`, poi un secondo stadio con `--production`) e copia nel runtime Node la stessa struttura del repo, perché i `node_modules` isolati puntano ai pacchetti con percorsi relativi. La cartella di lavoro diventa `/app/apps/api`: `node dist/src/db/cli.js …` del workflow di deploy continua a funzionare.
- bun vuole i `package.json` di tutti i workspace del lockfile: `.dockerignore` lascia passare `apps/web/package.json`.
- Provato in locale con il profilo `api`: `/health` ok (db e redis), migrazioni ok.

## Vercel

- Vercel sceglie bun dal `bun.lock`. In `apps/web/vercel.json`: `installCommand` fissa bun 1.4.5 (`bunx bun@1.4.5 install --frozen-lockfile`, la versione di bun di Vercel può essere più vecchia) e `buildCommand` è `bun run build`.
- Da fare a mano sul pannello di Vercel: togliere `ENABLE_EXPERIMENTAL_COREPACK` e il build command `pnpm build` se impostato lì. Non provato: si vede al primo deploy su `main`.
