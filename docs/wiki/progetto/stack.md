---
tipo: info
aggiornato: 2026-12-20
fonti:
  - raw/compiled/supabase-migration/2026-12-20-passaggio-e-chiusura.md
  - raw/compiled/supabase-prototype/2026-12-20-prototipo-edge-function.md
  - raw/compiled/supabase-prototype/2026-12-20-passaggio-a-bun.md
  - raw/compiled/supabase-prototype/2026-12-20-bun-ctrlc.md
  - raw/compiled/first-develop/setup-progetto.md
  - raw/compiled/first-develop/2026-10-25-scaffolding.md
  - raw/compiled/remove-dependabot/2026-10-25-versioni-fissate.md
  - raw/compiled/barcode-scan/2026-10-25-libreria-scansione.md
  - raw/compiled/barcode-scan/2026-10-25-sviluppo-da-telefono.md
  - raw/compiled/deploy/2026-10-26-roadmap.md
---

# Stack e strumenti

Regola: si usano le **ultime versioni stabili compatibili tra loro**, verificate sulla documentazione ufficiale e fissate in modo esatto in `package.json` e `bun.lock`.

| Livello | Tecnologia |
|---|---|
| Front-end | Nuxt 4 (SPA, `ssr: false`), Nuxt UI 4, Tailwind 4, @vite-pwa/nuxt |
| Lettura barcode | `barcode-detector` (ponyfill di `BarcodeDetector`) su `zxing-wasm` (ZXing-C++ in WebAssembly) |
| Back-end | Node.js 24 LTS, Express 5, TypeScript |
| ORM e DB | MikroORM 7 (driver PostgreSQL), PostgreSQL 18 |
| Validazione | zod 4, schemi condivisi in `packages/shared` |
| Log | pino, pino-http |
| Test | Vitest, Supertest |
| Qualità | ESLint (flat config; `@nuxt/eslint` per il web), Prettier, `tsc --noEmit` / `nuxt typecheck` |
| Commit | Conventional Commits con commitlint, husky, lint-staged |
| Monorepo | bun 1.4 workspaces (solo gestore dei pacchetti e degli script: API, web e test girano su Node), Node fissato in `.nvmrc` ed `engines`; Turborepo solo per `bun dev` |
| Edge Function (prototipo) | Supabase CLI 3 (dev dependency, `bunx supabase`), runtime Deno di Supabase |
| Dipendenze | Versioni esatte, aggiornate a mano con check periodici (niente Dependabot) |

## Scelte e vincoli

- **Versioni fissate, niente Dependabot**: le dipendenze sono molto interconnesse (Nuxt e moduli PWA, TypeScript con typescript-eslint e vue-tsc, MikroORM) e gli aggiornamenti automatici uno alla volta rompevano gli allineamenti. Tutti i `package.json` usano versioni esatte, senza `^` né `~`, e `install.exact = true` in `bunfig.toml` fa salvare versioni esatte anche a `bun add`. Ogni tanto si controllano le versioni nuove (`bun outdated -r`) e si decide cosa portare dentro, a gruppi coerenti, in una feature dedicata con i check verdi.
- **TypeScript 6.0, non 7**: TypeScript 7 (port nativo) non espone ancora l'API JS usata da typescript-eslint e vue-tsc.
- **`@types/node` sulla 24.x**: segue il runtime (Node 24 in `.nvmrc` ed `engines`), non l'ultima versione dei tipi.
- **`vite-plugin-pwa` 1.x e `@vite-pwa/assets-generator` 1.x**: `@vite-pwa/nuxt` 1.1.1 dipende da `vite-plugin-pwa ^1.2.0` e ha come peer `assets-generator ^1.0.0`. Le 2.x si portano dentro solo quando `@vite-pwa/nuxt` le supporta, altrimenti si installano due copie del plugin.
- **Lettore di barcode**: `barcode-detector` perché mantenuto (rilasci regolari, MIT) e basato su ZXing-C++, più veloce del porting JS. Scartate `html5-qrcode` e `qr-scanner` (ferme dal 2023 e dal 2022) e `@zxing/library` / `@zxing/browser` (in manutenzione). `zxing-wasm` è dipendenza diretta del web solo per importare il `.wasm` con `?url` (con i `node_modules` isolati la dipendenza transitiva non si risolve): va tenuto alla stessa versione richiesta da `barcode-detector`.
- **MikroORM 7** con `defineEntity` (niente decorator né reflect-metadata).
- **bun al posto di pnpm**: il motivo per restare su pnpm era che, da Git Bash, a Ctrl+C `bun dev` restava appeso; con bun 1.4.5 si chiude correttamente (provato il 2026-12-20). Migrando da pnpm bun usa il linker **isolato** (`configVersion: 1` nel lockfile), con lo stesso schema di `node_modules` di pnpm.
- **bun blocca gli script di install** delle dipendenze: quelli ammessi sono in `trustedDependencies` di `package.json` (esbuild, unrs-resolver, vue-demi).
- **`bun run build` e `bun run test`**, non `bun build` e `bun test`: questi due sono comandi di bun (bundler e test runner). Gli altri script vanno anche senza `run`.
- Gli script della root che girano su tutti i pacchetti usano `bun --filter "@calories-diary/*"` (ordine delle dipendenze, come `pnpm -r`; il filtro per nome esclude la root). Quelli solo dell'API usano `bun run --cwd apps/api`, perché `bun --filter` non passa lo stdin.
- **Prettier** non formatta `.claude/` e `docs/`.

## Server MCP

| MCP | Dove | Uso |
|---|---|---|
| `Nuxt` | Livello utente | Documentazione e moduli Nuxt |
| `nuxt-ui` | `.mcp.json` | Componenti Nuxt UI |
| `context7` | `.mcp.json` | Documentazione aggiornata delle librerie (MikroORM, Express, zod, Dexie, Vitest…) |
| `playwright` | `.mcp.json` | Provare la PWA nel browser |

Non configurati: gli MCP ufficiali di Supabase e Vercel. Vedi le domande aperte di [Deploy](./deploy.md).
