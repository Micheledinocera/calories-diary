# Come contribuire

Convenzioni del repo, valide per le persone e per gli agenti AI (anche per le skill `/start`, `/ingest`, `/close`, `/release`).

## Rami (git-flow)

- `main`: solo release, taggate `v<versione>` (es. `v1.0.0`). Procedura in [Release](#release).
- `develop`: integrazione, ramo di default su GitHub. Le PR puntano qui.
- `feature/<nome>`: un ramo per ogni task. Si apre da `develop` con `/start <nome>` (oppure `git flow feature start <nome>`).
- `bugfix/`, `release/`, `hotfix/`: come da git-flow (configurazione dopo il clone: `git flow init -d && git config gitflow.prefix.versiontag v`; non viene versionata).

`<nome>` è breve, in inglese, in kebab-case: `wishlist`, `llm-wiki`. Le feature di sola analisi hanno il prefisso `study-` (`study-payouts`): si chiudono anche con l'analisi parziale e si riprendono con una feature nuova. **Non toccano il codice**: solo `docs/`, `.claude/` e file `*.md`. Per implementare ciò che uno studio ha deciso si chiude lo studio e si apre una feature nuova.

Il prefisso `ingest-` è riservato: `feature/ingest-<nome>` contiene solo l'aggiornamento del wiki dopo il merge di `feature/<nome>`, e lo creano `/close` o `/ingest <nome>`. Come gli studi, non tocca il codice.

## Commit

Formato [Conventional Commits](https://www.conventionalcommits.org/): tipo e ambito come da standard, descrizione in **italiano**:

```
<tipo>(<ambito opzionale>): <cosa cambia, all'imperativo, max ~72 caratteri>

<corpo opzionale: perché, non come>
```

| Tipo           | Quando                                              |
| -------------- | --------------------------------------------------- |
| `feat`         | Nuova funzionalità                                  |
| `fix`          | Correzione di un bug                                |
| `docs`         | Solo documentazione (anche wiki: `docs(wiki): …`)   |
| `refactor`     | Modifica del codice senza cambiare il comportamento |
| `test`         | Test                                                |
| `build` / `ci` | Dipendenze, build, pipeline                         |
| `chore`        | Tutto il resto (configurazione, pulizia)            |

Ambiti: `api`, `web`, `shared`, più `wiki`, `raw`, `output`, `docs`, `ci`.

Esempi: `feat(api): aggiungi modulo alimenti`, `fix(web): gestisci kcal mancanti`, `docs(wiki): aggiorna da diary`.

**Commit atomici**: una modifica logica per commit, così la PR si rilegge passo per passo.

## Comandi di check

Da lanciare dalla root prima di ogni PR (`/close` li esegue in quest'ordine, prima del merge). Gli script nascono con lo scaffolding (feature `first-develop`); i test dell'API richiedono `docker compose up -d`.

```bash
bun run typecheck
bun run lint
bun run test
bun run build
```

## Pull request

1. Prima di aprirla, in locale, i [comandi di check](#comandi-di-check). Per le feature `study-` e `ingest-` non servono: `/close` verifica invece che non abbiano toccato codice.
2. Si apre verso `develop` con `/close`, che fa il push, crea la PR, la unisce subito con **squash** e cancella il ramo (locale e remoto). A mano: `gh pr create --base develop`, poi `gh pr merge --squash --delete-branch`.
3. Titolo nello stesso formato dei commit; descrizione dal template (`.github/pull_request_template.md`).
4. **Dopo il merge, il wiki**: `/close` apre `feature/ingest-<nome>` dal `develop` aggiornato, esegue `/ingest` (un solo commit `docs(wiki): aggiorna da <nome>`) e chiude anche questa con PR e squash. Se nella feature non c'è niente da documentare, non nasce nessuna PR di ingest.

**Merge**:

- feature e bugfix verso `develop`: **squash** (un commit per feature, con il titolo della PR), automatico con `/close`;
- release e hotfix verso `main`, e il loro ritorno su `develop`: **merge normale**, altrimenti `main` e `develop` divergono;
- dopo lo squash il ramo locale si cancella con `git branch -D feature/<nome>` (git non lo vede come unito); `/close` lo fa da sé.

## Release

Versioni [SemVer](https://semver.org/) (`MAJOR.MINOR.PATCH`). Il campo `version` dei pacchetti del workspace (`apps/api`, `apps/web`, `packages/shared`) è sempre quello dell'ultima release; la root non ha versione.

La skill `/release` esegue tutta la procedura, con i controlli prima (migrazioni, variabili d'ambiente, check) e l'attesa dei deploy dopo. A mano:

1. Da `develop` aggiornato: `git flow release start <versione>` (es. `0.1.0`, senza `v`).
2. Sul ramo `release/<versione>`, allinea le versioni e committa:
   ```bash
   npm pkg set version=<versione> --workspaces
   git commit -am "chore: versione <versione>"
   ```
3. `git flow release finish <versione>`: merge normale su `main`, tag `v<versione>`, ritorno su `develop`.
4. `git push origin main develop --tags`. Il push su `main` pubblica API e web (vedi `docs/wiki/progetto/deploy.md`).
5. Quando i deploy sono andati a buon fine: `gh release create v<versione> --verify-tag --title "v<versione>" --notes-file <note>`, con le novità in italiano.

**Hotfix**: per correggere la produzione senza portarsi dietro `develop`. `git flow hotfix start <versione>` parte da `main` (con `/release hotfix <versione>`); si committa la correzione, poi si continua dal punto 2 con `git flow hotfix finish <versione>` (con `/release` sul ramo `hotfix/<versione>`). La versione è quella dell'ultimo tag con PATCH + 1.

## Documentazione

- Regole per scrivere codice: `AGENTS.md` e i `CLAUDE.md` delle singole cartelle.
- Wiki di progetto, raw e ingest: [docs/CLAUDE.md](docs/CLAUDE.md).
