# Brainless

**No GPU. No brain. Just rows.**

No GPU. No AI API. It's just rows in a database. Type to teach it.

Brainless is a tiny language model that is nothing but rows in a Supabase Postgres table.

- **Memory = rows.** `transitions(ctx, nxt, n)`: after these words, this word came next, n times.
- **Training = INSERT.** A trigger (`learn()`) on `sentences` splits each new sentence into words and updates the counts.
- **Thinking = SELECT.** `speak()` walks the table, sampling the next word weighted by `n`, and returns each word with its surprise in bits and the number of rows it read.
- **Realtime = nervous system.** Every row the trigger writes streams to every browser, where a new star lights up in the night sky. Every word is a star, and each sentence the model speaks is drawn as a constellation.

There is no AI API, no weights file and no server code. The whole model is [`schema.sql`](./schema.sql).

It is a small statistical model (the kind Shannon described in 1948), not a neural network.

## Supabase features used

Postgres (tables, trigger, PL/pgSQL functions), auto-generated REST and RPC API, Realtime (Postgres Changes), Row Level Security.

## Stack

Vite, React, TanStack Router, TanStack Query, d3-force, supabase-js. Sounds are synthesized with the Web Audio API.

## Run it

1. Create a Supabase project and run `schema.sql` in the SQL editor.
2. Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` (or edit `src/supabase.ts`).
3. `npm install && npm run dev`

Built in 90 minutes at Supabase Builder Day London, 10 December 2026.
