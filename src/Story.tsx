// Animated story intro, shot like a short film. Calls onDone when the player taps the wake button.
import { useCallback, useEffect, useRef, useState } from 'react'
import type { CSSProperties, ReactNode } from 'react'
import { wake, click, blip, pop } from './audio'
import './story.css'

// The one place the app / character name lives.
export const NAME = 'BRAINLESS'
const NAME_T = NAME[0] + NAME.slice(1).toLowerCase()
const TAGLINE = 'No GPU. No brain. Just rows.'

const INK = '#2b2b30'
const MUTED = '#7a7a82'
const WHITE = '#fbfaf8'
const PAPER = '#ecebea'
const CORAL = '#f2564b'
const GRAD = 'url(#st-grad)'

const d = (s: number): CSSProperties => ({ animationDelay: `${s}s` })

function Defs() {
  return (
    <defs>
      <linearGradient id="st-grad" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#f2564b" />
        <stop offset=".5" stopColor="#e26a9f" />
        <stop offset="1" stopColor="#c8a0f5" />
      </linearGradient>
      <pattern id="st-hatch" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
        <path d="M0 0V5" stroke={INK} strokeWidth="1" opacity=".55" />
      </pattern>
    </defs>
  )
}

// A sharp-edged gradient block that drifts slowly behind the art.
function Block(p: { x: number; y: number; w: number; h: number; delay?: number }) {
  return (
    <g className="st-drift">
      <rect x={p.x} y={p.y} width={p.w} height={p.h} fill={GRAD} className="st-block" style={d(p.delay ?? 0)} />
    </g>
  )
}

function Chip(p: { x: number; y: number; t: string; fill?: string; delay?: number; size?: number }) {
  const size = p.size ?? 16
  const w = p.t.length * size * 0.62 + 20
  const h = size + 16
  return (
    <g transform={`translate(${p.x} ${p.y})`}>
      <g className="st-pop" style={d(p.delay ?? 0)}>
        <rect width={w} height={h} fill={p.fill ?? WHITE} stroke={INK} strokeWidth="1.5" />
        <text x={w / 2} y={h / 2 + size * 0.34} textAnchor="middle" className="st-mono" fontSize={size} fill={INK}>{p.t}</text>
      </g>
    </g>
  )
}

function Label(p: { x: number; y: number; t: string; delay?: number; anchor?: 'start' | 'middle' | 'end'; size?: number; fill?: string }) {
  return (
    <g className="st-pop" style={d(p.delay ?? 0)}>
      <text x={p.x} y={p.y} textAnchor={p.anchor ?? 'start'} className="st-mono st-caps" fontSize={p.size ?? 10.5} fill={p.fill ?? MUTED}>{p.t}</text>
    </g>
  )
}

type Row = { ctx: string; nxt: string; n: ReactNode }
// The hero: a clean database table. 280 x (34 + 36 * rows).
function Table(p: { x: number; y: number; s?: number; rows: Row[]; hi?: number; delay?: number; stagger?: number }) {
  const H = 34 + 36 * p.rows.length
  const d0 = p.delay ?? 0
  const st = p.stagger ?? 0.22
  return (
    <g transform={`translate(${p.x} ${p.y}) scale(${p.s ?? 1})`}>
      <g className="st-pop" style={d(d0)}>
        <rect width="280" height={H} fill={WHITE} stroke={INK} strokeWidth="1.5" />
        <rect width="280" height="34" fill={INK} />
        {['ctx', 'nxt', 'n'].map((h, i) => (
          <text key={h} x={[14, 134, 234][i]} y="22" className="st-mono" fontSize="14" fill={PAPER}>{h}</text>
        ))}
      </g>
      {p.rows.map((r, i) => {
        const y = 34 + 36 * i
        return (
          <g key={i} className="st-drop" style={d(d0 + 0.35 + st * i)}>
            <rect x=".75" y={y} width="278.5" height="36" fill={GRAD} className="st-hi" style={{ opacity: p.hi === i ? 0.85 : 0 }} />
            <line x1="0" y1={y + 36} x2="280" y2={y + 36} stroke={INK} strokeWidth="1" opacity=".35" />
            <text x="14" y={y + 23} className="st-mono" fontSize="15" fill={INK}>{r.ctx}</text>
            <text x="134" y={y + 23} className="st-mono" fontSize="15" fill={INK}>{r.nxt}</text>
            <g transform={`translate(250 ${y + 18})`}>{typeof r.n === 'object' ? r.n : <text y="5.5" textAnchor="middle" className="st-mono st-bold" fontSize="16" fill={INK}>{r.n}</text>}</g>
          </g>
        )
      })}
      <g className="st-pop" style={d(d0)}>
        <path d={`M120 0V${H}M220 0V${H}`} stroke={INK} strokeWidth="1" opacity=".35" />
        <rect width="280" height={H} fill="none" stroke={INK} strokeWidth="1.5" />
      </g>
    </g>
  )
}

const ROWS: Row[] = [
  { ctx: 'the', nxt: 'stars', n: 4 },
  { ctx: 'the', nxt: 'dark', n: 2 },
  { ctx: 'i have', nxt: 'no', n: 3 },
]

// The narrator: a line-art robot whose torso is a small table. Box is 100 x 112.
function Bot({ wave }: { wave?: boolean }) {
  return (
    <g fill="none" stroke={INK} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M38 90V105h-7M62 90V105h7" />
      <path d="M18 56L7 70" />
      <circle cx="6" cy="72" r="2.6" fill={WHITE} />
      <g className={wave ? 'st-wave' : 'st-wave slow'}>
        <path d="M82 56L94 43" />
        <circle cx="95.500" cy="41" r="2.6" fill={WHITE} />
      </g>
      <g className="st-wobble">
        <path d="M50 15V6" />
        <circle cx="50" cy="4" r="3" fill={GRAD} />
      </g>
      <path d="M50 41V44" />
      <rect x="31" y="15" width="38" height="26" rx="6" fill={WHITE} />
      <circle cx="42" cy="26" r="2" fill={INK} stroke="none" className="st-blink" />
      <circle cx="58" cy="26" r="2" fill={INK} stroke="none" className="st-blink" />
      <path d="M45 33q5 3 10 0" />
      <rect x="18" y="44" width="64" height="46" fill={WHITE} />
      <rect x="18" y="44" width="64" height="11" fill={INK} />
      <rect x="18.750" y="55" width="62.500" height="11.500" fill={GRAD} stroke="none" opacity=".85" />
      <path d="M18 66.500H82M18 78H82M46 44V90M66 44V90" strokeWidth="1" opacity=".5" />
      <rect x="18" y="44" width="64" height="46" />
    </g>
  )
}

function pageLines(x0: number, x1: number, seed: number) {
  const ws = [22, 34, 16, 28, 40, 18, 30]
  const out: ReactNode[] = []
  let k = seed
  for (let r = 0; r < 6; r++) {
    let x = x0
    const y = 190 + r * 16
    while (true) {
      const w = ws[k++ % ws.length]
      if (x + w > x1) break
      out.push(<path key={`${r}-${x}`} d={`M${x} ${y}h${w}`} stroke={INK} strokeWidth="1.2" opacity=".3" />)
      x += w + 6
    }
  }
  return out
}

function Hl({ x, y, t, delay, ink }: { x: number; y: number; t: string; delay: number; ink?: boolean }) {
  const w = t.length * 7.4 + 10
  return (
    <g className="st-pop" style={d(delay)}>
      <rect x={x} y={y} width={w} height="16" fill={ink ? INK : GRAD} />
      <text x={x + w / 2} y={y + 11.6} textAnchor="middle" className="st-mono" fontSize="11" fill={ink ? PAPER : INK}>{t}</text>
    </g>
  )
}

function Scene1({ beat }: { beat: number }) {
  return (
    <svg viewBox="0 0 360 300" className="st-svg">
      <Defs />
      <Block x={70} y={6} w={220} h={128} />
      <text x="180" y="76" textAnchor="middle" className="st-mono st-caps st-credit0" fontSize="9" fill={WHITE}>A Postgres production</text>
      <g className="st-title">
        <text x="180" y="106" textAnchor="middle" className="st-serif" fontSize="104" fill={INK}>1948</text>
      </g>
      <g className="st-pop" style={d(2.5)}>
        <text x="180" y="158" textAnchor="middle" className="st-serif st-ital" fontSize="18" fill={INK}>A man opens a book at random.</text>
      </g>
      <g className="st-pop" style={d(2.9)}>
        <path d="M30 176Q105 164 180 176V288Q105 276 30 288Z" fill={WHITE} stroke={INK} strokeWidth="1.5" strokeLinejoin="round" />
        <path d="M330 176Q255 164 180 176V288Q255 276 330 288Z" fill={WHITE} stroke={INK} strokeWidth="1.5" strokeLinejoin="round" />
        <path d="M330 176Q255 158 180 176V288Q255 270 330 288Z" fill={WHITE} stroke={INK} strokeWidth="1.2" strokeLinejoin="round" className="st-flutter" />
        <path d="M156 173Q170 174 180 178V287Q170 283 156 283Z" fill="url(#st-hatch)" opacity=".5" />
        {pageLines(44, 150, 0)}
        {pageLines(196, 318, 3)}
      </g>
      <Hl x={82} y={214} t="the" delay={3.3} />
      {beat >= 1 && <Hl x={214} y={230} t="the" delay={0.7} />}
      {beat >= 1 && <Hl x={250} y={230} t="head" delay={1.2} ink />}
      <g className="st-ptr" style={{ transform: beat >= 1 ? 'translate(268px, 238px)' : 'translate(98px, 222px)' }}>
        <g className="st-pop" style={d(3.4)}>
          <circle r="13" fill="none" stroke={INK} strokeWidth="1.5" className="st-ring" />
          <circle r="2.4" fill={INK} />
        </g>
      </g>
    </svg>
  )
}

const QUOTE = ['THE', 'HEAD', 'AND', 'IN', 'FRONTAL', 'ATTACK', 'ON', 'AN', 'ENGLISH', 'WRITER…']
function Scene2(_: { beat: number }) {
  useEffect(() => {
    const ts = QUOTE.map((_, i) => window.setTimeout(pop, 900 + i * 300))
    return () => ts.forEach((t) => window.clearTimeout(t))
  }, [])
  return (
    <div className="st-quote">
      <div className="st-qblock" />
      <div className="st-words">
        {QUOTE.map((w, i) => <span key={i} className="st-word" style={d(0.9 + i * 0.3)}>{w}</span>)}
      </div>
      <div className="st-credit" style={d(1.1 + QUOTE.length * 0.3)}>C. E. Shannon, 1948</div>
    </div>
  )
}

function Scene3({ beat }: { beat: number }) {
  if (beat === 0) return (
    <svg viewBox="0 0 360 300" className="st-svg">
      <Defs />
      <Block x={150} y={20} w={150} h={210} />
      <path d="M40 262H320" stroke={INK} strokeWidth="1.5" className="st-pop" />
      <g transform="translate(76 38) scale(2)"><g className="st-land"><g className="st-bob"><Bot wave /></g></g></g>
      <Label x={180} y={284} t={NAME} anchor="middle" delay={0.9} size={12} fill={INK} />
    </svg>
  )
  return (
    <svg viewBox="0 0 360 300" className="st-svg">
      <Defs />
      <Block x={150} y={64} w={196} h={196} />
      <g className="st-pop" fill="none" stroke={INK} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        <path d="M130 236V276h-16M230 236V276h16M40 130L16 164" />
        <circle cx="14" cy="167" r="4" fill={WHITE} />
        <g className="st-wave slow"><path d="M320 130L344 100" /><circle cx="346" cy="97" r="4" fill={WHITE} /></g>
        <g className="st-wobble"><path d="M180 30V14" /><circle cx="180" cy="10" r="5" fill={GRAD} /></g>
        <path d="M180 76V92" />
        <rect x="146" y="30" width="68" height="46" rx="10" fill={WHITE} />
        <circle cx="166" cy="50" r="3.4" fill={INK} stroke="none" className="st-blink" />
        <circle cx="194" cy="50" r="3.4" fill={INK} stroke="none" className="st-blink" />
        <path d="M171 62q9 6 18 0" />
      </g>
      <Table x={40} y={92} rows={ROWS} hi={beat >= 2 ? 0 : undefined} delay={0.15} />
      <g className="st-pop" style={d(1.0)}>
        <path d="M22 58H112L128 88" fill="none" stroke={INK} strokeWidth="1" opacity=".5" />
      </g>
      <Label x={22} y={52} t="a Supabase table" delay={1.0} fill={INK} />
    </svg>
  )
}

function Scene4({ beat }: { beat: number }) {
  const [n, setN] = useState(4)
  useEffect(() => {
    const a = window.setTimeout(() => { setN(5); pop() }, 2300)
    return () => window.clearTimeout(a)
  }, [])
  const rows: Row[] = [
    { ctx: 'the', nxt: 'stars', n: (
      <g key={n} className="st-tick">
        {n === 5 && <circle r="13" fill="none" stroke={INK} strokeWidth="1.5" className="st-ring once" />}
        <text y="5.5" textAnchor="middle" className="st-mono st-bold" fontSize="16" fill={INK}>{n}</text>
      </g>
    ) },
    ROWS[1], ROWS[2],
  ]
  return (
    <svg viewBox="0 0 360 300" className="st-svg">
      <Defs />
      <Block x={20} y={40} w={170} h={150} />
      <Table x={50} y={64} s={0.93} rows={rows} hi={beat >= 1 ? 0 : undefined} delay={0.1} stagger={0.12} />
      {beat === 0 ? (
        <g key="a">
          <g className="st-pop" style={d(0.3)}>
            <text x="50" y="40" className="st-mono st-caps" fontSize="15" fill={INK}>Training = INSERT</text>
          </g>
          <g transform="translate(50 230)">
            <g className="st-pop" style={d(0.8)}>
              <rect width="230" height="40" fill={WHITE} stroke={INK} strokeWidth="1.5" />
              <text x="16" y="25" className="st-mono" fontSize="15" fill={INK}>i see the stars</text>
              <rect x="158" y="11" width="1.5" height="18" fill={INK} className="st-caretk" />
            </g>
          </g>
          <g className="st-pop" style={d(1.7)}>
            <path d="M280 250H332V114H318" fill="none" stroke={INK} strokeWidth="1.5" strokeLinejoin="round" className="st-draw" pathLength={1} />
            <path d="M324 109l-7 5 7 5" fill="none" stroke={INK} strokeWidth="1.5" strokeLinejoin="round" strokeLinecap="round" />
          </g>
          {n === 5 && <Label x={334} y={96} t="+1" anchor="end" size={13} fill={CORAL} />}
        </g>
      ) : (
        <g key="b">
          <g className="st-pop" style={d(0.1)}>
            <text x="50" y="40" className="st-mono st-caps" fontSize="15" fill={INK}>Thinking = SELECT</text>
          </g>
          <Chip x={40} y={236} t="i" delay={0.3} />
          <Chip x={76} y={236} t="see" delay={0.4} />
          <Chip x={132} y={236} t="the" delay={0.5} />
          <g transform="translate(296 186)">
            <g className="st-dice">
              <rect width="34" height="34" rx="5" fill={WHITE} stroke={INK} strokeWidth="1.5" />
              {[[9, 9], [25, 9], [17, 17], [9, 25], [25, 25]].map(([x, y]) => <circle key={`${x}${y}`} cx={x} cy={y} r="2.6" fill={INK} />)}
            </g>
          </g>
          <Chip x={188} y={236} t="stars" delay={2.0} fill={GRAD} />
        </g>
      )}
    </svg>
  )
}

function Scene5({ beat }: { beat: number }) {
  const racks = []
  for (let r = 0; r < 10; r++) {
    const y = 268 - r * 24
    racks.push(
      <g key={r} className="st-drop" style={d(0.1 + r * 0.09)}>
        <rect x="40" y={y} width="96" height="24" fill={WHITE} stroke={INK} strokeWidth="1.5" />
        <path d={`M136 ${y}l30 -16v24l-30 16z`} fill={r % 3 === 1 ? 'url(#st-hatch)' : GRAD} stroke={INK} strokeWidth="1.5" strokeLinejoin="round" />
        <path d={`M50 ${y + 8}h44M50 ${y + 12}h44M50 ${y + 16}h44`} stroke={INK} strokeWidth="1" opacity=".5" />
        <circle cx="108" cy={y + 12} r="2.2" fill={INK} className="st-led" style={d(r * 0.23)} />
        <circle cx="120" cy={y + 12} r="2.2" fill="none" stroke={INK} strokeWidth="1.2" />
      </g>,
    )
  }
  const pts: [number, number][] = [[46, -190], [100, -246], [166, -214], [224, -268], [294, -232], [318, -168]]
  const dots: [number, number][] = [[30, -270], [150, -282], [262, -160], [200, -150], [92, -146], [336, -276], [128, -60], [250, -40], [330, 30], [236, 60], [280, 100], [206, 20]]
  const up = beat >= 2
  return (
    <svg viewBox="0 0 360 300" className="st-svg st-clip">
      <Defs />
      <g className="st-tilt" style={{ transform: up ? 'translateY(300px)' : 'translateY(0px)' }}>
        {dots.map(([x, y], i) => <circle key={i} cx={x} cy={y} r={i % 3 ? 1.4 : 2} fill={INK} className="st-twinkle" style={d(i * 0.4)} />)}
        {up && <polyline points={pts.map((p) => p.join(',')).join(' ')} fill="none" stroke={CORAL} strokeWidth="1.5" strokeLinejoin="round" className="st-draw st-draw-long" pathLength={1} />}
        {pts.map(([x, y], i) => <circle key={i} cx={x} cy={y} r="3.6" fill={INK} className="st-twinkle" style={d(i * 0.3)} />)}
        <Block x={96} y={70} w={120} h={222} />
        <g className="st-pop" style={d(1.1)}>
          <path d="M40 28l30 -16h96l-30 16z" fill={WHITE} stroke={INK} strokeWidth="1.5" strokeLinejoin="round" />
        </g>
        {racks}
        {[0, 1, 2].map((i) => (
          <g key={i} className="st-pop" style={d(1.2 + i * 0.1)}>
            <path d={`M${78 + i * 26} 8q-5 -5 0 -10q5 -5 0 -10`} fill="none" stroke={INK} strokeWidth="1.5" strokeLinecap="round" className="st-heat" style={d(i * 0.3)} />
          </g>
        ))}
        <path d="M20 292H340" stroke={INK} strokeWidth="1.5" />
        <Label x={176} y={62} t="GPU x 100,000" delay={1.3} fill={INK} />
        <g transform="translate(248 208) scale(.75)"><g className="st-land" style={d(0.8)}><g className="st-bob"><Bot wave={beat >= 1} /></g></g></g>
        {beat === 1 && <Label x={286} y={198} t="no GPU" anchor="middle" delay={0.2} fill={INK} />}
      </g>
      {up && (
        <g>
          <g className="st-pop" style={d(1.7)}>
            <text x="180" y="218" textAnchor="middle" className="st-serif" fontSize={Math.min(72, 560 / NAME.length)} fill={INK}>{NAME_T}</text>
          </g>
          <g className="st-pop" style={d(2.2)}>
            <text x="180" y="248" textAnchor="middle" className="st-mono" fontSize="11.5" fill={MUTED}>{TAGLINE}</text>
          </g>
        </g>
      )}
    </svg>
  )
}

const SCENES = [Scene1, Scene2, Scene3, Scene4, Scene5]
const SCRIPT: string[][] = [
  ['His name is Claude Shannon. He picks a word.', 'Then he flips to another page, finds that same word, and writes down the one that comes after it.'],
  ['He does it again. And again.', 'Nonsense. But it sounds like English, and nobody wrote it.'],
  ["That's all I am. That trick, with a database instead of a book.", 'This is my whole brain.', "After 'the' I've seen 'stars' four times and 'dark' twice. So I'll probably say 'stars'."],
  ["Type a sentence and I count its words. One INSERT. That's my whole education.", "To talk, I look up the last word and roll the dice. One SELECT. That's me thinking."],
  ['The big AIs play this same game with billions of numbers and a building full of GPUs.', "I have a few hundred rows and no GPU. I'm not smart. But I learn right in front of you.", 'Every word I know is a star up there. Go on. Teach me something.'],
]
const STEPS = SCRIPT.flatMap((bs, s) => bs.map((text, b) => ({ s, b, text, words: text.split(' ') })))
const WORD_MS = 75
const startDelay = (i: number) => (i === 0 ? 3300 : STEPS[i].b === 0 ? 800 : 200)

export function Story({ onDone }: { onDone: () => void }) {
  const [pos, setPos] = useState({ i: 0, done: false })
  const { i, done } = pos
  const reduced = useRef(typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)
  const step = STEPS[i]
  const last = i === STEPS.length - 1
  const next = useCallback(() => setPos((p) => (p.i < STEPS.length - 1 ? { i: p.i + 1, done: false } : p)), [])

  // Reveal the line word by word, then mark it done.
  useEffect(() => {
    const t = STEPS[i]
    if (reduced.current) { setPos((p) => ({ ...p, done: true })); return }
    let iv = 0
    const a = window.setTimeout(() => { iv = window.setInterval(blip, WORD_MS * 2) }, startDelay(i))
    const b = window.setTimeout(() => {
      window.clearInterval(iv)
      setPos((p) => (p.i === i ? { i, done: true } : p))
    }, startDelay(i) + t.words.length * WORD_MS + 450)
    return () => { window.clearTimeout(a); window.clearTimeout(b); window.clearInterval(iv) }
  }, [i])

  // Scene 1 carries a passive viewer along; later lines wait, then drift on.
  useEffect(() => {
    if (!done || last || reduced.current) return
    const t = window.setTimeout(next, step.s === 0 ? 1900 : 6000)
    return () => window.clearTimeout(t)
  }, [done, last, step.s, i, next])

  const stateRef = useRef({ done, last })
  stateRef.current = { done, last }
  const advance = useCallback(() => {
    wake()
    const s = stateRef.current
    if (!s.done) { setPos((p) => ({ ...p, done: true })); return }
    if (!s.last) { click(); next() }
  }, [next])
  const finish = useCallback(() => { wake(); click(); onDone() }, [onDone])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === ' ' || e.key === 'ArrowRight' || e.key === 'Enter') {
        if ((e.target as HTMLElement)?.tagName === 'BUTTON') return
        e.preventDefault()
        advance()
      } else if (e.key === 'ArrowLeft') setPos((p) => ({ i: Math.max(0, p.i - 1), done: false }))
      else if (e.key === 'Escape') finish()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [advance, finish])

  const Scene = SCENES[step.s]
  const sd = startDelay(i)
  return (
    <div className="st-root" data-step={i} onClick={advance} role="dialog" aria-label={`${NAME_T} story intro`}>
      <header className="st-top">
        <div className="st-dotsbar" aria-label={`Scene ${step.s + 1} of ${SCRIPT.length}`}>
          {SCRIPT.map((_, k) => <span key={k} className={k === step.s ? 'st-dot on' : k < step.s ? 'st-dot done' : 'st-dot'} />)}
        </div>
        <button className="st-skip" onClick={(e) => { e.stopPropagation(); finish() }}>Skip</button>
      </header>
      <main className="st-main">
        <div className="st-stage" key={`s${step.s}`}><div className="st-cam"><Scene beat={step.b} /></div></div>
        <div className="st-subs">
          <div className="st-speaker">
            <svg viewBox="-4 -2 108 116" className="st-bit" aria-hidden="true"><g className="st-bob"><Bot /></g></svg>
            <span>{NAME}</span>
          </div>
          <p className={done ? 'st-line all' : 'st-line'} key={`t${i}`} aria-label={step.text}>
            {step.words.map((w, k) => <span key={k} className="st-w" style={{ animationDelay: `${sd + k * WORD_MS}ms` }}>{w} </span>)}
          </p>
          <div className="st-act">
            {last && <button className="st-go" onClick={(e) => { e.stopPropagation(); finish() }}>Wake {NAME_T}</button>}
          </div>
        </div>
      </main>
      <div className="st-grain" aria-hidden="true" />
      <footer className="st-foot">
        <span className={done && !last ? 'st-cue show' : 'st-cue'}>tap to continue</span>
      </footer>
    </div>
  )
}
