<div align="center">

# 🧠🚫 BRAINLESS

### No GPU. No brain. Just rows.

A tiny language model that is nothing but rows in a Postgres table.<br/>
Type to teach it. Watch it think in stars.

![Supabase](https://img.shields.io/badge/Supabase-Postgres%20%2B%20Realtime-3ECF8E?logo=supabase&logoColor=white)
![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)
![Vite](https://img.shields.io/badge/Vite-8-646CFF?logo=vite&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-7-3178C6?logo=typescript&logoColor=white)
![GPUs](https://img.shields.io/badge/GPUs-0-black)
![Weights](https://img.shields.io/badge/weights%20file-none-black)

</div>

---

## What is this?

Brainless is a language model with no AI API, no weights file and no server code.
The whole model is one SQL file: [`schema.sql`](./schema.sql).

| The AI thing | What it really is |
| --- | --- |
| 🧠 **Memory** | Rows. `transitions(ctx, nxt, n)`: after these words, this word came next, `n` times. |
| 🏋️ **Training** | `INSERT`. A trigger, `learn()`, splits each new sentence into words and updates the counts. |
| 💭 **Thinking** | `SELECT`. `speak()` walks the table, picks each next word weighted by `n`, and reports its surprise in bits and how many rows it read. |
| ⚡ **Nervous system** | Realtime. Every row the trigger writes streams to every open browser. |

It is a small statistical model, the kind Shannon described in 1948, not a neural network.

## How it works

```mermaid
flowchart LR
    You([You type a sentence]) -->|INSERT| S[(sentences)]
    S -->|trigger: learn| T[(transitions<br/>ctx, nxt, n)]
    T -->|Realtime| Sky[✨ A new star lights up<br/>in every browser]
    Ask([Ask it to speak]) -->|RPC: speak| T
    T -->|words + bits + rows read| C[🌌 The sentence is drawn<br/>as a constellation]
```

Every word is a star in a night sky. Teach it a sentence and new stars appear for everyone
watching. Ask it to speak and its answer is traced across the sky as a constellation.

## Teach it, in one line

```ts
await supabase.from('sentences').insert({ body: 'the cat sat on the mat' })
```

That is the entire training loop. And this is inference:

```ts
const { data } = await supabase.rpc('speak', { max_words: 18 })
// → [{ pos, word, bits, rows_read }, ...]
```

## Supabase features used

- **Postgres**: tables, a trigger, PL/pgSQL functions
- **Auto-generated API**: REST for inserts and reads, RPC for `speak()`
- **Realtime**: Postgres Changes on `transitions` and `sentences`
- **Row Level Security**: anyone can read and add sentences; only the trigger writes the model

## Stack

Vite · React · TanStack Router · TanStack Query · d3-force · supabase-js

Sounds are synthesized live with the Web Audio API. There are no audio files.

## Run it yourself

1. Create a Supabase project and run [`schema.sql`](./schema.sql) in the SQL editor.
2. Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` (or edit [`src/supabase.ts`](./src/supabase.ts)).
3. Start it:

```bash
npm install && npm run dev
```

---

<div align="center">

Built in 90 minutes at **Supabase Builder Day London**, 10 December 2026.

</div>
