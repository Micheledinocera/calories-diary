# Decisioni — study-supabase

Confermate dall'utente il 2026-12-20.

- **Servizi in produzione**: solo Vercel (web) e Supabase (API in una Edge Function + database). GitHub resta per il repository e per le Actions di deploy e backup. Render, Neon, Upstash e GHCR si dismettono.
- **Limite dei tentativi di login e del cambio password solo per utente**, senza il limite per IP.
- Le semplificazioni di [2026-12-20-semplificazioni.md](./2026-12-20-semplificazioni.md) sono la direzione: via Redis (limite verso Open Food Facts e cache dei barcode non trovati tolti, limite dei login su colonne di `utente`), via immagine Docker.

Ancora da decidere, con il prototipo: MikroORM nella Edge Function oppure Drizzle + postgres.js (criterio in [2026-12-20-analisi.md](./2026-12-20-analisi.md)).
