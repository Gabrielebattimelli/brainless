// Every sound is synthesized in the browser. No audio files.
let ctx: AudioContext | null = null
let muted = false

export function wake() {
  if (!ctx) ctx = new AudioContext()
  if (ctx.state === 'suspended') void ctx.resume()
}
export function setMuted(m: boolean) {
  muted = m
}

function note(freq: number, dur: number, type: OscillatorType, vol: number, when = 0, slideTo?: number) {
  if (!ctx || muted) return
  const t = ctx.currentTime + when
  const o = ctx.createOscillator()
  const g = ctx.createGain()
  o.type = type
  o.frequency.setValueAtTime(freq, t)
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur)
  g.gain.setValueAtTime(0.0001, t)
  g.gain.exponentialRampToValueAtTime(vol, t + 0.015)
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
  o.connect(g).connect(ctx.destination)
  o.start(t)
  o.stop(t + dur + 0.05)
}

// A spoken word: the more surprising the word, the higher the note.
const SCALE = [0, 3, 5, 7, 10, 12, 15, 17]
export function wordTone(bits: number) {
  const step = SCALE[Math.min(SCALE.length - 1, Math.round(bits))]
  note(196 * Math.pow(2, step / 12), 0.32, 'triangle', 0.09)
}
// A new eye opens.
export function birth() {
  note(660, 0.12, 'square', 0.035)
  note(990, 0.2, 'square', 0.035, 0.09)
}
// You taught it something.
export function teach() {
  note(180, 0.45, 'sawtooth', 0.05, 0, 900)
  note(1320, 0.25, 'sine', 0.06, 0.4)
}
export function click() {
  note(420, 0.07, 'square', 0.04)
}

// Story intro: a tiny typewriter blip and a sticker pop.
export function blip() {
  note(520 + Math.random() * 180, 0.045, 'square', 0.014)
}
export function pop() {
  note(300, 0.14, 'triangle', 0.06, 0, 820)
}
