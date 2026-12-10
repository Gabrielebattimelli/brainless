// Seven-second cold open. Plays by itself, hard cuts, tap anywhere to skip.
import { useEffect, useRef, useState } from 'react'
import './opener.css'

type Scene = { bg: 'ink' | 'grad' | 'paper'; ms: number; big?: string; words?: string; sub?: string; table?: boolean; title?: boolean }

const SCENES: Scene[] = [
  { bg: 'ink', ms: 1400, big: '1948' },
  { bg: 'grad', ms: 3000, words: 'A man makes a book talk.', sub: 'Claude Shannon picks a word, finds it on another page, and writes down the word that follows.' },
  { bg: 'paper', ms: 3400, table: true },
  { bg: 'ink', ms: 1100, big: 'NO GPU.' },
  { bg: 'grad', ms: 1100, big: 'NO BRAIN.' },
  { bg: 'paper', ms: 2400, big: 'JUST ROWS.', sub: 'This AI is that same table of counts, in a Supabase database.' },
  { bg: 'ink', ms: 3000, title: true },
]
const ROWS = [
  ['the', 'stars', '4'],
  ['the', 'dark', '2'],
  ['i have', 'no', '3'],
]

export function Opener({ onDone }: { onDone: () => void }) {
  const [i, setI] = useState(0)
  const [leaving, setLeaving] = useState(false)
  const done = useRef(false)

  const leave = () => {
    if (done.current) return
    done.current = true
    setLeaving(true)
    setTimeout(onDone, 520)
  }

  useEffect(() => {
    if (leaving) return
    const t = setTimeout(() => (i < SCENES.length - 1 ? setI(i + 1) : leave()), SCENES[i].ms)
    return () => clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [i, leaving])

  const s = SCENES[i]
  return (
    <div className={`op op-${s.bg}${leaving ? ' op-leave' : ''}`} onPointerDown={leave} role="presentation">
      <div className="op-flash" key={`f${i}`} />
      <div className="op-scene" key={i}>
        {s.big && (
          <h1 className="op-big">
            {s.big.split(' ').map((w, k) => (
              <span key={k} style={{ animationDelay: `${k * 110}ms` }}>{w}</span>
            ))}
          </h1>
        )}
        {s.words && (
          <h1 className="op-words">
            {s.words.split(' ').map((w, k) => (
              <span key={k} style={{ animationDelay: `${k * 200}ms` }}>{w}</span>
            ))}
          </h1>
        )}
        {s.sub && <p className="op-sub">{s.sub}</p>}
        {s.table && (
          <div className="op-table">
            <p className="op-cap">He counts which word follows which</p>
            <p className="op-head"><span>after</span><span>comes</span><span>times</span></p>
            {ROWS.map((r, k) => (
              <div className={`op-row${k === 0 ? ' hot' : ''}`} key={k} style={{ animationDelay: `${350 + k * 380}ms` }}>
                <span>{r[0]}</span>
                <i>&rarr;</i>
                <span>{r[1]}</span>
                <b>&times;{r[2]}</b>
              </div>
            ))}
          </div>
        )}
        {s.title && (
          <div className="op-title">
            <h1>Brainless</h1>
            <p>Type a sentence. It learns it. Then it talks.</p>
          </div>
        )}
      </div>
      <div className="op-bar"><span style={{ width: `${((i + 1) / SCENES.length) * 100}%` }} /></div>
      <span className="op-skip">Tap to skip</span>
    </div>
  )
}
