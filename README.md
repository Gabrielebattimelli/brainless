<div align="center">

# 🧠🚫 BRAINLESS

### No GPU. No brain. Just rows.

![Supabase](https://img.shields.io/badge/Supabase-Postgres%20%2B%20Realtime-3ECF8E?logo=supabase&logoColor=white)
![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)
![Vite](https://img.shields.io/badge/Vite-8-646CFF?logo=vite&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-7-3178C6?logo=typescript&logoColor=white)
![GPUs](https://img.shields.io/badge/GPUs-0-black)
![Weights](https://img.shields.io/badge/weights%20file-none-black)

</div>

An AI with no GPU and no brain. It's just rows in a Supabase table.

Training is an INSERT.
Thinking is a SELECT.
Memory is rows.

There is no AI API, no weights file and no server code. The whole model is [`schema.sql`](./schema.sql), about 150 lines of SQL.

## How it works

1. **Memory is one table.** Each row says "after `ctx` came `nxt`, `n` times". `ord` is 1 when the context is one word and 2 when it is two. `^` marks the start of a sentence and `$` the end.

   ```sql
   create table if not exists transitions (
     ord smallint not null,
     ctx text     not null,
     nxt text     not null,
     n   integer  not null default 1,
     primary key (ctx, nxt)
   );
   ```

2. **Training is a trigger.** Inserting into `sentences` fires `learn()`, which lowercases the sentence, splits it into words and upserts the counts for every one-word and two-word context.

   ```sql
   insert into transitions (ord, ctx, nxt) values (1, toks[i-1], toks[i])
     on conflict (ctx, nxt) do update set n = transitions.n + 1;
   if i > 2 then
     insert into transitions (ord, ctx, nxt)
       values (2, toks[i-2] || ' ' || toks[i-1], toks[i])
     on conflict (ctx, nxt) do update set n = transitions.n + 1;
   end if;
   ```

   ```sql
   create trigger learn_on_insert after insert on sentences
     for each row execute function learn();
   ```

3. **Thinking is a function call.** `speak()` walks the table from `^`, picking the next word at random in proportion to `n`. It tries the two-word context first and falls back to one word. The `order by` is a weighted draw in a single statement: each row gets an exponential random number scaled by its count, and the smallest wins.

   ```sql
   select t.nxt, t.n into pick from transitions t
    where t.ctx = p1
    order by -ln(1 - random()) / t.n limit 1;
   ```

   Each word comes back with its surprise in bits and the number of rows the model read to choose it:

   ```sql
   returns table (pos int, word text, bits float8, rows_read int)
   ...
   bits := round(-log(2.0, pick.n::numeric / total), 2)::float8;
   rows_read := cnt;
   ```

4. **Every change is streamed.** Both tables are in the Realtime publication, so each row the trigger writes reaches every open browser. A new word appears in the sky, and each sentence the model speaks is traced as a constellation.

   ```sql
   alter publication supabase_realtime add table transitions;
   alter publication supabase_realtime add table sentences;
   ```

## The loop

```mermaid
flowchart LR
  B[Browser] -->|"insert into sentences"| S[(sentences)]
  S -->|"trigger learn()"| T[(transitions)]
  T -->|"Realtime: Postgres Changes"| A[Every browser]
  B -->|"rpc speak()"| F["speak()"]
  F -->|"reads rows"| T
  F -->|"words, bits, rows read"| B
```

## What Supabase does here

- **Postgres tables**: `sentences` holds what people type, `transitions` is the model.
- **Trigger**: `learn_on_insert` turns every inserted sentence into updated counts. This is the training step.
- **PL/pgSQL functions**: `learn()` trains and `speak()` generates. Both are `security definer`, so the browser never writes to `transitions` directly.
- **Auto-generated REST and RPC API**: the browser calls `supabase.from('sentences').insert({ body })` and `supabase.rpc('speak', { max_words })`. There is no backend of our own.
- **Realtime (Postgres Changes)**: one channel subscribes to `transitions` and `sentences`, so everyone watches the model learn at the same moment.
- **Row Level Security**: anyone can read the model and insert a sentence. Nothing else.

  ```sql
  create policy "read sentences"   on sentences   for select using (true);
  create policy "add sentence"     on sentences   for insert with check (true);
  create policy "read transitions" on transitions for select using (true);
  ```

## Honest limits

- It is a small statistical model (an n-gram model with two words of context), not a neural network.
- Its sentences are rough. It knows which words tend to follow which, and nothing about meaning.
- It learns whatever people type. There is no moderation beyond a length check of 2 to 280 characters.

## Stack

Vite, React, TanStack Router, TanStack Query, d3-force and supabase-js. Sounds are synthesized with the Web Audio API.

## Run it yourself

1. Create a Supabase project.
2. Run `schema.sql` in the SQL editor. It creates the tables, trigger, functions, policies and a few seed sentences.
3. Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` (or edit `src/supabase.ts`).
4. `npm install`
5. `npm run dev`

---

The idea is Claude Shannon's word-pair approximation of English, from "A Mathematical Theory of Communication" (1948). Built from scratch in 90 minutes at Supabase Builder Day London, 10 December 2026.
