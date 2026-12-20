# Decisioni sulle domande aperte — 2026-12-20

Confermate dall'utente dopo le verifiche in [domande aperte](./2026-12-20-domande-aperte.md).

- **Progetto di produzione**: si riusa il progetto Supabase di prova (Francoforte, Postgres 17). Prima di importare i dati da Neon si tolgono i dati di prova e si cambia `JWT_SECRET`.
- **Certificato del pooler**: si passa a `sslmode=verify-full`, con la CA pubblica di Supabase nel codice (`apps/api/src/db/ca-supabase.ts`). Per gli host `*.supabase.com` e `*.supabase.co` il certificato si verifica con questa CA, per gli altri (Neon) con le CA di sistema. `no-verify` non è più accettato: un `sslmode` sconosciuto blocca l'avvio, così un valore rimasto non diventa una connessione senza TLS. Provato: bundle in Deno contro il progetto di prova, `/api/health` risponde `db: ok`.
- **Produzione attuale intatta**: Render, Neon, Upstash e GHCR non si toccano finché il nuovo deploy su Supabase non è provato. Il passaggio (dati da Neon, `NUXT_PUBLIC_API_BASE` del web, dismissione dei vecchi servizi) si fa solo quando tutto funziona.
- **Niente `supabase functions serve` in locale**: la funzione si prova sul progetto Supabase dopo il deploy, con lo smoke test su `/health`. In locale resta l'API in Node.
