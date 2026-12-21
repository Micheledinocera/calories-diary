---
tipo: decisione
stato: presa
aggiornato: 2026-12-20
fonti:
  - raw/compiled/legacy-hosting-shutdown/2026-12-20-obiettivo.md
  - raw/compiled/legacy-hosting-shutdown/2026-12-20-dismissione.md
  - raw/compiled/supabase-migration/2026-12-20-passaggio-e-chiusura.md
  - raw/compiled/deploy/2026-10-26-roadmap.md
  - raw/compiled/ui-tweaks/2026-10-27-decisioni.md
  - raw/compiled/ui-tweaks/2026-10-27-task.md
  - raw/compiled/workflows-main-only/2026-11-04-obiettivo.md
  - raw/compiled/workflows-main-only/2026-11-04-ci-solo-locale.md
---

# Scelte di deploy

Come è fatto il [deploy](./deploy.md). Confermate dall'utente il 2026-10-26. Dalla `v0.9.0` l'API e il database sono su Supabase ([Spostamento su Supabase](./decisione-supabase.md)): l'immagine Docker, GHCR, Render e Neon non ci sono più, e le scelte che li riguardavano sono state tolte.

## Decisione

- **Domini gratuiti** (`*.vercel.app`, `*.supabase.co`), niente dominio custom per la `v0.1.0`.
- **Backup**: dump notturno cifrato con age, artifact di GitHub Actions con retention di 90 giorni.
- **Chiamate dirette dal web all'API**, con CORS, invece di un rewrite `/api` su Vercel.
- **Niente staging**: non è nemmeno predisposto nei workflow.
- **Deploy solo da `main`**, cioè quando si chiude una release o un hotfix: niente build Vercel su `develop`, feature e PR. Tutto il resto si prova in locale. (Prima le PR avevano una preview Vercel che puntava all'API di produzione; cambiato su richiesta dell'utente nella feature `ui-tweaks`.)
- **Niente CI su GitHub**: i check girano solo in locale, con `/close` prima di ogni PR e con `/release` prima di pubblicare. `/release` fa anche il bundle della Edge Function. Su GitHub Actions restano solo il deploy dell'API dal push su `main` e il backup notturno. I tag `v<versione>` servono solo a leggere la storia: il deploy parte dal push su `main`, non dal tag.

## Perché

- Backup: sul piano Free di Supabase i backup non si scaricano (con Neon Free il restore copriva solo le ultime 6 ore). La cifratura è obbligatoria perché gli artifact di un repo pubblico sono scaricabili da qualunque account GitHub; la chiave privata resta solo al maintainer.
- Chiamate dirette: il CORS era già pronto (con wildcard per le preview). Il rewrite eviterebbe il CORS ma aggiunge un passaggio, Vercel non dichiara il timeout verso l'origine esterna (rischio con i cold start) e dai progetti creati da aprile 2026 mette in cache le risposte esterne con intestazioni di cache.
- Niente staging: per un'app personale non serve, e costerebbe un secondo progetto Supabase.
- Niente CI su GitHub: gli stessi check girano già in locale, e i run in più (sulle PR, su `develop`, sul merge del tag della release) restavano in coda o bloccati a ogni rallentamento di Actions, intasando le release. L'unico controllo in più della CI, la build dell'API per la produzione, è passato in `/release` (oggi il bundle della funzione). Limite accettato: niente installazione pulita su Linux a ogni PR; il workflow di deploy installa comunque su Linux con il lockfile bloccato.
- Solo `main`: le build degli altri branch mandavano mail di errore a ogni push e non servivano, visto che si prova tutto in locale.

## Alternative scartate

- Rewrite `/api` su Vercel verso l'API: vedi sopra.
- Affidarsi ai soli backup del provider: su Neon la finestra era di 6 ore, su Supabase Free non si scaricano.
