# Progetto

Come è costruito e gestito il progetto: repo, stack, ambienti, git-flow, wiki.

- [Architettura](./architettura.md): componenti, flussi, ruolo del monorepo.
- [Server come fonte di verità, con le fonti esterne dietro il back-end](./decisione-server-fonte-di-verita.md): niente sync, offline solo in lettura, provider solo dal back-end · presa
- [Cache offline in sola lettura](./decisione-cache-offline.md): cosa tenere in locale per l'uso offline e come · in analisi
- [Local-first, con le fonti esterne dietro il back-end](./decisione-local-first.md): store locale con sync, provider solo dal back-end · superata
- [Autenticazione multiutente](./decisione-autenticazione.md): login con username, JWT Bearer di una settimana con rinnovo scorrevole, diario per utente · presa
- [Gestione delle utenze in app](./decisione-gestione-utenze.md): admin da CLI che gestisce gli utenti dall'app, username, reset della password dall'admin, eliminazione · presa
- [Link pubblici al diario](./decisione-link-pubblici.md): pagina senza login su una copia fissa, durata scelta da chi condivide, fabbisogno opzionale, revoca · presa
- [Design](./design.md): design system su Claude Design, colori e loro significato, anello dei macro, tema chiaro/scuro.
- [Stack e strumenti](./stack.md): tecnologie, vincoli sulle versioni, server MCP.
- [Sviluppo, check e ambienti](./sviluppo-e-ambienti.md): Docker locale, check in locale, ambienti.
- [Flusso di una feature e del wiki](./flusso-feature.md): `/start`, `/close` con squash merge automatico, ingest in `feature/ingest-<nome>` dopo il merge.
- [Deploy](./deploy.md): mappa dei servizi, pipeline dell'API, configurazione, backup e restore, release, limiti dei piani gratuiti.
- [Scelte di deploy](./decisione-deploy.md): GHCR pubblico, domini gratuiti, backup cifrato, chiamate dirette all'API, niente staging, niente CI su GitHub, deploy solo da `main` · presa
- [Spostamento su Supabase](./decisione-supabase.md): API in una Edge Function con MikroORM e database su Supabase, solo Vercel e Supabase in produzione, via Redis e immagine Docker; prototipo fatto, passaggio da completare · presa
