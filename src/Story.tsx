// Animated story intro. Calls onDone when the player taps "Wake it up".
import { useCallback, useEffect, useRef, useState } from 'react'
import type { CSSProperties, ReactNode } from 'react'
import { wake, click, blip, pop } from './audio'
import './story.css'

// The one place the app / character name lives.
export const NAME = 'BRAINLESS'
const NAME_T = NAME[0] + NAME.slice(1).toLowerCase()
const TAGLINE = 'No GPU. No brain. Just rows.'

const INK = '#0b0b10'
const LIME = '#d4ff1f'
const ORANGE = '#ff7a1a'
const YELLOW = '#ffd21f'
const PINK = '#ff4fa3'
const BLUE = '#2f8bff'
const PAPER = '#f4efe1'


const d = (s: number): CSSProperties => ({ animationDelay: `${s}s` })

function Defs() {
  return (
    <defs>
      <pattern id="st-dots" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(30)">
        <circle cx="2" cy="2" r="1.3" fill={INK} opacity=".28" />
      </pattern>
      <pattern id="st-dots-l" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(-20)">
        <circle cx="2" cy="2" r="1.5" fill="#fff" opacity=".35" />
      </pattern>
    </defs>
  )
}

// A sticker word: ink outline, hard offset shadow.
function Chip(p: { x: number; y: number; t: string; fill?: string; rot?: number; delay?: number; shadow?: string; size?: number; cls?: string }) {
  const size = p.size ?? 18
  const w = p.t.length * size * 0.62 + 22
  const h = size + 18
  return (
    <g transform={`translate(${p.x} ${p.y}) rotate(${p.rot ?? 0} ${w / 2} ${h / 2})`}>
      <g className={p.cls ?? 'st-pop'} style={d(p.delay ?? 0)}>
        <rect x="4" y="4" width={w} height={h} rx="7" fill={p.shadow ?? INK} stroke={INK} strokeWidth="2.5" />
        <rect width={w} height={h} rx="7" fill={p.fill ?? PAPER} stroke={INK} strokeWidth="2.5" />
        <text x={w / 2} y={h / 2 + size * 0.34} textAnchor="middle" className="st-mono" fontSize={size} fill={INK}>{p.t}</text>
      </g>
    </g>
  )
}

type Row = { ctx: string; nxt: string; n: ReactNode }
// The cartoon database table. 280 x (36 + 38 * rows).
function Table(p: { x: number; y: number; s?: number; rows: Row[]; hi?: number; rot?: number; delay?: number; stagger?: number; hiDelay?: number }) {
  const s = p.s ?? 1
  const H = 36 + 38 * p.rows.length
  const d0 = p.delay ?? 0
  const st = p.stagger ?? 0.28
  return (
    <g transform={`translate(${p.x} ${p.y}) scale(${s}) rotate(${p.rot ?? 0} 140 ${H / 2})`}>
      <g className="st-pop" style={d(d0)}>
        <rect x="7" y="7" width="280" height={H} rx="9" fill={ORANGE} stroke={INK} strokeWidth="3" />
        <rect width="280" height={H} rx="9" fill={PAPER} stroke={INK} strokeWidth="3" />
        <path d={`M0 36 V9 a9 9 0 0 1 9 -9 H271 a9 9 0 0 1 9 9 V36 Z`} fill={BLUE} stroke={INK} strokeWidth="3" />
        <path d={`M0 36 V9 a9 9 0 0 1 9 -9 H271 a9 9 0 0 1 9 9 V36 Z`} fill="url(#st-dots)" />
        {['ctx', 'nxt', 'n'].map((h, i) => (
          <text key={h} x={[14, 134, 234][i]} y="24" className="st-mono st-bold" fontSize="17" fill={PAPER}>{h}</text>
        ))}
        <line x1="120" y1="0" x2="120" y2={H} stroke={INK} strokeWidth="2.5" />
        <line x1="220" y1="0" x2="220" y2={H} stroke={INK} strokeWidth="2.5" />
      </g>
      {p.rows.map((r, i) => {
        const y = 36 + 38 * i
        return (
          <g key={i} className="st-drop" style={d(d0 + 0.35 + st * i)}>
            {p.hi === i && <rect x="1.5" y={y + 1.5} width="277" height="35" fill={YELLOW} className="st-flash" style={d(p.hiDelay ?? 0.1)} />}
            {i > 0 && <line x1="0" y1={y} x2="280" y2={y} stroke={INK} strokeWidth="2" strokeDasharray="1 5" strokeLinecap="round" />}
            <text x="14" y={y + 25} className="st-mono" fontSize="17" fill={INK}>{r.ctx}</text>
            <text x="134" y={y + 25} className="st-mono" fontSize="17" fill={INK}>{r.nxt}</text>
            <g transform={`translate(250 ${y + 19})`}>{typeof r.n === 'object' ? r.n : <text y="6" textAnchor="middle" className="st-mono st-bold" fontSize="18" fill={INK}>{r.n}</text>}</g>
          </g>
        )
      })}
      {p.hi != null && (
        <rect x="-3" y={36 + 38 * p.hi - 1} width="286" height="40" rx="6" fill="none" stroke={PINK} strokeWidth="4" className="st-pop" style={d(p.hiDelay ?? 0.1)} />
      )}
    </g>
  )
}

const ROWS: Row[] = [
  { ctx: 'the', nxt: 'stars', n: 4 },
  { ctx: 'the', nxt: 'dark', n: 2 },
  { ctx: 'i have', nxt: 'no', n: 3 },
]

function Tag(p: { x: number; y: number; t: string; fill: string; rot?: number; delay?: number; size?: number }) {
  return <Chip x={p.x} y={p.y} t={p.t} fill={p.fill} rot={p.rot} delay={p.delay} size={p.size ?? 13} />
}

// The narrator: a robot whose torso is a database table. Box is 100 x 112.
function RowbotG({ talking, wave }: { talking?: boolean; wave?: boolean }) {
  return (
    <g>
      <path d="M38 88 V104 M62 88 V104" stroke={BLUE} strokeWidth="7" strokeLinecap="round" />
      <rect x="28" y="101" width="18" height="9" rx="4" fill={ORANGE} stroke={INK} strokeWidth="2.5" />
      <rect x="54" y="101" width="18" height="9" rx="4" fill={ORANGE} stroke={INK} strokeWidth="2.5" />
      <path d="M18 56 L6 70" stroke={BLUE} strokeWidth="6" strokeLinecap="round" />
      <circle cx="6" cy="71" r="5" fill={LIME} stroke={INK} strokeWidth="2.5" />
      <g className={wave ? 'st-wave' : undefined}>
        <path d="M82 56 L95 42" stroke={BLUE} strokeWidth="6" strokeLinecap="round" />
        <circle cx="96" cy="41" r="5" fill={LIME} stroke={INK} strokeWidth="2.5" />
      </g>
      <g className="st-wobble">
        <path d="M50 16 V6" stroke={BLUE} strokeWidth="3.5" strokeLinecap="round" />
        <circle cx="50" cy="5" r="4.5" fill={PINK} stroke={INK} strokeWidth="2.5" className="st-led" />
      </g>
      <rect x="45" y="38" width="10" height="8" fill={BLUE} />
      <rect x="33" y="18" width="40" height="26" rx="8" fill={ORANGE} stroke={INK} strokeWidth="3" />
      <rect x="30" y="15" width="40" height="26" rx="8" fill={YELLOW} stroke={INK} strokeWidth="3" />
      <circle cx="42" cy="26" r="2.8" fill={INK} className="st-blink" />
      <circle cx="58" cy="26" r="2.8" fill={INK} className="st-blink" />
      <path d="M44 32 q6 6 12 0z" fill={INK} stroke={INK} strokeWidth="2" strokeLinejoin="round" className={talking ? 'st-mouth st-talk' : 'st-mouth'} />
      <rect x="22" y="48" width="64" height="46" rx="5" fill={ORANGE} stroke={INK} strokeWidth="3" />
      <rect x="18" y="44" width="64" height="46" rx="5" fill={PAPER} stroke={INK} strokeWidth="3" />
      <path d="M18 56 V49 a5 5 0 0 1 5 -5 H77 a5 5 0 0 1 5 5 V56Z" fill={BLUE} stroke={INK} strokeWidth="3" />
      <path d="M18 67 H82 M18 78 H82" stroke={INK} strokeWidth="1.8" />
      <path d="M46 44 V90 M66 44 V90" stroke={INK} strokeWidth="2.2" />
      <path d="M23 62h14M51 62h10M71 62h5M23 73h12M51 73h8M71 73h5M23 84h17M51 84h6M71 84h5" stroke={INK} strokeWidth="2.6" strokeLinecap="round" opacity=".75" />
    </g>
  )
}

function Hl({ x, y, t, fill, delay }: { x: number; y: number; t: string; fill: string; delay: number }) {
  const w = t.length * 8.4 + 12
  return (
    <g transform={`translate(${x} ${y})`}>
      <g className="st-pop" style={d(delay)}>
        <rect width={w} height="21" rx="4" fill={fill} stroke={INK} strokeWidth="2" />
        <text x={w / 2} y="15.5" textAnchor="middle" className="st-mono st-bold" fontSize="13" fill={INK}>{t}</text>
      </g>
    </g>
  )
}

function pageLines(x0: number, x1: number, seed: number) {
  const ws = [22, 34, 16, 28, 40, 18, 30]
  const out: ReactNode[] = []
  let k = seed
  for (let r = 0; r < 6; r++) {
    let x = x0
    const y = 172 + r * 19
    while (true) {
      const w = ws[k++ % ws.length]
      if (x + w > x1) break
      out.push(<path key={`${r}-${x}`} d={`M${x} ${y}h${w}`} stroke={INK} strokeWidth="3.5" strokeLinecap="round" opacity=".32" />)
      x += w + 7
    }
  }
  return out
}

function Scene1({ beat }: { beat: number }) {
  return (
    <svg viewBox="0 0 360 300" className="st-svg">
      <Defs />
      <g transform="rotate(-4 180 50)">
        <g className="st-title">
          <text x="185" y="77" textAnchor="middle" className="st-display" fontSize="78" fill={ORANGE} stroke={INK} strokeWidth="6">1948</text>
          <text x="178" y="70" textAnchor="middle" className="st-display" fontSize="78" fill={YELLOW} stroke={INK} strokeWidth="6">1948</text>
        </g>
      </g>
      <g className="st-rise" style={d(2.3)}>
        <text x="180" y="112" textAnchor="middle" className="st-sub" fontSize="16.5" fill={PAPER}>A man opens a book at random.</text>
      </g>
      <g className="st-pop" style={d(2.6)}>
        <path d="M24 152 Q104 136 180 152 Q256 136 336 152 V292 Q256 278 180 292 Q104 278 24 292Z" fill={PINK} stroke={INK} strokeWidth="3" strokeLinejoin="round" transform="translate(6 6)" />
        <path d="M24 152 Q104 136 180 152 V292 Q104 278 24 292Z" fill={PAPER} stroke={INK} strokeWidth="3" strokeLinejoin="round" />
        <path d="M336 152 Q256 136 180 152 V292 Q256 278 336 292Z" fill={PAPER} stroke={INK} strokeWidth="3" strokeLinejoin="round" />
        <path d="M150 149 Q168 150 180 156 V290 Q168 284 150 284Z" fill="url(#st-dots)" />
        <path d="M210 149 Q192 150 180 156 V290 Q192 284 210 284Z" fill="url(#st-dots)" opacity=".6" />
        <path d="M336 152 Q256 130 180 152 V292 Q256 270 336 292Z" fill={PAPER} stroke={INK} strokeWidth="2.5" strokeLinejoin="round" className="st-flutter" />
        {pageLines(38, 166, 0)}
        {pageLines(194, 322, 3)}
      </g>
      <Hl x={82} y={199} t="the" fill={YELLOW} delay={3.1} />
      {beat >= 1 && <Hl x={214} y={218} t="the" fill={YELLOW} delay={0.55} />}
      {beat >= 1 && <Hl x={255} y={218} t="head" fill={LIME} delay={1.0} />}
      <g className="st-ptr" style={{ transform: beat >= 1 ? 'translate(276px, 236px)' : 'translate(100px, 216px)' }}>
        <g className="st-pop" style={d(3.3)}>
          <g className="st-tap"><path d="M3 3 L3 29 L10 22 L15 33 L20 31 L15 20 L25 20Z" fill={INK} />
          <path d="M0 0 L0 26 L7 19 L12 30 L17 28 L12 17 L22 17Z" fill={PINK} stroke={INK} strokeWidth="2.5" strokeLinejoin="round" /></g>
        </g>
      </g>
    </svg>
  )
}

const QUOTE = ['THE', 'HEAD', 'AND', 'IN', 'FRONTAL', 'ATTACK', 'ON', 'AN', 'ENGLISH', 'WRITER…']
function Scene2(_: { beat: number }) {
  useEffect(() => {
    const ts = QUOTE.map((_, i) => window.setTimeout(pop, 1300 + i * 330))
    return () => ts.forEach((t) => window.clearTimeout(t))
  }, [])
  return (
    <div className="st-quote">
      <div className="st-words">
        {QUOTE.map((w, i) => <span key={i} className={`st-word c${i % 5}`} style={d(1.3 + i * 0.33)}>{w}</span>)}
      </div>
      <div className="st-credit" style={d(1.5 + QUOTE.length * 0.33)}>C. E. Shannon, 1948</div>
    </div>
  )
}

function Scene3({ beat }: { beat: number }) {
  if (beat === 0) return (
    <svg viewBox="0 0 360 300" className="st-svg">
      <Defs />
      <g transform="translate(86 6) scale(1.9)">
        <g className="st-land"><RowbotG wave /></g>
      </g>
      <g transform="rotate(-4 180 270)">
        <g className="st-slam" style={d(0.7)}>
          <text x="184" y="290" textAnchor="middle" className="st-display" fill={PINK} stroke={INK} strokeWidth="6" fontSize={Math.min(50, 400 / NAME.length)}>{NAME}</text>
          <text x="179" y="285" textAnchor="middle" className="st-display" fill={LIME} stroke={INK} strokeWidth="6" fontSize={Math.min(50, 400 / NAME.length)}>{NAME}</text>
        </g>
      </g>
    </svg>
  )
  return (
    <svg viewBox="0 0 360 300" className="st-svg">
      <Defs />
      <g className="st-pop">
        <path d="M130 240 V272 M230 240 V272" stroke={BLUE} strokeWidth="12" strokeLinecap="round" />
        <rect x="108" y="268" width="44" height="18" rx="8" fill={ORANGE} stroke={INK} strokeWidth="3" />
        <rect x="208" y="268" width="44" height="18" rx="8" fill={ORANGE} stroke={INK} strokeWidth="3" />
        <path d="M42 130 L14 166" stroke={BLUE} strokeWidth="10" strokeLinecap="round" />
        <circle cx="13" cy="168" r="9" fill={LIME} stroke={INK} strokeWidth="3" />
        <g className="st-wave">
          <path d="M318 130 L346 98" stroke={BLUE} strokeWidth="10" strokeLinecap="round" />
          <circle cx="347" cy="96" r="9" fill={LIME} stroke={INK} strokeWidth="3" />
        </g>
        <g className="st-wobble">
          <path d="M180 36 V16" stroke={BLUE} strokeWidth="5" strokeLinecap="round" />
          <circle cx="180" cy="14" r="8" fill={PINK} stroke={INK} strokeWidth="3" className="st-led" />
        </g>
        <rect x="170" y="82" width="20" height="16" fill={BLUE} />
        <rect x="149" y="40" width="72" height="48" rx="14" fill={ORANGE} stroke={INK} strokeWidth="3" />
        <rect x="144" y="35" width="72" height="48" rx="14" fill={YELLOW} stroke={INK} strokeWidth="3" />
        <circle cx="166" cy="55" r="4.5" fill={INK} className="st-blink" />
        <circle cx="194" cy="55" r="4.5" fill={INK} className="st-blink" />
        <path d="M169 66 q11 10 22 0z" fill={INK} stroke={INK} strokeWidth="2.5" strokeLinejoin="round" />
      </g>
      <Table x={40} y={94} rows={ROWS} hi={beat >= 2 ? 0 : undefined} rot={-1} delay={0.15} hiDelay={0.5} />
      <Tag x={2} y={40} t="a Supabase table" fill={LIME} rot={-7} delay={0.9} size={12} />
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
        <circle r="15" fill={n === 4 ? PAPER : LIME} stroke={INK} strokeWidth="2.5" />
        <text y="6.5" textAnchor="middle" className="st-mono st-bold" fontSize="19" fill={INK}>{n}</text>
      </g>
    ) },
    ROWS[1], ROWS[2],
  ]
  return (
    <svg viewBox="0 0 360 300" className="st-svg">
      <Defs />
      <Table x={50} y={58} s={0.92} rows={rows} hi={beat >= 1 ? 0 : undefined} rot={-1.5} delay={0.1} stagger={0.12} hiDelay={0.7} />
      {beat === 0 ? (
        <g key="a">
          <Chip x={38} y={6} t="TRAINING = INSERT" fill={LIME} shadow={ORANGE} rot={-3} delay={0.3} size={21} />
          <g transform="translate(60 226)">
            <g className="st-fly">
              <rect x="5" y="5" width="240" height="46" rx="23" fill={BLUE} stroke={INK} strokeWidth="2.5" />
              <rect width="240" height="46" rx="23" fill={PAPER} stroke={INK} strokeWidth="2.5" />
              <text x="22" y="29" className="st-mono" fontSize="17" fill={INK}>i see the stars</text>
              <rect x="186" y="14" width="3" height="20" fill={INK} className="st-led" />
            </g>
          </g>
          <g className="st-pop" style={d(1.9)}>
            <path d="M300 226 C336 200 334 130 318 108" fill="none" stroke={INK} strokeWidth="8" strokeLinecap="round" />
            <path d="M300 226 C336 200 334 130 318 108" fill="none" stroke={LIME} strokeWidth="4" strokeLinecap="round" />
            <path d="M306 104 l14 -6 4 17z" fill={LIME} stroke={INK} strokeWidth="2.5" strokeLinejoin="round" />
          </g>
          {n === 5 && (
            <g transform="translate(332 76)"><g className="st-plus"><text textAnchor="middle" className="st-display" fontSize="28" fill={PINK} stroke={INK} strokeWidth="4">+1</text></g></g>
          )}
        </g>
      ) : (
        <g key="b">
          <Chip x={34} y={6} t="THINKING = SELECT" fill={PINK} shadow={BLUE} rot={3} delay={0.1} size={21} />
          <Chip x={26} y={242} t="i" delay={0.3} rot={-3} />
          <Chip x={68} y={246} t="see" delay={0.4} rot={2} />
          <Chip x={134} y={241} t="the" delay={0.5} rot={-2} fill={YELLOW} />
          <g transform="translate(306 196)">
            <g className="st-dice">
              <rect x="4" y="4" width="40" height="40" rx="9" fill={PINK} stroke={INK} strokeWidth="2.5" />
              <rect width="40" height="40" rx="9" fill={PAPER} stroke={INK} strokeWidth="2.5" />
              {[[11, 11], [29, 11], [20, 20], [11, 29], [29, 29]].map(([x, y]) => <circle key={`${x}${y}`} cx={x} cy={y} r="3.6" fill={INK} />)}
            </g>
          </g>
          <Chip x={204} y={238} t="stars" delay={2.0} rot={3} fill={LIME} shadow={ORANGE} size={22} />
        </g>
      )}
    </svg>
  )
}

function Scene5({ beat }: { beat: number }) {
  const boxes = []
  const cols = [BLUE, '#7c5cff']
  for (let r = 0; r < 7; r++) for (let c = 0; c < 2; c++) {
    const x = 22 + c * 80 + (r % 2 ? 3 : -2)
    const y = 262 - r * 34
    boxes.push(
      <g key={`${r}-${c}`} transform={`translate(${x} ${y}) rotate(${((r * 3 + c * 5) % 5) - 2} 38 15)`}>
        <g className="st-drop" style={d(0.1 + r * 0.12 + c * 0.05)}>
          <rect x="4" y="4" width="76" height="30" rx="5" fill={INK} stroke={ORANGE} strokeWidth="1" />
          <rect width="76" height="30" rx="5" fill={cols[(r + c) % 2]} stroke={INK} strokeWidth="2.5" />
          <rect width="76" height="30" rx="5" fill="url(#st-dots)" />
          <rect x="7" y="6.5" width="34" height="17" rx="3" fill={INK} />
          <path d="M11 11.5h26M11 15.5h26M11 19.5h26" stroke={PAPER} strokeWidth="1.5" opacity=".7" />
          <circle cx="52" cy="15" r="4" fill={LIME} stroke={INK} strokeWidth="2" className="st-led" style={d((r + c) * 0.23)} />
          <circle cx="65" cy="15" r="4" fill={(r + c) % 2 ? PINK : YELLOW} stroke={INK} strokeWidth="2" className="st-led" style={d((r * 2 + c) * 0.17)} />
        </g>
      </g>,
    )
  }
  const pts: [number, number][] = [[46, -150], [100, -214], [166, -178], [224, -238], [294, -196], [318, -128]]
  const extra: [number, number, string][] = [[30, -250], [150, -262], [262, -120], [200, -106], [92, -100], [336, -262], [128, -40], [250, -30], [330, 30], [236, 60]].map(([x, y], i) => [x, y, [PINK, BLUE, ORANGE][i % 3]])
  const star = (r: number) => `M0 ${-r} L${r * 0.3} ${-r * 0.3} L${r} 0 L${r * 0.3} ${r * 0.3} L0 ${r} L${-r * 0.3} ${r * 0.3} L${-r} 0 L${-r * 0.3} ${-r * 0.3}Z`
  const up = beat >= 2
  return (
    <svg viewBox="0 0 360 300" className="st-svg st-clip">
      <Defs />
      <g className="st-tilt" style={{ transform: up ? 'translateY(300px)' : 'translateY(0px)' }}>
        {extra.map(([x, y, c], i) => (
          <g key={i} transform={`translate(${x} ${y})`}><path d={star(6)} fill={c} stroke={INK} strokeWidth="2" strokeLinejoin="round" className="st-twinkle" style={d(i * 0.4)} /></g>
        ))}
        {up && <polyline points={pts.map((p) => p.join(',')).join(' ')} fill="none" stroke={LIME} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" className="st-draw st-draw-long" pathLength={1} />}
        {pts.map(([x, y], i) => (
          <g key={i} transform={`translate(${x} ${y})`}>
            <path d={star(i % 2 ? 13 : 16)} fill={i % 3 === 1 ? PAPER : YELLOW} stroke={INK} strokeWidth="2.5" strokeLinejoin="round" className="st-twinkle" style={d(i * 0.3)} />
          </g>
        ))}
        {[0, 1, 2].map((i) => (
          <g key={i} className="st-pop" style={d(1.1 + i * 0.1)}>
            <g className="st-heat" style={d(i * 0.3)}>
              <path d={`M${50 + i * 52} 50 q-10 -8 0 -16 q10 -8 0 -16 q-8 -7 0 -14`} fill="none" stroke={INK} strokeWidth="8" strokeLinecap="round" />
              <path d={`M${50 + i * 52} 50 q-10 -8 0 -16 q10 -8 0 -16 q-8 -7 0 -14`} fill="none" stroke={i % 2 ? YELLOW : ORANGE} strokeWidth="4" strokeLinecap="round" />
            </g>
          </g>
        ))}
        {boxes}
        <Tag x={150} y={92} t="GPU GPU GPU" fill={YELLOW} rot={-7} delay={1.3} />
        <path d="M0 297 H360" stroke={PAPER} strokeWidth="3" strokeDasharray="2 9" strokeLinecap="round" opacity=".5" />
        <g transform="translate(246 196) scale(.86)">
          <g className="st-land" style={d(0.9)}><RowbotG wave={beat >= 1} /></g>
        </g>
        {beat === 1 && <Tag x={236} y={150} t="no GPU" fill={LIME} rot={6} delay={0.2} size={15} />}
      </g>
      {up && (
        <g>
          <g transform="rotate(-3 180 220)">
            <g className="st-slam" style={d(1.9)}>
              <text x="184" y="237" textAnchor="middle" className="st-display" fontSize={Math.min(58, 480 / NAME.length)} fill={PINK} stroke={INK} strokeWidth="6">{NAME}</text>
              <text x="178" y="231" textAnchor="middle" className="st-display" fontSize={Math.min(58, 480 / NAME.length)} fill={LIME} stroke={INK} strokeWidth="6">{NAME}</text>
            </g>
          </g>
          <g className="st-rise" style={d(2.6)}>
            <text x="180" y="272" textAnchor="middle" className="st-sub" fontSize="16" fill={PAPER}>{TAGLINE}</text>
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
const STEPS = SCRIPT.flatMap((bs, s) => bs.map((text, b) => ({ s, b, text })))

export function Story({ onDone }: { onDone: () => void }) {
  const [pos, setPos] = useState({ i: 0, n: 0 })
  const { i, n } = pos
  const setN = (v: number) => setPos((p) => ({ i: p.i, n: v }))
  const setI = (f: (v: number) => number) => setPos((p) => ({ i: f(p.i), n: 0 }))
  const reduced = useRef(typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)
  const step = STEPS[i]
  const text = step.text
  const typing = n < text.length
  const last = i === STEPS.length - 1

  const [opened, setOpened] = useState(reduced.current)
  useEffect(() => {
    const t = window.setTimeout(() => setOpened(true), 2700)
    return () => window.clearTimeout(t)
  }, [])

  useEffect(() => {
    if (!opened) return
    const t = STEPS[i]
    if (reduced.current) { setN(t.text.length); return }
    let k = 0
    let iv = 0
    const start = window.setTimeout(() => {
      iv = window.setInterval(() => {
        k++
        setN(k)
        if (k % 3 === 0) blip()
        if (k >= t.text.length) window.clearInterval(iv)
      }, 24)
    }, t.b === 0 ? (t.s === 0 ? 3500 : 900) : 380)
    return () => { window.clearTimeout(start); window.clearInterval(iv) }
  }, [i, opened])

  const stateRef = useRef({ typing, last, opened })
  stateRef.current = { typing, last, opened }

  const advance = useCallback(() => {
    wake()
    const s = stateRef.current
    if (!s.opened) { setOpened(true); return }
    if (s.typing) { setN(1e6); return }
    if (!s.last) { click(); setI((v) => v + 1) }
  }, [])

  const finish = useCallback(() => { wake(); click(); onDone() }, [onDone])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === ' ' || e.key === 'ArrowRight' || e.key === 'Enter') {
        if ((e.target as HTMLElement)?.tagName === 'BUTTON') return
        e.preventDefault()
        advance()
      } else if (e.key === 'ArrowLeft') setI((v) => Math.max(0, v - 1))
      else if (e.key === 'Escape') finish()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [advance, finish])

  const Scene = SCENES[step.s]
  const shown = Math.min(n, text.length)
  return (
    <div className="st-root" onClick={advance} role="dialog" aria-label={`${NAME_T} story intro`}>
      <div className="st-sky" aria-hidden="true" />
      <header className="st-top">
        <div className="st-dotsbar" aria-label={`Scene ${step.s + 1} of ${SCRIPT.length}`}>
          {SCRIPT.map((_, k) => <span key={k} className={k === step.s ? 'st-dot on' : k < step.s ? 'st-dot done' : 'st-dot'} />)}
        </div>
        <span className="st-brand">{NAME}</span>
        <button className="st-skip" onClick={(e) => { e.stopPropagation(); finish() }}>Skip</button>
      </header>
      {!opened ? (
        <main className="st-main st-open"><div className="st-credit0">A POSTGRES PRODUCTION</div></main>
      ) : (
      <main className="st-main">
        <div className="st-stage" key={`s${step.s}`}><div className="st-cam"><Scene beat={step.b} /></div></div>
        <div className="st-talkrow">
          <svg viewBox="-8 -4 118 120" className="st-bit" aria-label={`${NAME_T}, a robot whose body is a database table`}>
            <g className="st-bob"><RowbotG talking={typing} /></g>
          </svg>
          <div className="st-bubble" key={`t${i}`}>
            <p aria-label={text}>
              <span>{text.slice(0, shown)}</span><span className={typing ? 'st-caret' : 'st-caret idle'} aria-hidden="true" />
              <span className="st-ghost" aria-hidden="true">{text.slice(shown)}</span>
            </p>
          </div>
        </div>
      </main>
      )}
      <div className="st-grain" aria-hidden="true" />
      <footer className="st-foot">
        {!opened ? null : last ? (
          <button key="go" className="st-go" onClick={(e) => { e.stopPropagation(); finish() }}>Wake {NAME_T}</button>
        ) : (
          <span className={typing ? 'st-hint' : 'st-hint show'}>tap to continue <b>&#9654;</b></span>
        )}
      </footer>
    </div>
  )
}
