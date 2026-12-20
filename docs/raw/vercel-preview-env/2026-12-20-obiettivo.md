# Obiettivo — vercel-preview-env

Correggere il wiki: la variabile `NUXT_PUBLIC_API_BASE` di Vercel per l'ambiente Preview non punta più a Render.

Il 2026-12-20, dopo la dismissione dei vecchi servizi, è stata impostata sulla Edge Function `api` di Supabase, come quella di Production. Una preview a mano con la CLI di Vercel usa quindi già l'API di produzione, senza `--build-env`.
