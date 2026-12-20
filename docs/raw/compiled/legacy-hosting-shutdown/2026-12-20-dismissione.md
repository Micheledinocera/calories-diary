# Dismissione dei vecchi servizi — 2026-12-20

Release `v0.9.0` pubblicata il 2026-12-20: web su Vercel verso la Edge Function `api` di Supabase, dati copiati da Neon (righe di ogni tabella verificate uguali), migrazione `tentativi_login` applicata. L'utente ha provato l'app in produzione: funziona.

## Fatto

- Secret `RENDER_DEPLOY_HOOK` tolto dall'environment `production` di GitHub.
- Variabile locale con la connessione a Neon tolta da `apps/api/.env`.
- Backup lanciato a mano dopo il passaggio: dump da Supabase via Session pooler con `sslmode=verify-full`, cifrato, ~430 KB. Riuscito. L'ultimo backup da Neon è quello notturno del 2026-12-20 (artifact, 90 giorni).
- Prima release con la pipeline nuova: il passo di deploy è fallito perché il token di Supabase non aveva il permesso `edge_functions_secrets_write` (serve per `supabase secrets set APP_VERSION`). Aggiunto il permesso e rilanciato il job: migrazioni, deploy e smoke test riusciti. Il token per la CI è "per progetto", sul solo progetto Calories Diary, con scadenza: va rinnovato su GitHub (`SUPABASE_ACCESS_TOKEN`) prima che scada.
- Variabili di Vercel: `NUXT_PUBLIC_API_BASE` di Production punta alla funzione; quella di Preview è ancora quella vecchia di Render (le preview automatiche sono spente). `ENABLE_EXPERIMENTAL_COREPACK` non c'era più.

## Dall'utente, dai pannelli

La CLI di GitHub non ha lo scope dei pacchetti, e Render, Neon e Upstash non hanno una CLI collegata. Quindi a mano:

- Render: eliminare il web service dell'API;
- Neon: eliminare il progetto;
- Upstash: eliminare il database Redis;
- GitHub: eliminare il pacchetto `calories-diary-api` su GHCR.
