import { StrictMode, useCallback, useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import {
  Link,
  Outlet,
  RouterProvider,
  createRootRoute,
  createRoute,
  createRouter,
} from '@tanstack/react-router'
import { QueryClient, QueryClientProvider, useMutation, useQuery } from '@tanstack/react-query'
import { supabase, speak, type Row, type Spoken } from './supabase'
import { createSky, type Sky } from './sky'
import { Opener as Story } from './Opener'
import * as sfx from './audio'
import './styles.css'

// The app's name lives here and nowhere else in the UI. Change it once.
const NAME = 'BRAINLESS'
const TAGLINE = 'No GPU. No brain. Just rows.'
const Name = NAME.charAt(0) + NAME.slice(1).toLowerCase()
document.title = `${NAME}: an AI with no GPU. It's just rows in a database.`

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))
const tokens = (s: string) => s.toLowerCase().replace(/[^\p{L}']+/gu, ' ').trim().split(/\s+/).filter(Boolean)

function Stage() {
  const svgRef = useRef<SVGSVGElement>(null)
  const sky = useRef<Sky | null>(null)
  const next = useRef<Spoken[] | null>(null) // a sentence queued to be spoken next
  const mine = useRef<Set<string>>(new Set()) // words you taught
  const [awake, setAwake] = useState(false)
  const [muted, setMuted] = useState(false)
  const [said, setSaid] = useState<Spoken[]>([])
  const [done, setDone] = useState(false)
  const [words, setWords] = useState(0)
  const [rows, setRows] = useState(0)
  const [ticker, setTicker] = useState<string | null>(null)
  const [text, setText] = useState('')
  const [touched, setTouched] = useState(false) // hides the 'your turn' hint once they type
  const [payoff, setPayoff] = useState<string[] | null>(null) // the words that were new to the model
  const known = useRef<Set<string>>(new Set()) // every word the model has seen
  const fresh = useRef<string[]>([])
  const [ok, setOk] = useState(false) // the little success moment after an INSERT

  const learn = (r: Row) => {
    if (r.ord !== 1) return
    for (const w of [r.ctx, r.nxt]) if (w && w !== '^' && w !== '$') known.current.add(w)
  }

  // The model, loaded once: every one-word row becomes a star and a line.
  const model = useQuery({
    queryKey: ['model'],
    queryFn: async () => {
      const [{ data, error }, { count }] = await Promise.all([
        supabase.from('transitions').select('ord,ctx,nxt,n').eq('ord', 1).order('n', { ascending: false }).limit(1000),
        supabase.from('transitions').select('ord', { count: 'exact', head: true }),
      ])
      if (error) throw error
      return { rows: (data ?? []) as Row[], total: count ?? 0 }
    },
    staleTime: Infinity,
  })

  useEffect(() => {
    if (!svgRef.current) return
    const s = createSky(svgRef.current, () => sfx.birth())
    sky.current = s
    return () => {
      s.destroy()
      sky.current = null
    }
  }, [])

  useEffect(() => {
    if (!model.data || !sky.current) return
    sky.current.load(model.data.rows)
    model.data.rows.forEach(learn)
    setWords(sky.current.count())
    setRows(model.data.total)
  }, [model.data])

  // Realtime: every row the trigger writes arrives here, for everyone.
  useEffect(() => {
    const ch = supabase
      .channel('model')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'transitions' }, (p) => {
        const row = p.new as Row
        if (!row?.ctx) return
        if (p.eventType === 'INSERT') setRows((r) => r + 1)
        sky.current?.add(row)
        learn(row)
        setWords(sky.current?.count() ?? 0)
      })
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'sentences' }, (p) => {
        setTicker((p.new as { body: string }).body)
      })
      .subscribe()
    return () => {
      void supabase.removeChannel(ch)
    }
  }, [])

  // The machine talks, forever: one SELECT per sentence, one word at a time.
  useEffect(() => {
    if (!awake) return
    let alive = true
    ;(async () => {
      while (alive) {
        try {
          const sentence = next.current ?? (await speak(16))
          next.current = null
          if (!alive) break
          setSaid([])
          setDone(false)
          for (const w of sentence) {
            if (!alive || next.current) break
            setSaid((s) => [...s, w])
            sky.current?.setActive(w.word)
            sfx.wordTone(w.bits)
            await sleep(430)
          }
          sky.current?.setActive(null)
          setDone(true)
          for (let i = 0; i < 12 && alive && !next.current; i++) await sleep(250)
        } catch {
          await sleep(2000)
        }
      }
    })()
    return () => {
      alive = false
    }
  }, [awake])

  const teach = useMutation({
    mutationFn: async (body: string) => {
      const { error } = await supabase.from('sentences').insert({ body })
      if (error) throw error
      return body
    },
    onSuccess: async (body) => {
      sfx.teach()
      setText('')
      setOk(true)
      setPayoff(fresh.current)
      setTimeout(() => setPayoff(null), 7000)
      setTimeout(() => setOk(false), 1300)
      const taught = tokens(body)
      taught.forEach((w) => mine.current.add(w))
      setTimeout(() => sky.current?.flash(taught), 500)
      // Ask the model for a few sentences and say the one that uses your words most.
      const tries = await Promise.all(Array.from({ length: 6 }, () => speak(16).catch(() => [])))
      const score = (s: Spoken[]) => s.filter((w) => taught.includes(w.word)).length
      next.current = tries.sort((a, b) => score(b) - score(a))[0] ?? null

    },
  })

  const submit = useCallback(
    (e: React.FormEvent) => {
      e.preventDefault()
      const body = text.trim()
      if (body.length < 2 || teach.isPending) return
      sfx.wake()
      fresh.current = [...new Set(tokens(body))].filter((w) => !known.current.has(w)).slice(0, 4)
      setPayoff(null)
      teach.mutate(body)
    },
    [text, teach],
  )

  const read = said.reduce((a, w) => a + w.rows_read, 0)
  const bits = said.reduce((a, w) => a + w.bits, 0)
  const yours = said.some((w) => mine.current.has(w.word))
  const chars = said.reduce((a, w) => a + w.word.length + 1, 0)

  return (
    <div className="stage">
      <svg ref={svgRef} className="sky" />
      <div className="scrim t" />
      <div className="scrim b" />

      <div className="hud">
        <header className="top">
          <div className="brand">
            <h1 className="logo">
              <svg className="mark" viewBox="0 0 32 40" aria-hidden="true">
                <path d="M16 8V3.5" />
                <circle className="dot" cx="16" cy="2.5" r="1.8" />
                <rect x="5" y="8" width="22" height="13" rx="4" />
                <path d="M12 13v3M20 13v3" />
                <rect x="7" y="24" width="18" height="14" rx="2.5" />
                <path d="M7 28.7h18M7 33.3h18M13 24v14" />
              </svg>
              {Name}
            </h1>
            <p className="tagline">{TAGLINE}</p>
            <p className="claim">No GPU. No AI API. I&rsquo;m rows in a Supabase table.</p>
          </div>
          <nav className="chips" aria-label="Model stats and options">
            <p className="stats">
              <span><Bump n={words} /> words I know</span>
              <span><Bump n={rows} /> rows of brain</span>
              <span><b>0</b> GPUs</span>
            </p>
            <Link to="/how" className="link" onClick={() => sfx.click()}>How I work</Link>
            <button
              type="button"
              className="link"
              onClick={() => {
                sfx.setMuted(!muted)
                setMuted(!muted)
                if (muted) sfx.click()
              }}
              aria-pressed={!muted}
            >
              {muted ? 'Sound off' : 'Sound on'}
            </button>
          </nav>
        </header>

        <section className={said.length === 1 ? 'speech fresh' : 'speech'} aria-live="polite">
          <div className={done ? 'bubble rest' : 'bubble'}>
            <span key={yours ? 'y' : 'n'} className={yours ? 'tag yours' : 'tag'}>
              {yours ? 'Using your words' : `${NAME} says`}
            </span>
            <p className={chars > 84 ? 'said long' : 'said'}>
              {said.length === 0 && <span className="hush">One moment. I&rsquo;m reading my rows.</span>}
              {said.map((w) => (
                <span
                  key={w.pos}
                  className={mine.current.has(w.word) ? 'w mine' : 'w'}
                  style={{ '--r': `${((w.pos * 37 + w.word.length * 13) % 9) - 4}deg` } as React.CSSProperties}
                >
                  <span>{w.word}</span>
                  <i>{w.bits.toFixed(1)}</i>
                </span>
              ))}
            </p>
            <p className={said.length > 0 ? (done ? 'meter on done' : 'meter on') : 'meter'}>
              I read <b>{read}</b> rows to say that. <b>{bits.toFixed(1)}</b> bits of surprise.
            </p>
          </div>
        </section>
      </div>

      <footer className="bottom">
        <div className="ribbon">
          {teach.isError ? (
            <p className="err" role="alert">That one didn&rsquo;t fit. Try a shorter sentence.</p>
          ) : payoff ? (
            <p className="payoff" role="status">
              {payoff.length > 0 ? (
                <>New to me: <b>{payoff.join(', ')}</b>. Watch me misuse them.</>
              ) : (
                <>I knew those words. Not in that order.</>
              )}
            </p>
          ) : awake && !touched ? (
            <p className="hint">
              Your turn. Teach me a sentence. <span aria-hidden="true">&darr;</span>
            </p>
          ) : (
            ticker && (
              <p className="ticker" key={ticker}>
                <span>Someone just taught me</span>
                <q>{ticker}</q>
              </p>
            )
          )}
        </div>
        <form className={`teach${teach.isPending ? ' busy' : ''}${ok ? ' ok' : ''}`} onSubmit={submit}>
          <input
            value={text}
            onChange={(e) => {
              setText(e.target.value)
              setTouched(true)
            }}
            maxLength={280}
            placeholder="Say anything. I'll remember it."
            aria-label={`Teach ${Name} a sentence`}
            enterKeyHint="send"
            autoComplete="off"
          />
          <button disabled={teach.isPending || text.trim().length < 2}>
            {teach.isPending ? 'Inserting…' : 'Teach'}
          </button>
          {ok && <span className="plus" aria-hidden="true">+1 INSERT</span>}
        </form>
        <p className="fine">Training is an <b>INSERT</b>. Thinking is a <b>SELECT</b>.</p>
      </footer>

      {!awake && (
        <Story
          onDone={() => {
            sfx.wake()
            sfx.teach()
            setAwake(true)
          }}
        />
      )}

      <Outlet />
      <div className="grain" />
    </div>
  )
}

// A stat number that pops every time it changes.
function Bump({ n }: { n: number }) {
  return <b key={n} className="bump">{n.toLocaleString('en')}</b>
}

function How() {
  return (
    <div className="how" role="dialog" aria-label="How I work">
      <div className="how-in">
        <Link to="/" className="back" onClick={() => sfx.click()}>
          <span aria-hidden="true">&larr;</span> Back to my sky
        </Link>
        <div className="band" aria-hidden="true" />
        <p className="how-kicker">{NAME} &middot; the manual</p>
        <h2>How I work</h2>
        <div className="panels">
          <article className="p1">
            <span className="num" aria-hidden="true">1</span>
            <h3><span className="sr">1. </span>My brain is a table</h3>
            <p>After <em>these words</em>, <em>this word</em> came next, <em>n</em> times. That&rsquo;s all of me.</p>
            <pre>{`ctx      | nxt   | n
---------+-------+---
the      | stars | 4
the      | dark  | 2
i have   | no    | 3`}</pre>
          </article>
          <article className="p2">
            <span className="num" aria-hidden="true">2</span>
            <h3><span className="sr">2. </span>You teach me with an INSERT</h3>
            <p>A trigger splits your sentence into words and adds one to each matching row. That&rsquo;s my whole education.</p>
            <pre>{`insert into sentences (body)
values ('teach me a word');
-- trigger learn() does the rest`}</pre>
          </article>
          <article className="p3">
            <span className="num" aria-hidden="true">3</span>
            <h3><span className="sr">3. </span>I think with a SELECT</h3>
            <p>I look up the last two words, pick the next one at random, weighted by the counts, and repeat.</p>
            <pre>{`select * from speak();
-- word | bits | rows_read`}</pre>
          </article>
          <article className="p4">
            <span className="num" aria-hidden="true">4</span>
            <h3><span className="sr">4. </span>Realtime is my nervous system</h3>
            <p>Every row that changes is sent to every open screen, so everyone sees me learn at the same moment.</p>
            <pre>{`supabase.channel('model')
  .on('postgres_changes', …)
-- every row, on every screen`}</pre>
          </article>
        </div>
        <p className="note">
          Claude Shannon did this by hand with a book in 1948. Modern AIs play the same game, predict the next word, with billions of numbers.
          I do it with a few hundred rows. <b>I&rsquo;m not smart. I&rsquo;m just honest about how I work.</b>
        </p>
        <Link to="/" className="back big" onClick={() => sfx.click()}>
          <span aria-hidden="true">&larr;</span> Back to my sky
        </Link>
      </div>
    </div>
  )
}

const rootRoute = createRootRoute({ component: Stage })
const indexRoute = createRoute({ getParentRoute: () => rootRoute, path: '/', component: () => null })
const howRoute = createRoute({ getParentRoute: () => rootRoute, path: '/how', component: How })
const router = createRouter({
  routeTree: rootRoute.addChildren([indexRoute, howRoute]),
  defaultViewTransition: true, // animated page turn into and out of /how
})

declare module '@tanstack/react-router' {
  interface Register {
    router: typeof router
  }
}

const queryClient = new QueryClient()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>
  </StrictMode>,
)
