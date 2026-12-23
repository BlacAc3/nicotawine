import { BufferAttribute, BufferGeometry, CustomBlending, DoubleSide, DynamicDrawUsage, MaxEquation, Mesh, OneFactor, ShaderMaterial } from 'three'
import { glassPoints } from './shapes.js'

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a + (b - a) * t
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t) }
const G = 800, NODES = 1400, STEP = 0.1, GAP = 0.4
export const LANES = 13 // places around the rim where spilt wine can run

// The outside of a glass from the rim down to the edge of the foot, in even steps.
function path(spec) {
  const pts = glassPoints(spec), line = []
  for (const p of pts) if (p.y > 0.1 && (!line.length || p.y > line.at(-1).y || p.x < line.at(-1).x)) line.push(p)
  line.reverse()
  const out = []
  let i = 0, from = 0
  for (let s = 0; ; s += STEP) {
    let a = line[i], b = line[i + 1], l = Math.hypot(b.x - a.x, b.y - a.y)
    while (s > from + l) { from += l; if (++i > line.length - 2) return out; a = line[i]; b = line[i + 1]; l = Math.hypot(b.x - a.x, b.y - a.y) }
    const f = (s - from) / l, dr = (b.x - a.x) / l, dy = (b.y - a.y) / l
    out.push({ r: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f, dr, dy })
  }
}

// Wine running down the outside of the glass. Like the stream, it is one body made of slices, but
// each slice slides along the wall: it speeds up where the wall is steep, creeps round to the low
// side of a glass that leans, wraps the stem, and leaves at the foot, or drips where the glass overhangs.
export class Runs {
  constructor(stage) {
    this.paths = new Map(); this.runs = []; this.fed = new Map(); this.t = 0; this.on = false; this.box = new Float32Array(6)
    const geo = (this.geo = new BufferGeometry()), idx = []
    for (let i = 0; i < NODES - 1; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2) }
    geo.setIndex(idx)
    this.p = new BufferAttribute(new Float32Array(NODES * 6), 3).setUsage(DynamicDrawUsage)
    this.k = new BufferAttribute(new Float32Array(NODES * 6), 3).setUsage(DynamicDrawUsage)
    geo.setAttribute('position', this.p).setAttribute('aK', this.k)
    this.mesh = new Mesh(geo, new ShaderMaterial({
      depthTest: false, depthWrite: false, transparent: true, side: DoubleSide,
      blending: CustomBlending, blendEquation: MaxEquation, blendSrc: OneFactor, blendDst: OneFactor,
      vertexShader: 'attribute vec3 aK; varying vec3 k; void main(){ k = aK; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }',
      // k: across, depth of wine, strength
      fragmentShader: `varying vec3 k;
        void main(){ float a = max(0., 1. - k.x * k.x); gl_FragColor = vec4(0., 0., 1.15 * (1. - exp(-2.6 * a * a)) * k.z, k.y * pow(a, .4) * k.z); }`,
    }))
    this.mesh.frustumCulled = false; this.mesh.visible = false; this.mesh.renderOrder = -1; stage.add(this.mesh)
  }
  dispose() { this.geo.dispose(); this.mesh.material.dispose() }
  use(spec) { if (!this.paths.has(spec)) this.paths.set(spec, path(spec)); this.path = this.paths.get(spec); this.H = spec.H }
  clear() { this.runs.length = 0; this.fed.clear(); this.on = false; this.mesh.visible = false }

  // `ml` joins the run called `key` during this frame, at distance `s` down the wall and angle `a`.
  feed(key, ml, dt, s, a, speed = 12, from) {
    let run = this.fed.get(key)
    const rate = ml / dt
    if (run && Math.abs(run.at.s - s) > 2.5) run = null
    if (!run) { this.runs.push((run = { list: [], flow: Math.min(rate, 6), seed: Math.random() * 40, ease: 0.7 + 0.75 * Math.random(), sheet: typeof key === 'number', at: { s, a } })); this.fed.set(key, run) }
    run.flow = mix(run.flow, rate, 1 - Math.exp(-9 * dt)); run.at = { s, a }; run.from = from; run.fresh = this.t
    run.list.push({ s, a, v: speed, w: 0, ml, flow: run.flow, fresh: true })
  }
  // Where on the wall is the point r from the axis at height y?
  where(y) { const P = this.path; let i = 0; while (i < P.length - 1 && P[i].y > y) i++; return i * STEP }

  // `drip(ml, x, y, z, u, v, w)`: wine that lets go of the glass. `foot(x, z, ml)`: wine on the table.
  step(dt, glass, drip, foot) {
    this.t += dt
    const P = this.path, end = (P.length - 1) * STEP, c = Math.cos(glass.tilt), sn = Math.sin(glass.tilt)
    for (const run of this.runs) {
      const { list } = run
      if (run.fresh < this.t - dt * 1.5) for (const [k, r] of this.fed) if (r === run) this.fed.delete(k)
      for (let i = list.length - 1; i >= 0; i--) {
        const q = list[i]
        if (q.fresh) { q.fresh = false; continue }
        const p = P[Math.min(P.length - 1, (q.s / STEP) | 0)], ca = Math.cos(q.a), sa = Math.sin(q.a)
        // Gravity along the wall and around it, in the frame of the glass.
        const down = G * (-sn * p.dr * ca - c * p.dy), round = G * sn * sa
        const drag = mix(36, 9, clamp(q.flow / 24)) * run.ease
        q.v += (down - drag * q.v) * dt; q.w += (round - drag * q.w) * dt
        q.v = clamp(q.v, 2.5, 130)
        q.s += q.v * dt; q.a += clamp((q.w / Math.max(0.5, p.r)) * dt, -0.2, 0.2)
        // On an overhang with nowhere lower to go it gathers and falls. So does wine at the edge of the foot.
        const off = q.s >= end, hang = down < 70 && p.dr < 0 && p.y > 1
        if (hang) q.hung = (q.hung || 0) + dt
        if (off || q.hung > 0.12) {
          const [x, y, z] = this.place(glass, p, q.a, 0.1)
          if (y < 0.5) foot(x, z, q.ml); else drip(q.ml, x, y, z)
          list.splice(i, 1)
        }
      }
    }
    this.runs = this.runs.filter((r) => r.list.length || r.fresh > this.t - 0.1)
  }
  place(glass, p, a, out) {
    const lx = (p.r - p.dy * out) * Math.cos(a), lz = (p.r - p.dy * out) * Math.sin(a), ly = p.y + p.dr * out, c = Math.cos(glass.tilt), s = Math.sin(glass.tilt)
    return [glass.x + lx * c - ly * s, glass.y + lx * s + ly * c, glass.z + lz]
  }

  // `level`: how high the wine inside stands, which hides what runs behind it.
  draw(glass, level, shrink) {
    const X = this.p.array, K = this.k.array, B = this.box.fill(1e9, 0, 3).fill(-1e9, 3), Pt = this.path
    let n = 0
    for (const run of this.runs) {
      const { list, seed, sheet } = run
      if (list.length < 2) continue
      const live = run.fresh > this.t - 0.05, nodes = [], head = list[0].s, tail = list.at(-1).s
      if (head - tail < 0.15) continue
      // Slices in order from the oldest, lowest one up. Faster than its neighbour, one may overtake: skip it.
      let last = null
      for (const q of list) {
        if (last && q.s >= last.s - 0.02) continue
        const m = last ? Math.max(1, Math.ceil((last.s - q.s) / GAP)) : 1
        for (let k = last ? 1 : m; k <= m; k++) {
          const f = k / m, g = last || q, s = mix(g.s, q.s, f), a = mix(g.a, q.a, f) + 0.07 * smooth(0, 5, s) * Math.sin(s * (0.22 + 0.2 * Math.sin(seed * 7) ** 2) + seed) + 0.02 * Math.sin(s * 0.9 + seed * 3), flow = mix(g.flow, q.flow, f), v = Math.max(14, mix(g.v, q.v, f))
          const x = s / STEP, i = Math.min(Pt.length - 2, x | 0), e = Math.min(1, x - i), A = Pt[i], C = Pt[i + 1], p = { r: mix(A.r, C.r, e), y: mix(A.y, C.y, e), dr: mix(A.dr, C.dr, e), dy: mix(A.dy, C.dy, e) }
          // A sheet is wide and thin. It breathes a little, swells at its front and thins out at its tail.
          const wave = 1 + 0.13 * Math.sin(s * 1.5 + seed - this.t * 5) + 0.08 * Math.sin(s * 3.7 + seed * 2 + this.t * 3)
          const thin = live ? 1 : smooth(0, 4.5, s - tail)
          let w = (0.17 + 0.135 * Math.sqrt(flow)) * wave * (1 + 0.3 * Math.exp(-(((head - s - 0.5) / 0.7) ** 2)))
          // At the rim neighbours are one sheet; further down it breaks into fingers of different lengths.
          if (sheet) w = Math.max(w, 1.2 * p.r * (6.283 / LANES) * 0.62 * (1 - smooth(0.8, 3.4 + 1.6 * Math.sin(seed), s)))
          w *= Math.sqrt(clamp((head - s) / (0.4 + w * 0.7))) * (live ? 1 : mix(0.2, 1, thin))
          const wrap = smooth(0.8, 1.6, w / p.r), d = Math.min(0.5, flow / (v * 1.5 * Math.max(0.2, Math.min(w, p.r * 1.6))) + 0.05)
          const sa = Math.sin(a), hold = { ...p, r: p.r * (1 - wrap) }, [px, py, pz] = this.place(glass, hold, a, mix(d * 0.5, 0, wrap))
          // Seen from the side a sheet is only as thick as the wine is deep.
          let wide = mix(Math.hypot(w * sa, d * 0.55 + 0.1), p.r + 0.1 + d * 0.3, wrap) * mix(0.12, 1, thin), show = 1
          if (sa < 0.15 && p.y > this.H * 0.4 && py < level) show = mix(smooth(-0.35, 0.1, sa), 1, wrap)
          nodes.push({ x: px, y: py, z: pz, w: wide * 1.3 * shrink * show, d, k: clamp(w * 9) * show })
        }
        last = q
      }
      if (run.from && live) { const e = nodes.at(-1), { x, y } = run.from; nodes.push({ ...e, x: mix(e.x, x, 0.6), y: Math.max(e.y, y) + 0.12 }, { ...e, x, y: Math.max(e.y, y) + 0.5, w: e.w * 0.7 }) }
      if (sheet && live && tail < 0.5) { const e = nodes.at(-1); const mid = glass.x - this.H * Math.sin(glass.tilt); for (const [t, up] of [[0.02, 0.2], [0.09, 0.28]]) nodes.push({ ...e, x: mix(e.x, mid, t), y: e.y + up }) }
      if (nodes.length < 2 || n + nodes.length + 2 > NODES) continue
      const put = (q, nx, ny, w, k) => {
        for (let e = 0; e < 2; e++) {
          const j = (n * 2 + e) * 3, o = e ? w : -w
          X[j] = q.x + nx * o; X[j + 1] = q.y + ny * o; X[j + 2] = q.z; K[j] = e ? 1 : -1; K[j + 1] = q.d; K[j + 2] = k
        }
        n++
      }
      let nx = 1, ny = 0
      nodes.forEach((q, i) => {
        const a = nodes[Math.max(0, i - 1)], b = nodes[Math.min(nodes.length - 1, i + 1)], l = Math.hypot(b.x - a.x, b.y - a.y)
        if (l > 0.02) { nx = -(b.y - a.y) / l; ny = (b.x - a.x) / l }
        if (!i && n) { const j = (n - 1) * 6; put({ x: X[j], y: X[j + 1], z: X[j + 2], d: 0 }, 0, 0, 0, 0); put(q, nx, ny, 0, 0) }
        put(q, nx, ny, q.w, q.k)
        B[0] = Math.min(B[0], q.x - 1); B[1] = Math.min(B[1], q.y - 1); B[2] = Math.min(B[2], q.z); B[3] = Math.max(B[3], q.x + 1); B[4] = Math.max(B[4], q.y + 1); B[5] = Math.max(B[5], q.z)
      })
      const j = (n - 1) * 6; put({ x: X[j], y: X[j + 1], z: X[j + 2], d: 0 }, 0, 0, 0, 0)
    }
    this.on = n > 1; this.mesh.visible = this.on
    if (!this.on) return
    this.p.clearUpdateRanges(); this.k.clearUpdateRanges(); this.p.addUpdateRange(0, n * 6); this.k.addUpdateRange(0, n * 6)
    this.p.needsUpdate = this.k.needsUpdate = true; this.geo.setDrawRange(0, (n - 1) * 6)
  }
}
