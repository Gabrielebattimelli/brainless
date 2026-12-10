// Seven-second cold open. Plays by itself, hard cuts, tap anywhere to skip.
import { useEffect, useRef, useState } from 'react'
import './opener.css'

type Scene = { bg: 'ink' | 'grad' | 'paper'; ms: number; big?: string; words?: string; table?: boolean; title?: boolean }

const SCENES: Scene[] = [
  { bg: 'ink', ms: 900, big: '1948' },
  { bg: 'grad', ms: 1350, words: 'A man makes a book talk.' },
  { bg: 'paper', ms: 1500, table: true },
  { bg: 'ink', ms: 650, big: 'NO GPU.' },
  { bg: 'grad', ms: 650, big: 'NO BRAIN.' },
  { bg: 'paper', ms: 900, big: 'JUST ROWS.' },
  { bg: 'ink', ms: 1500, title: true },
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
              <span key={k} style={{ animationDelay: `${k * 120}ms` }}>{w}</span>
            ))}
          </h1>
        )}
        {s.table && (
          <div className="op-table">
            <p className="op-cap">He counts which word follows which</p>
            {ROWS.map((r, k) => (
              <div className={`op-row${k === 0 ? ' hot' : ''}`} key={k} style={{ animationDelay: `${150 + k * 170}ms` }}>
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
            <p>An AI that is just a database table. Teach it.</p>
          </div>
        )}
      </div>
      <div className="op-bar"><span style={{ width: `${((i + 1) / SCENES.length) * 100}%` }} /></div>
      <span className="op-skip">Tap to skip</span>
    </div>
  )
}
