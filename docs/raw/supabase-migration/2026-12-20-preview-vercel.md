# Preview del web su Vercel verso la Edge Function — 2026-12-20

Obiettivo: provare il web contro la funzione `api` di Supabase senza toccare la produzione (`main`) e senza riaccendere i deploy da git (`git.deploymentEnabled` in `apps/web/vercel.json` resta com'è).

## Come si fa la preview

- `vercel link --yes --project calories-diary` dalla root del repo: crea `.vercel/` (ora in `.gitignore`). `vercel link` aggiunge da solo `.vercel` e `.env*` al `.gitignore`: la seconda riga, messa dopo `!.env.example`, ignorerebbe anche gli `.env.example`, quindi va tolta.
- La CLI di Vercel carica tutti i file della cartella tranne una lista fissa: **non segue il `.gitignore`** (https://vercel.com/docs/deployments/vercel-ignore). Dalla root del repo caricherebbe anche `supabase/functions/.env`. Per questo la preview parte da una copia pulita fatta con `git archive HEAD`, con dentro `.vercel/project.json`:
  `vercel deploy --yes --build-env NUXT_PUBLIC_API_BASE=https://<ref>.supabase.co/functions/v1/api`
  Senza `--prod` il deploy è una preview, e la produzione non cambia.
- `vercel build` in locale (per `--prebuilt`) non funziona su Windows: crea symlink e fallisce con `EPERM` senza la modalità sviluppatore.
- Le preview sono protette da Vercel Authentication: senza login rispondono 302, e si aprono nel browser loggato su Vercel.
- Nella copia pulita manca `.git`, e Vercel non passa `VERCEL_GIT_COMMIT_SHA`: il footer mostra solo la versione, senza il commit.

## Build con bun su Vercel: problema trovato

La prima build di Vercel con bun (domanda aperta di [Deploy](../../wiki/progetto/deploy.md)) falliva: Vercel ha già **bun 1.4.4**, e `bunx bun@1.4.5 install --frozen-lockfile` esce con 1 senza messaggi, senza installare niente. Con `bun install --frozen-lockfile` (il bun di Vercel) la build riesce: 1268 pacchetti in ~7 s, `nuxt generate` e service worker generati, stato Ready. Corretto in `apps/web/vercel.json`. Senza questa correzione la prossima release del web su `main` sarebbe fallita.

## CORS

Gli URL delle preview hanno la forma `calories-diary-<hash>-mdinocera.vercel.app`. Nella funzione `CORS_ORIGINS` serve `https://calories-diary-*-mdinocera.vercel.app`. In produzione si aggiungerà `https://calories-diary.vercel.app`.
