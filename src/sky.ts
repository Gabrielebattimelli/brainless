// The sky: every word the model knows is an inked comic star. The rows
// ("after A came B") stay invisible until the model speaks; then the sentence
// is drawn as a constellation, star to star. Imperative SVG, no React.
import './sky.css'
import {
  forceCollide,
  forceLink,
  forceManyBody,
  forceSimulation,
  forceX,
  forceY,
  type SimulationNodeDatum,
} from 'd3-force'
import type { Row } from './supabase'

const NS = 'http://www.w3.org/2000/svg'
const MAX_NODES = 260
const TOP = 290
const BOTTOM = 150

type Node = SimulationNodeDatum & {
  id: string
  count: number
  r: number
  lw: number // half label width, world units
  fs: number
  tier: number
  g: SVGGElement
  size: SVGGElement
  label: SVGTextElement
}
type Link = { source: Node; target: Node; n: number; drawn: boolean }
type Seg = { a: Node; b: Node; g: SVGGElement; paths: SVGPathElement[] }

function el<K extends keyof SVGElementTagNameMap>(tag: K, attrs: Record<string, string | number> = {}) {
  const e = document.createElementNS(NS, tag)
  for (const k in attrs) e.setAttribute(k, String(attrs[k]))
  return e
}

/** Static print decoration: sharp gradient blocks and one hatched block, as one cached image. */
function backdrop(w: number, h: number) {
  const tall = w < h
  let s = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">`
  s += '<defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f2564b"/><stop offset=".5" stop-color="#e26a9f"/><stop offset="1" stop-color="#c8a0f5"/></linearGradient></defs>'
  const R = (x: number, y: number, rw: number, rh: number, fill = 'url(#g)') =>
    `<rect x="${x.toFixed(0)}" y="${y.toFixed(0)}" width="${rw.toFixed(0)}" height="${rh.toFixed(0)}" fill="${fill}"/>`
  s += '<g opacity=".16">'
  if (tall) {
    s += R(w * 0.86, h * 0.4, w * 0.2, h * 0.2)
    s += R(-w * 0.1, h * 0.72, w * 0.3, h * 0.07)
    s += R(w * 0.06, h * 0.4, w * 0.14, h * 0.05, '#7fc4e0')
  } else {
    s += R(w * 0.9, h * 0.36, w * 0.12, h * 0.4)
    s += R(-w * 0.03, h * 0.66, w * 0.16, h * 0.16)
    s += R(w * 0.2, h * 0.37, w * 0.05, h * 0.08, '#7fc4e0')
  }
  s += '</g>'
  // hatching
  const hx = tall ? -w * 0.02 : w * 0.8, hy = tall ? h * 0.52 : h * 0.7, hw = tall ? w * 0.2 : w * 0.08, hh = tall ? h * 0.06 : h * 0.1
  s += '<g stroke="#2b2b30" stroke-width="1" opacity=".16">'
  for (let y = 0; y <= hh; y += 7) s += `<path d="M${hx.toFixed(0)} ${(hy + y).toFixed(1)}h${hw.toFixed(0)}"/>`
  return s + '</g></svg>'
}

export function createSky(svg: SVGSVGElement, onBirth: (word: string) => void) {
  const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false
  svg.innerHTML = ''
  svg.classList.add('sky-root')

  let bgUrl = ''
  function paintBackdrop() {
    const w = svg.clientWidth || window.innerWidth
    const h = svg.clientHeight || window.innerHeight
    if (bgUrl) URL.revokeObjectURL(bgUrl)
    bgUrl = URL.createObjectURL(new Blob([backdrop(w, h)], { type: 'image/svg+xml' }))
    svg.style.backgroundImage = `url("${bgUrl}")`
  }
  paintBackdrop()
  let resizeT = 0
  const onResize = () => {
    clearTimeout(resizeT)
    resizeT = window.setTimeout(() => {
      paintBackdrop()
      shape()
      sim.alpha(0.3).restart()
    }, 250)
  }
  window.addEventListener('resize', onResize)

  // A few slow twinklers, fixed to the screen.
  const gTw = el('g')
  for (let i = 0; i < 10; i++) {
    const c = el('circle', { cx: `${4 + Math.random() * 92}%`, cy: `${3 + Math.random() * 94}%`, r: (0.7 + Math.random() * 0.6).toFixed(2), class: 'sky-tw' })
    c.style.animationDelay = `${(-Math.random() * 6).toFixed(2)}s`
    c.style.animationDuration = `${(4 + Math.random() * 4).toFixed(2)}s`
    gTw.appendChild(c)
  }
  svg.appendChild(gTw)

  const view = el('g')
  const gLines = el('g')
  const gNodes = el('g')
  view.append(gLines, gNodes)
  svg.appendChild(view)

  const nodes = new Map<string, Node>()
  const links = new Map<string, Link>()
  let nodeArr: Node[] = []
  let linkArr: Link[] = []
  let active: Node | null = null
  let last: Node | null = null // previous star of the current sentence
  let lit: Node[] = []
  let segs: Seg[] = [] // lines that follow their stars
  let sentence: Seg[] = []
  let dirty = true
  const cam = { k: 0.5, x: 0, y: 0, ready: false }
  const focus = { x: 0, y: 0 }

  const compact = window.innerWidth < 640
  svg.classList.toggle('sky-compact', compact)
  const sim = forceSimulation<Node>([])
    .force('link', forceLink<Node, Link>([]).distance(105).strength(0.05))
    .force('charge', forceManyBody<Node>().strength(compact ? -70 : -160).distanceMax(700))
    .force('collide', forceCollide<Node>((d) => (compact ? Math.max(d.r + 13, d.tier >= 1 ? d.lw + 5 : 0) : Math.max(d.r + 22, d.lw + 10))).strength(0.9).iterations(2))
    .force('x', forceX<Node>(0))
    .force('y', forceY<Node>(0))
    .alphaDecay(0.02)
    .on('tick', () => {
      dirty = true
    })

  /** Spread the sky to the shape of the free area between header and input. */
  function shape() {
    const w = svg.clientWidth || window.innerWidth
    const h = svg.clientHeight || window.innerHeight
    const aspect = Math.max(0.45, Math.min(3.2, w / Math.max(160, h - TOP - BOTTOM)))
    const a = Math.sqrt(aspect)
    ;(sim.force('x') as ReturnType<typeof forceX<Node>>).strength(0.05 / a / a)
    ;(sim.force('y') as ReturnType<typeof forceY<Node>>).strength(0.05 * a * a)
  }
  shape()

  function makeNode(word: string, near?: Node): Node | null {
    if (nodes.size >= MAX_NODES) return null
    const g = el('g', { class: 'sky-star' })
    const size = el('g', { class: 'sky-size' })
    const anim = el('g', { class: 'sky-anim' })
    anim.append(
      el('circle', { r: 10, class: 'sky-ring' }),
      el('path', { d: 'M0 -24L4 -4L24 0L4 4L0 24L-4 4L-24 0L-4 -4Z', class: 'sky-spark' }),
      el('circle', { r: 10, class: 'sky-core' }),
    )
    size.appendChild(anim)
    const label = el('text', { class: 'sky-word', 'text-anchor': 'middle' })
    label.textContent = word
    g.append(size, label)
    gNodes.appendChild(g)
    const a = Math.random() * Math.PI * 2
    const d = near ? 50 : 60 + Math.random() * 240
    const node: Node = {
      id: word, count: 0, r: 10, lw: 20, fs: 10, tier: -1, g, size, label,
      x: (near?.x ?? 0) + Math.cos(a) * d,
      y: (near?.y ?? 0) + Math.sin(a) * d,
    }
    nodes.set(word, node)
    return node
  }

  function resize(node: Node) {
    const c = node.count
    node.r = Math.min(6, 2.2 + 0.8 * Math.sqrt(c))
    const tier = c <= 1 ? 0 : c <= 3 ? 1 : c <= 8 ? 2 : 3
    node.fs = [11, 11.5, 12, 13][tier]
    node.lw = node.id.length * node.fs * 0.29 + 3
    if (tier !== node.tier) {
      if (node.tier >= 0) node.g.classList.remove(`sky-t${node.tier}`)
      node.g.classList.add(`sky-t${tier}`)
      node.tier = tier
      node.label.style.fontSize = `${node.fs}px`
    }
    node.size.setAttribute('transform', `scale(${(node.r / 10).toFixed(3)})`)
    node.label.setAttribute('y', (node.r + node.fs + 4).toFixed(1))
  }

  const real = (w: string) => w !== '^' && w !== '$'

  /** Apply one row of the model. Returns true if a new star was born. */
  function upsert(row: Row, live: boolean): boolean {
    if (row.ord !== 1) return false
    const key = `${row.ctx}\u0000${row.nxt}`
    const old = links.get(key)
    const delta = row.n - (old?.n ?? 0)
    let born = false
    const get = (w: string, near?: Node) => {
      let n = nodes.get(w)
      if (!n) {
        n = makeNode(w, near) ?? undefined
        if (n) {
          born = true
          if (live) {
            const nn = n
            nn.g.classList.add('sky-born')
            setTimeout(() => nn.g.classList.remove('sky-born'), 1300)
            onBirth(w)
          }
        }
      }
      return n
    }
    const a = real(row.ctx) ? get(row.ctx) : undefined
    const b = real(row.nxt) ? get(row.nxt, a) : undefined
    if (b) {
      b.count += Math.max(delta, 0)
      resize(b)
    }
    if (a && a.tier < 0) resize(a)
    if (old) old.n = row.n
    else if (a && b) links.set(key, { source: a, target: b, n: row.n, drawn: a !== b })
    // start/end marker rows (or rows past the cap): remembered so deltas stay right
    else links.set(key, { source: (a ?? b)!, target: (b ?? a)!, n: row.n, drawn: false })
    return born
  }

  function refresh(alpha: number) {
    nodeArr = [...nodes.values()]
    linkArr = [...links.values()].filter((l) => l.drawn)
    sim.nodes(nodeArr)
    ;(sim.force('link') as ReturnType<typeof forceLink<Node, Link>>).links(linkArr)
    sim.alpha(alpha).restart()
  }

  function segment(a: Node, b: Node, lime: boolean): Seg {
    const g = el('g', { class: lime ? 'sky-line sky-lime' : 'sky-line' })
    const paths = ['sky-l-core'].map((c) => el('path', { class: c, pathLength: 1 }))
    g.append(...paths)
    const s = { a, b, g, paths }
    place(s)
    gLines.appendChild(g)
    segs.push(s)
    return s
  }
  function place(s: Seg) {
    const d = `M${s.a.x!.toFixed(1)} ${s.a.y!.toFixed(1)}L${s.b.x!.toFixed(1)} ${s.b.y!.toFixed(1)}`
    for (const p of s.paths) p.setAttribute('d', d)
  }
  function fade(list: Seg[], after = 0) {
    setTimeout(() => {
      for (const s of list) s.g.classList.add('sky-fade')
      setTimeout(() => {
        for (const s of list) s.g.remove()
        segs = segs.filter((s) => !list.includes(s))
      }, 1600)
    }, after)
  }

  // Camera: the whole sky when idle, a close-up that follows the voice when speaking.
  let raf = 0
  let prevT = 0
  let hide = -1
  function frame(t: number) {
    raf = requestAnimationFrame(frame)
    const dt = Math.min(64, t - prevT || 16)
    prevT = t
    if (dirty) {
      dirty = false
      for (const n of nodeArr) n.g.setAttribute('transform', `translate(${n.x!.toFixed(1)},${n.y!.toFixed(1)})`)
      for (const s of segs) place(s)
    }
    const w = svg.clientWidth
    const h = svg.clientHeight
    if (!nodeArr.length || !w || !h) return
    let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity
    for (const n of nodeArr) {
      const x = n.x!, y = n.y!
      const hw = Math.max(n.r, n.lw * 0.8)
      if (x - hw < x0) x0 = x - hw
      if (x + hw > x1) x1 = x + hw
      if (y - n.r < y0) y0 = y - n.r
      if (y + n.r + n.fs + 4 > y1) y1 = y + n.r + n.fs + 4
    }
    const availH = Math.max(140, h - TOP - BOTTOM)
    const k = Math.min(1.25, (w - 40) / (x1 - x0 + 16), availH / (y1 - y0 + 16))
    const cy = TOP + availH / 2
    let kT = k, xT = w / 2 - ((x0 + x1) / 2) * k, yT = cy - ((y0 + y1) / 2) * k
    if (active && !reduce) {
      kT = Math.min(Math.max(k * 1.25, w < 640 ? 1.5 : 1.8), Math.max(1.9, k * 1.25))
      // lean a little toward the star we came from, so the line stays in frame
      const fx = last ? (active.x! + last.x!) / 2 : active.x!
      const fy = last ? (active.y! + last.y!) / 2 : active.y!
      if (last) {
        // zoom out just enough that both ends of the line fit in the free area
        const fit = Math.min((w - (w < 640 ? 90 : 220)) / (Math.abs(active.x! - last.x!) + 1), (availH - 90) / (Math.abs(active.y! - last.y!) + 1))
        kT = Math.max(k, Math.min(kT, fit))
      }
      focus.x += (fx - focus.x) * (1 - Math.exp(-dt / 260))
      focus.y += (fy - focus.y) * (1 - Math.exp(-dt / 260))
      xT = w / 2 - focus.x * kT
      yT = cy - focus.y * kT
    } else {
      focus.x = (w / 2 - cam.x) / cam.k
      focus.y = (cy - cam.y) / cam.k
    }
    if (!cam.ready) {
      cam.ready = true
      cam.k = kT * 0.8; cam.x = w / 2 - ((x0 + x1) / 2) * cam.k; cam.y = cy - ((y0 + y1) / 2) * cam.k
    }
    // Zoom in log space around the point under the middle of the free area.
    const e = 1 - Math.exp(-dt / (active ? 520 : 620))
    const k2 = Math.exp(Math.log(cam.k) + (Math.log(kT) - Math.log(cam.k)) * e)
    const wx = (w / 2 - cam.x) / cam.k, wy = (cy - cam.y) / cam.k
    const twx = (w / 2 - xT) / kT, twy = (cy - yT) / kT
    const nx = wx + (twx - wx) * e, ny = wy + (twy - wy) * e
    cam.k = k2
    cam.x = w / 2 - nx * k2
    cam.y = cy - ny * k2
    view.setAttribute('transform', `translate(${cam.x.toFixed(2)},${cam.y.toFixed(2)}) scale(${cam.k.toFixed(4)})`)
    // Constellation lines keep a constant 1.5px on screen (non-scaling-stroke breaks the dash drawing).
    gLines.setAttribute('stroke-width', (1.5 / cam.k).toFixed(3))
    // Small labels drop out when they would be too tiny to read.
    const lvl = cam.k < 0.34 ? 3 : cam.k < 0.46 ? 2 : cam.k < 0.6 ? 1 : 0
    if (lvl !== hide) {
      hide = lvl
      svg.classList.toggle('sky-hide0', lvl >= 1)
      svg.classList.toggle('sky-hide1', lvl >= 2)
      svg.classList.toggle('sky-hide2', lvl >= 3)
    }
  }
  raf = requestAnimationFrame(frame)

  return {
    load(rows: Row[]) {
      for (const r of rows) upsert(r, false)
      refresh(1)
      // settle most of the layout up front so the sky does not open as a knot
      sim.stop()
      for (let i = 0; i < 140; i++) sim.tick()
      dirty = true
      sim.restart()
    },
    add(row: Row) {
      const born = upsert(row, true)
      refresh(born ? 0.4 : 0.08)
    },
    /** Draw the constellation: a line shoots from the last spoken star to this one. */
    setActive(word: string | null) {
      active?.g.classList.remove('sky-active')
      if (word === null) {
        active = null
        last = null
        svg.classList.remove('sky-speaking')
        for (const n of lit) n.g.classList.remove('sky-lit')
        lit = []
        fade(sentence)
        sentence = []
        return
      }
      const next = nodes.get(word) ?? null
      if (!next) return // a word past the cap: keep the camera where it is
      const from = active ?? last
      if (active) last = active
      active = next
      svg.classList.add('sky-speaking')
      void next.g.getBoundingClientRect() // restart the hit animation on a repeat
      next.g.classList.add('sky-active', 'sky-lit')
      if (!lit.includes(next)) lit.push(next)
      gNodes.appendChild(next.g)
      if (from && from !== next) sentence.push(segment(from, next, false))
    },
    flash(words: string[]) {
      const made: Seg[] = []
      let prev: Node | null = null
      for (const w of words) {
        const n = nodes.get(w)
        if (!n) {
          prev = null
          continue
        }
        n.g.classList.remove('sky-taught')
        void n.g.getBoundingClientRect()
        n.g.classList.add('sky-taught')
        setTimeout(() => n.g.classList.remove('sky-taught'), 2600)
        if (prev && prev !== n) made.push(segment(prev, n, true))
        prev = n
      }
      fade(made, 1100)
    },
    count: () => nodes.size,
    destroy() {
      sim.stop()
      cancelAnimationFrame(raf)
      clearTimeout(resizeT)
      window.removeEventListener('resize', onResize)
      if (bgUrl) URL.revokeObjectURL(bgUrl)
      svg.style.backgroundImage = ''
      svg.classList.remove('sky-root', 'sky-compact', 'sky-speaking', 'sky-hide0', 'sky-hide1', 'sky-hide2')
      svg.innerHTML = ''
    },
  }
}

export type Sky = ReturnType<typeof createSky>
