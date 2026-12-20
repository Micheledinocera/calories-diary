# Obiettivo — study-supabase

Valutare se spostare tutto su Supabase, perché i vari servizi gratuiti usati oggi (Render, Neon, Upstash) danno spesso errori. Capire se il back-end è troppo complesso da trasformare in Edge Functions di Supabase.

Punto di partenza: le scelte attuali in [Scelte di deploy](../../wiki/progetto/decisione-deploy.md) e [Deploy](../../wiki/progetto/deploy.md).

Prima analisi (in chat, 2026-12-20), da verificare nello studio:

- Express gira in una Edge Function (esempio ufficiale con `npm:express@^5`); limiti per worker: 2 s di CPU, 256 MB di memoria, 150 s di durata sul piano Free.
- Il punto critico è MikroORM su Deno: probabile sostituzione con un client leggero (postgres.js o Kysely).
- Redis serve solo per il limite dei login e la cache dei barcode non trovati: sostituibile con tabelle Postgres.
- Strade: (1) Supabase solo come database al posto di Neon; (2) API in un'unica Edge Function + Postgres Supabase (preferita); (3) front-end diretto su Supabase, scartata perché va contro "il front-end parla solo con la nostra API".
- Da verificare: pausa del progetto Free dopo inattività, spazio del database Free, backup.
