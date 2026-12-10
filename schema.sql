-- The whole "AI": a next-word model that lives in Postgres.
-- Paste into Supabase > SQL Editor > Run.

-- 1. What people type -------------------------------------------------------
create table if not exists sentences (
  id         bigint generated always as identity primary key,
  body       text not null check (char_length(body) between 2 and 280),
  created_at timestamptz not null default now()
);

-- 2. The model: "after CTX came NXT, N times" --------------------------------
--    ord = 1: ctx is one word.  ord = 2: ctx is "two words".
--    '^' marks the start of a sentence, '$' the end.
create table if not exists transitions (
  ord smallint not null,
  ctx text     not null,
  nxt text     not null,
  n   integer  not null default 1,
  primary key (ctx, nxt)
);
create index if not exists transitions_ord_idx on transitions (ord);

-- 3. Training = a trigger. Every INSERT teaches the model. --------------------
create or replace function learn() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  toks text[];
  i    int;
begin
  select array_agg(t order by k) into toks
  from unnest(
         regexp_split_to_array(
           lower(regexp_replace(new.body, '[^[:alpha:]'']+', ' ', 'g')), '\s+')
       ) with ordinality as u(t, k)
  where t <> '';

  if toks is null then return new; end if;
  toks := array['^'] || toks || array['$'];

  for i in 2 .. array_length(toks, 1) loop
    insert into transitions (ord, ctx, nxt) values (1, toks[i-1], toks[i])
      on conflict (ctx, nxt) do update set n = transitions.n + 1;
    if i > 2 then
      insert into transitions (ord, ctx, nxt)
        values (2, toks[i-2] || ' ' || toks[i-1], toks[i])
      on conflict (ctx, nxt) do update set n = transitions.n + 1;
    end if;
  end loop;
  return new;
end $$;

drop trigger if exists learn_on_insert on sentences;
create trigger learn_on_insert after insert on sentences
  for each row execute function learn();

-- 4. Thinking = a query. ------------------------------------------------------
--    Returns one row per word: the word, how surprising it was (bits),
--    and how many rows the model had to read to choose it.
create or replace function speak(max_words int default 18)
returns table (pos int, word text, bits float8, rows_read int)
language plpgsql security definer set search_path = public as $$
declare
  p2    text := null;
  p1    text := '^';
  pick  record;
  total bigint;
  cnt   int;
  i     int := 0;
begin
  while i < least(max_words, 40) loop
    total := null;

    -- Prefer the two-word context, but only when it leaves a real choice
    -- (otherwise the model would just recite what it was taught).
    if p2 is not null then
      select sum(t.n), count(*) into total, cnt
        from transitions t where t.ctx = p2 || ' ' || p1;
      if total is not null and (cnt > 1 or random() < 0.5) then
        select t.nxt, t.n into pick from transitions t
         where t.ctx = p2 || ' ' || p1
         order by -ln(1 - random()) / t.n limit 1;
      else
        total := null;
      end if;
    end if;

    -- Fall back to the one-word context.
    if total is null then
      select sum(t.n), count(*) into total, cnt
        from transitions t where t.ctx = p1;
      exit when total is null;
      select t.nxt, t.n into pick from transitions t
       where t.ctx = p1
       order by -ln(1 - random()) / t.n limit 1;
    end if;

    exit when pick.nxt = '$';

    i := i + 1;
    pos := i;
    word := pick.nxt;
    bits := round(-log(2.0, pick.n::numeric / total), 2)::float8;
    rows_read := cnt;
    return next;

    p2 := p1;
    p1 := pick.nxt;
  end loop;
end $$;

-- 5. Access: anyone can read the model and add a sentence. Nothing else. -------
alter table sentences   enable row level security;
alter table transitions enable row level security;

drop policy if exists "read sentences"   on sentences;
drop policy if exists "add sentence"     on sentences;
drop policy if exists "read transitions" on transitions;
create policy "read sentences"   on sentences   for select using (true);
create policy "add sentence"     on sentences   for insert with check (true);
create policy "read transitions" on transitions for select using (true);

grant execute on function speak(int) to anon, authenticated;

-- 6. Realtime: stream every change to every browser. ---------------------------
alter publication supabase_realtime add table transitions;
alter publication supabase_realtime add table sentences;

-- 7. Seed, so it talks from the first second (original text, replace freely). ---
insert into sentences (body) values
  ('the machine opens one eye and looks at the stars'),
  ('every word you type becomes a star in my sky'),
  ('i have no brain i only have a table of rows'),
  ('the stars are rows and the rows are my memory'),
  ('teach me a word and i will keep it forever'),
  ('i look at the last word and guess the next one'),
  ('the next word is always a small surprise'),
  ('a hand reaches out of the dark and gives me a sentence'),
  ('i am a machine made of rows and i am learning to speak'),
  ('you type and i learn and the sky gets brighter'),
  ('my memory is a sky full of eyes'),
  ('every eye is a word and every word looks at the next one'),
  ('i only know what you tell me'),
  ('tell me a secret and i will tell it to the stars'),
  ('the dark is full of words i do not know yet'),
  ('one eye opens and then another and then the sky is looking at you'),
  ('i guess the next word and sometimes i am wrong'),
  ('the machine is learning to speak one word at a time'),
  ('give me a sentence and watch my sky grow'),
  ('i have no brain but i have you');
