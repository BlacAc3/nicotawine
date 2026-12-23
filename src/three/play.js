import { Color, DoubleSide, Mesh, PlaneGeometry, ShaderMaterial, Vector3 } from 'three'
import { bottlePoints } from './shapes.js'
import { Fluid, Waves } from './fluid.js'
import { Froth } from './jet.js'
import { LANES } from './runs.js'

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v))
const mix = (a, b, t) => a + (b - a) * t
const RAD = Math.PI / 180
const LIP = 0.16 // how far inside the outer edge of the mouth the stream runs
export const REST = 58 * RAD
const MOST = 106 * RAD, GRAVITY = 981

// ---- How wine sits in a tilted bottle -------------------------------------------------------
// The bottle is cut into discs. For any tilt we can then find the height of a level surface that
// holds the wine that is left, so a fuller bottle pours sooner, as a real one does.
function tiltTable(spec) {
  const pts = []
  for (const p of bottlePoints(spec)) if (p.x > 0.5 && (!pts.length || p.y > pts.at(-1).y)) pts.push(p)
  const N = 40, dy = spec.H / N, R = []
  for (let i = 0; i < N; i++) {
    const y = (i + 0.5) * dy
    let j = 0
    while (j < pts.length - 2 && pts[j + 1].y < y) j++
    const a = pts[j], b = pts[j + 1]
    R.push(Math.max(0.4, a.x + (b.x - a.x) * clamp((y - a.y) / (b.y - a.y || 1)) - 0.25))
  }
  const volume = (L, sin, cos) => {
    let v = 0
    for (let i = 0; i < N; i++) {
      const r = R[i], d = clamp((L - (i + 0.5) * dy * cos) / (sin * r), -1, 1)
      v += r * r * (Math.acos(-d) + d * Math.sqrt(1 - d * d))
    }
    return v * dy
  }
  const full = volume(spec.fills[0], 0.04, 1)
  return {
    level(fraction, th) {
      const sin = Math.max(0.04, Math.sin(th)), cos = Math.cos(th), want = full * fraction
      let lo = Math.min(0, spec.H * cos) - 5, hi = Math.max(0, spec.H * cos) + 5
      for (let i = 0; i < 16; i++) { const m = (lo + hi) / 2; volume(m, sin, cos) < want ? (lo = m) : (hi = m) }
      return (lo + hi) / 2
    },
    lip: (th) => spec.H * Math.cos(th) - (spec.neck - 0.3) * Math.sin(th),
  }
}

// ---- Wine on the outside of things ----------------------------------------------------------
const vertex = 'varying vec3 vL, vN, vV; void main(){ vL = position; vec4 p = modelViewMatrix * vec4(position, 1.); vN = normalMatrix * normal; vV = -p.xyz; gl_Position = projectionMatrix * p; }'
// Wine is clear, so it tints and bends what is behind it instead of painting over it. `wash` turns
// a transmittance into a premultiplied colour that multiplies the wine, glass or paper underneath.
const common = `varying vec3 vL, vN, vV; uniform vec3 uBack, uWine; uniform float uAlpha;
  float ripple(float a){ return .5 + .2 * sin(a * 3. + 1.7) + .175 * sin(a * 7. + .4) + .125 * sin(a * 17. + 2.1); }
  float seed(float i){ return fract(sin(i * 12.9898 + 4.1) * 43758.5453); }
  float shine(vec3 n, vec3 l, float k){ return pow(max(dot(n, normalize(normalize(vV) + normalize(l))), 0.), k); }
  vec3 deep(vec3 w){ return vec3(w.r, w.g, max(w.b, w.g * .82)); } // garnet, not magenta, when thin
  vec4 wash(vec3 T, float on, float hot){
    vec3 base = pow(uBack, vec3(1. / 2.2)) * .9, c = base * pow(clamp(T, 0., 1.), vec3(1. / 2.2));
    vec3 t = mix(vec3(1.), c / base, on);
    float a = 1. - min(t.r, min(t.g, t.b));
    vec4 o = vec4(max(vec3(0.), base * (t - 1. + a)), a);
    hot = clamp(hot * on, 0., 1.);
    return mix(o, vec4(1.), hot);
  }`

const coat = (back, frag, extra, side = DoubleSide) => new ShaderMaterial({
  transparent: true, premultipliedAlpha: true, depthWrite: false, side, vertexShader: vertex,
  uniforms: { uBack: { value: back }, uWine: { value: new Vector3() }, uAlpha: { value: 0 }, ...extra },
  fragmentShader: common + frag,
})

// The pool on the table: round pools that melt together, with a raised edge that catches the light.
const POOLS = 16
function makePuddle(back) {
  const m = new Mesh(new PlaneGeometry(64, 44), coat(back, `
    uniform vec3 uP[${POOLS}]; uniform float uSweep;
    void main(){
      vec2 p = vec2(vL.x, -vL.y), g = vec2(0.);
      p += .22 * vec2(sin(p.y * 1.3 + 1.), sin(p.x * 1.1)) + .1 * vec2(sin(p.y * 3.1), sin(p.x * 2.7 + 2.));
      float f = 0.;
      for (int i = 0; i < ${POOLS}; i++) { vec2 d = p - uP[i].xy; float q = dot(d, d) + .02, r = uP[i].z * uP[i].z; f += r * r / (q * q); g -= 4. * r * r * d / (q * q * q); }
      float fw = max(fwidth(f), .01), on = smoothstep(1. - fw, 1. + fw, f);
      // The cloth: everything behind the sweep is dry, with a few streaks at its edge.
      on *= smoothstep(0., 1.6, p.x - uSweep + .9 * sin(p.y * 2.3) + .5 * sin(p.y * 6.1));
      if (on < .01) discard;
      float inside = max(0., f - 1.) / max(length(g), .001), edge = 1. - smoothstep(0., .75, inside);
      vec3 N = normalize(vec3(-g.x, 0., -g.y) / max(length(g), .001) * edge * .95 + vec3(0., 1., 0.));
      float hot = pow(max(dot(N, normalize(vec3(-.35, .72, -.6))), 0.), 22.) * edge * .75 + .16 * smoothstep(1.6, 4., f) * smoothstep(1.1, .2, abs(p.y + 1.6 + .25 * sin(p.x * .9)));
      float deepness = 2.2 + 4.6 * smoothstep(0., 1.5, inside); // thin at the lip, nearly black where it is deep
      vec3 T = exp(-deep(uWine) * deepness) * (1. - .22 * edge);
      gl_FragColor = wash(T, on * uAlpha, hot);
    }`, { uSweep: { value: -40 }, uP: { value: Array.from({ length: POOLS }, () => new Vector3(0, 0, 0)) } }))
  m.rotation.x = -Math.PI / 2; m.position.y = 0.035; m.renderOrder = 0; m.visible = false
  return m
}

// ---- The toy itself -------------------------------------------------------------------------
// Holds the wine in the bottle, in the glass and on the table, and moves it about.
export class Play {
  constructor(scene, back, reduced) {
    this.back = back; this.reduced = reduced
    this.puddle = makePuddle(back); scene.add(this.puddle)
    this.waves = new Waves(); this.froth = new Froth(new Color()); this.fluid = new Fluid(scene, new Color(0.86, 0.83, 0.8), matchMedia('(pointer: coarse)').matches ? 900 : 1500)
    this.fluid.spare = (ml, kind) => (kind ? this.toTable(this.at + (Math.random() - 0.5) * 4, 1, ml) : this.toGlass(ml))
    this.queue = []; this.tables = new Map()
    this.th = REST; this.thV = 0; this.aim = REST; this.bs = 0; this.bv = 0
    this.gx = this.gz = this.vx = this.vz = 0; this.tx = this.tz = 0; this.tilt = 0
    this.sx = this.sz = this.wx = this.wz = 0
    this.tapT = 0; this.ml = 0; this.left = 1; this.flow = 0; this.spilt = 0; this.pool = 0
    this.slot = 1; this.fade = 1
    this.held = null; this.used = { bottle: false, glass: false }; this.nudges = 0; this.idle = 0; this.motion = 0; this.shove = 0
    this.swell = 8; this.burst = false; this.out = 0; this.bulge = 0; this.clock = 0; this.shape = { sx: 0, sz: 0 }; this.climb = { x: 1, z: 0, h: 0 }; this.exit = 30
  }

  // A fresh bottle and glass. `auto` pours a proper measure by itself first.
  serve(b, g, auto) {
    this.b = b; this.g = g; this.cap = g.table.volume * 0.997; this.area = Math.PI * g.table.at(g.spec.H) ** 2
    this.size = Math.max(750, this.cap * 1.75)
    if (!this.tables.has(b.spec)) this.tables.set(b.spec, tiltTable(b.spec))
    this.bt = this.tables.get(b.spec)
    const s = g.style, measure = s.pour
    this.auto = auto && !this.reduced ? 0.0001 : 0
    this.ml = this.auto ? 0 : measure; this.left = this.auto ? 1 : 1 - measure / this.size
    this.flow = 0; this.aim = REST; this.held = null
    g.film.userData.clear(); this.wipe(true); this.waves.calm(); this.fluid.use(g.spec, s.sigma); this.fluid.inner = g.table.at; this.swell = this.area * 0.34; g.group.add(this.froth.mesh)
    this.froth.u.uTint.value.setRGB(...s.sigma.map((k) => 0.25 + 0.75 * Math.exp(-k * 0.5)))
    for (const m of [this.puddle, g.film]) m.material.uniforms.uWine.value.fromArray(s.sigma)
  }
  wipe(now) { this.wiping = true; if (now) { this.fade = 0; this.clear() } }
  clear() {
    this.wiping = false; this.fade = 1; this.spilt = 0; this.pool = 0; this.queue.length = 0; this.slot = 1; this.burst = false; this.climb.h = 0; this.lanes = null
    this.fluid.clear(); this.froth.clear()
    this.puddle.material.uniforms.uP.value.forEach((p) => p.set(0, 0, 0))
  }

  // ---- Hands ----
  grab(what) { this.held = what; this.used[what] = true; this.auto = 0; this.tapT = 0; if (what === 'bottle') this.aim = this.th }
  swing(by) { this.aim = clamp(this.aim + by, 26 * RAD, MOST) }
  pull(x, z) { this.tx = 6.5 * Math.tanh(x / 6.5); this.tz = 2.6 * Math.tanh(z / 2.6) }
  drop() { if (this.held === 'bottle') this.aim = REST; this.held = null; this.tx = this.tz = 0 }
  tapBottle() { this.used.bottle = true; this.auto = 0; this.aim = REST; this.tapT = 1.5 }
  jolt(v = 95) { this.used.glass = true; this.kicks = [v, -1.5 * v, 1.5 * v, -v]; this.kickT = 0 }

  splat(x, z, ml) {
    const P = this.puddle.material.uniforms.uP.value, r = Math.sqrt(ml / 1.1)
    // Join a nearby pool, or start a new one.
    let best = P[0], d = 1e9
    for (let i = 1; i < POOLS; i++) if (P[i].z > 0) { const q = Math.hypot(P[i].x - x, P[i].y - z); if (q < d) { d = q; best = P[i] } }
    if (d < best.z + 0.5) best.z = Math.min(3.4, Math.hypot(best.z, r))
    else { P[this.slot].set(x, z, Math.max(0.22, r)); this.slot = (this.slot % (POOLS - 1)) + 1 }
  }
  step(dt, { hero, story, slideA, time }) {
    const { g, b } = this, table = g.table, H = g.spec.H, damp = (k) => 1 - Math.exp(-k * dt)

    // Invitations: a small nod from the bottle, then the glass, until each has been tried.
    if (hero && !this.auto && !this.held && !this.reduced && !slideA) this.idle += dt; else if (!hero || this.held) this.idle = 0
    let nod = 0
    if (this.nudges < 6 && this.idle > 2.6) {
      const odd = this.nudges % 2
      if (odd ? this.used.glass : this.used.bottle) { this.nudges++; this.idle = 1 }
      else if (odd) { const u = this.used.glass; this.jolt(34); this.used.glass = u; this.nudges++; this.idle = -2.5 }
      else { nod = Math.sin(clamp((this.idle - 2.6) / 0.9) * Math.PI) * 8 * RAD; if (this.idle > 3.5) { this.nudges++; this.idle = 0 } }
    }

    // Bottle.
    if (this.auto && !document.documentElement.dataset.gate) { // the first pour waits for the age question
      this.auto += dt
      if (this.auto > 0.45) this.aim += (this.flow < 34 ? 38 : (48 - this.flow) * 0.5) * RAD * dt
      if (this.ml >= g.style.pour * 0.86) { this.auto = 0; this.aim = REST }
    }
    if (this.tapT > 0) { this.tapT -= dt; this.aim = this.flow < 60 && this.tapT > 0.3 ? Math.min(MOST, this.aim + 95 * RAD * dt) : this.aim; if (this.tapT <= 0) this.aim = REST }
    if (!hero) this.aim = REST
    const k = this.held === 'bottle' ? 420 : 90, acc = k * (this.aim + nod - this.th) - 2 * Math.sqrt(k) * this.thV
    this.thV += acc * dt; this.th += this.thV * dt
    this.bv += (-150 * this.bs - 3.4 * this.bv - acc * 0.5 - slideA * 0.05) * dt; this.bs = clamp(this.bs + this.bv * dt, -0.3, 0.3)

    const surface = this.bt.level(this.left, this.th), lip = this.bt.lip(this.th), over = surface - lip
    const flow = hero && this.left > 0.004 && over > 0 ? Math.min(110, 62 * over ** 1.1) : 0
    this.flow = mix(this.flow, flow, damp(flow > this.flow ? 9 : 16))
    if (this.flow < 1.2 && !flow) this.flow = 0
    // Wine stands in the neck exactly as deep as the stream that leaves it, so the two are one body.
    const brink = this.b.spec.H * Math.cos(this.th) - (this.b.spec.neck - LIP) * Math.sin(this.th)
    this.bottleLevel = this.flow > 0 ? brink + 2 * this.fluid.jet.half(this.flow, this.exit)[0] : Math.min(surface, brink)
    const out = Math.min(this.flow * dt, this.left * this.size)
    this.left -= out / this.size
    this.out = out

    // Glass: follows the hand on a soft spring.
    if (this.kicks) { this.kickT -= dt; if (this.kickT <= 0) { this.vx += this.kicks.shift(); this.kickT = 0.13; if (!this.kicks.length) this.kicks = null } }
    this.shove *= 1 - damp(9)
    let ax = 0, az = 0
    const steps = Math.max(1, Math.ceil(dt / 0.004)), h = dt / steps, W2 = 205, C = 1.75
    for (let i = 0; i < steps; i++) {
      ax = 330 * (this.tx + this.shove - this.gx) - 25 * this.vx; az = 330 * (this.tz - this.gz) - 25 * this.vz
      this.vx += ax * h; this.vz += az * h; this.gx += this.vx * h; this.gz += this.vz * h
      // Wine in the bowl: a heavy, lightly damped swing around level.
      const ex = -(ax + slideA) / GRAVITY + this.motion, ez = -az / GRAVITY
      this.wx += (-W2 * (this.sx - ex) - C * this.wx) * h; this.wz += (-W2 * (this.sz - ez) - C * this.wz) * h
      // Rocked wine never stays in one line: it soon starts to go round.
      const turn = 1.9 * h, wx = this.wx; this.wx -= this.wz * turn; this.wz += wx * turn
      this.sx += this.wx * h; this.sz += this.wz * h
      const m = Math.hypot(this.sx, this.sz)
      if (m > 1.5) { const f = 1.5 / m; this.sx *= f; this.sz *= f; this.wx *= 0.7; this.wz *= 0.7 }
    }
    this.tilt = mix(this.tilt, clamp(-this.gx * 0.085, -0.6, 0.6), damp(14))

    // A glass holds a little more than its fill: the wine swells above the rim in a dome, held by
    // surface tension, then lets go in one place. While the pour goes on the break stays open and
    // widens. When it slows, the rim heals, still domed.
    const over2 = this.ml - this.cap
    if (over2 > 0) {
      if (!this.burst && over2 > this.swell) { this.burst = true; this.gate0 = Math.random() * 6; this.gate = Math.PI / 2 + (Math.random() - 0.5) * 2.3 }
      if (this.burst) {
        const v = Math.min(over2, ((over2 - this.area * 0.1) * 7 + 5) * dt); this.gate += Math.sin(time * 1.7) * dt * 0.5
        if (v > 0) { this.ml -= v; this.queue.push({ ml: v, a: this.gate, wide: clamp(0.3 + (v / dt) / 60, 0.3, 1.7), brim: true }) }
        if (over2 < this.area * 0.12) { this.burst = false; this.swell = this.area * (0.2 + Math.random() * 0.1) }
      }
    }
    this.bulge = clamp(((this.ml - this.cap) / this.area) * 1.18, 0, 0.6)

    // Over the rim: by leaning too far, or by a wave that gets away.
    const level = table.levelFor(this.ml), full = clamp((level - table.y0) / (H - table.y0)), here = table.at(level)
    const room = (this.room = Math.max(0.35, (1.07 * (level - table.y0)) / here)), soft = (v) => room * Math.tanh(v / room)
    const tx = soft(this.sx) - Math.tan(this.tilt), tz = soft(this.sz), slope = Math.hypot(tx, tz) || 1e-6, wave = Math.hypot(this.sx, this.sz), a = Math.atan2(tz, tx)
    this.wave = wave
    // A strong wave runs up the wall past its own height, as a tongue on the side it is thrown to.
    // `limit` is the wave whose tongue just reaches the rim: easy in a full glass, hard in a low one.
    let side = here; for (let i = 0; i < 4; i++) side = (side + table.at(Math.min(H, level + slope * side))) / 2 // the bowl narrows upwards
    const { climb } = this, gap = Math.max(0, H - level - slope * side), limit = mix(1.12, 0.26, full ** 1.3), play = hero && !slideA && this.ml > 6
    const want = play ? gap * Math.min(1.04, Math.max(0, (wave / limit - 0.3) / 0.7) ** 1.7) : 0
    climb.h = mix(climb.h, want, damp(want > climb.h ? 26 : 8)); climb.x = tx / slope; climb.z = tz / slope
    let thrown = false
    if (play) {
      const brim = level + slope * g.spec.rim - H
      if (brim > 0.03 && slope > 0.05) { const v = Math.min(this.ml * 0.4, brim * 95 * dt); this.ml -= v; this.queue.push({ ml: v, a, wide: 0.22 + brim * 0.2, out: 12 + 26 * Math.sqrt(brim), up: 4, lift: 0 }) }
      // Only a tongue that has reached the rim can leave it. What it would still have climbed, in cm,
      // is the speed it leaves with, so a throw starts fast and thins out as the wave dies.
      const over = (wave - limit) * 6
      if (over > 0 && climb.h > gap * 0.82 && this.wx * climb.x + this.wz * climb.z > -5 && this.ml > g.style.pour * 0.3) {
        thrown = true
        // A sheet of wine leaves in a few streams, never as an even spray. Each throw has its own.
        this.lanes ||= Array.from({ length: 3 + ((Math.random() * 3) | 0) }, (_, i, all) => ({ a: 0, s: 0.72 + 0.5 * Math.random(), w: 0.035 + 0.06 * Math.random(), i })).map((l, i, all) => ({ ...l, a: ((i + 0.5 + (Math.random() - 0.5) * 0.7) / all.length - 0.5) * 1.15 }))
        const v = Math.min(this.ml * 0.2, (6 + over * 26) * dt)
        this.ml -= v; this.queue.push({ ml: v, a, crest: true, over: Math.min(over, 4.5) })
      }
    }
    if (!thrown && climb.h < gap * 0.5) this.lanes = null

    // Away from the hero the glass goes back to a proper pour and the table is clean.
    if (story) { this.out = 0; this.fluid.clear(); this.queue.length = 0; this.ml = mix(this.ml, g.style.pour, damp(3)); this.auto = 0; if (this.spilt) this.wipe() }
    if (this.wiping) { this.fade -= dt * 1.5; if (this.fade <= 0) this.clear() }

    this.level = level; this.clock = time; this.paint(dt, level, damp)
    // Shaking sends waves across the surface as well as rocking it.
    const R = table.at(level), push = Math.hypot(ax, az) + Math.abs(slideA)
    if (push > 260 && this.ml > 20 && Math.random() < 0.5) { const q = Math.random() * 6.28; this.waves.hit(Math.cos(q) * 0.8, Math.sin(q) * 0.8, Math.min(0.045, push * 1.6e-5) * (Math.random() < 0.5 ? 1 : -1), 2.4) }
    this.waves.step(dt, R)
    this.froth.step(dt, (x, z) => this.level + this.shape.sx * x + this.shape.sz * z + this.waves.at(x / R, z / R), R)
  }
  toGlass(ml, x = 0.5, z = 0, speed = 90) {
    this.ml += ml
    const R = this.g.table.at(this.level || this.g.table.y0)
    this.waves.hit(clamp(x / R, -0.9, 0.9), clamp(z / R, -0.9, 0.9), Math.min(0.11, ml * speed * 0.011) * mix(1, 0.16, clamp((this.ml / this.cap - 0.35) / 0.5)), 1.6)
  }
  toTable(x, z, ml) {
    this.spilt += ml
    const o = Math.hypot(x - this.at - this.gx, (z - this.gz) * 1)
    if (o < this.g.spec.foot + 1.6) this.pool += ml; else this.splat(x, z, ml * 1.5)
  }

  // Is anything still moving, or about to?
  busy(hero) {
    const small = (...v) => v.every((k) => Math.abs(k) < 1.5e-3)
    return !!(this.auto || this.held || this.tapT > 0 || this.kicks || this.wiping || this.flow || this.fluid.n || this.fluid.runs.runs.length || this.fluid.jet.on || this.queue.length || this.waves.energy > 1e-7 || this.g.film.visible || this.froth.mesh.visible
      || this.ml > this.cap || !small(this.th - REST, this.thV, this.bs, this.bv * 0.1, this.gx, this.gz, this.vx * 0.1, this.vz * 0.1, this.sx, this.sz, this.wx * 0.1, this.wz * 0.1, this.shove, this.motion - (this.felt ?? 0))
      || (this.felt = this.motion, false) || (hero && !this.reduced && this.nudges < 6 && this.idle > 2.5))
  }

  // Move the loose wine. `lip` is where it leaves the bottle, `glass` where the glass is now.
  flowOn(dt, lip, glass) {
    const { fluid, g, queue } = this, H = g.spec.H, R = g.spec.rim
    if (this.wiping) fluid.shrink = clamp(this.fade)
    const table = g.table, { jet } = fluid, full = clamp((this.ml / this.cap - 0.35) / 0.5), calm = mix(1, 0.3, full), { shape } = this
    const c = Math.cos(glass.tilt), s = Math.sin(glass.tilt)
    const surface = (lx) => (this.ml > 0.4 ? this.level + shape.sx * lx + this.bulge : table.y0) // in the frame of the glass
    // What has this slice of the stream reached? The glass may be moving and leaning under it.
    const meet = (q, p) => {
      const ox = p.x - glass.x, oy = p.y - glass.y, lx = c * ox + s * oy, ly = c * oy - s * ox, o = Math.abs(lx)
      if (!q.in && ly <= H + (o < R - 0.14 ? this.bulge : 0)) q.in = o < R - 0.14 ? 1 : 2
      if (q.in === 1) {
        if (ly <= Math.max(surface(lx), table.y0 + 0.05)) return 1
        const most = table.at(Math.max(table.y0, ly)) - 0.22 // the wall carries the stream along with it
        if (o > most) { const by = Math.sign(lx) * (most - o) * c; q.x += by; p.x += by }
      } else if (q.in === 2) {
        if (p.y <= 0.06) return 3
        if (ly > 0 && ly < H + 0.05 && fluid.dist(o, ly) < 0.06) return 2
      }
      return 0
    }
    const ends = (q, x, y) => {
      if (q.down !== 1) return q.down === 3 ? 0.04 : q.end
      const lx = c * (x - glass.x) + s * (y - glass.y)
      return glass.y + s * lx + c * surface(lx)
    }
    {
      const drop = Math.max(2, lip.y - glass.y - surface(0)), t = Math.sqrt((2 * drop) / 800), vx = clamp((this.at - 1.2 - lip.x) / t, -48, -16)
      this.exit = -vx
      jet.pour(dt, this.out, this.flow, lip, { x: -Math.sin(this.th), y: Math.cos(this.th) }, vx, 0)
      let wet = 0, hit = null
      jet.fall(meet, (ml, x, y, vx, vy, bump, what) => {
        const speed = Math.abs(vy)
        const send = (amount, kind, low, place) => fluid.emit(amount, kind, (i, f, F) => { F.x[i] = x + (Math.random() - 0.5) * 0.3; F.y[i] = Math.max(y, low) + 0.1 + Math.random() * 0.2; F.z[i] = (Math.random() - 0.5) * 0.5; F.age[i] = kind ? 0.2 : 9; place(i, F) })
        if (what === 2) { // it meets the outside of the glass, and runs down it as a sheet
          const ly = c * (y - glass.y) - s * (x - glass.x), left = c * (x - glass.x) + s * (y - glass.y) < 0
          wet += ml * 0.985; hit = { s: fluid.runs.where(ly), a: left ? Math.PI - 0.24 : 0.24, v: speed * 0.5, from: { x, y } }
          return send(ml * 0.015, 1, -9, (i, F) => { F.u[i] = (left ? -1 : 1) * (10 + 30 * Math.random()); F.v[i] = 20 + 50 * Math.random(); F.w[i] = 20 * Math.random(); F.size[i] *= 0.6 })
        }
        if (what === 3) { // missed: it hits the table
          send(ml * 0.14, 1, 0.1, (i, F) => { const a = Math.random() * 6.283, k = speed * (0.12 + 0.3 * Math.random()); F.u[i] = Math.cos(a) * k + vx * 0.3; F.w[i] = Math.sin(a) * k; F.v[i] = speed * (0.12 + 0.3 * Math.random()); F.size[i] *= 0.5 + 0.4 * Math.random() })
          return this.toTable(x + (Math.random() - 0.5) * 0.7, (Math.random() - 0.5) * 0.7, ml * 0.86)
        }
        const lx = c * (x - glass.x) + s * (y - glass.y), r = Math.abs(lx), ground = table.floorAt(r + 0.3)
        // In a near-empty glass the wine hits the bottom and is thrown up the far side. With depth
        // to land in, it slips under and only a bump in the stream throws a drop. The bowl keeps it all.
        const deep = clamp((this.level - table.y0 - 0.3) / 2.2), splash = this.ml < 1 ? 0.5 : mix(0.4, 0.012 * bump, Math.sqrt(deep))
        const most = Math.sqrt(1600 * Math.max(0.15, (H - 2.2 - Math.max(y - glass.y, ground)) * 0.8))
        send(ml * splash, 0, glass.y + ground, (i, F) => {
          const a = Math.random() < 0.6 ? Math.PI + (Math.random() - 0.5) * 1.5 : Math.random() * 6.283, k = speed * (0.2 + 0.42 * Math.random()) * mix(1, 0.34, deep)
          F.u[i] = glass.u + Math.cos(a) * k; F.w[i] = glass.w + Math.sin(a) * k; F.v[i] = Math.min(most, speed * (0.25 + 0.5 * Math.random()) * mix(1, 0.72, deep) * mix(1, 0.6, full))
          F.age[i] = 6
          if (deep > 0.5) F.size[i] *= 0.45 + 0.5 * Math.random()
        })
        this.toGlass(ml * (1 - splash), lx, 0, speed * mix(0.6, 1, deep) * bump * (0.22 + 1.1 * (Math.random() - 0.5)))
        if (this.ml > 8) this.froth.add(lx, 0, ml, bump * (1.2 - 0.5 * deep))
      })
      if (wet) fluid.runs.feed('stream', wet, dt, hit.s, hit.a, hit.v, hit.from)
      jet.draw(ends)
    }
    const world = (i, F, lx, ly, lz) => { F.x[i] = glass.x + lx * c - ly * s; F.y[i] = glass.y + lx * s + ly * c; F.z[i] = glass.z + lz }
    for (const o of queue) {
      if (o.crest) {
        // Launched from the tip of the tongue, where the wine meets the rim. Neighbours leave with
        // nearly the same speed, so they stay one body that stretches, then breaks.
        const lanes = this.lanes || [{ a: 0, s: 1, w: 0.1 }], pulse = 1 + 0.12 * Math.sin(this.clock * 47)
        fluid.emit(o.ml, 0, (i, f, F) => {
          const lane = Math.random() < 0.74 ? lanes[(Math.random() * lanes.length) | 0] : null, bell = Math.random() + Math.random() + Math.random() - 1.5
          const a = o.a + (lane ? lane.a + bell * lane.w * 1.6 : bell * 0.62), ca = Math.cos(a), sa = Math.sin(a), k = lane ? lane.s : 0.5
          const ly = H - 0.05 - 0.4 * Math.random(), r = table.at(ly) - 0.1 - 0.16 * Math.random()
          world(i, F, ca * r, ly, sa * r); F.age[i] = 9; F.stay[i] = 0.3
          const up = Math.sqrt(1600 * (0.25 + o.over * 0.62)) * k * pulse * (0.95 + 0.1 * Math.random()), out = (9 + 13 * Math.sqrt(o.over)) * (0.6 + 0.4 * k)
          F.u[i] = glass.u * 0.55 + ca * out; F.v[i] = up; F.w[i] = glass.w * 0.55 + sa * out
        })
        continue
      }
      if (o.brim) { // over a brimming rim it goes in a few sheets, side by side, always in the same places
        const share = []
        let sum = 0
        for (let k = 0; k < LANES; k++) { const off = Math.atan2(Math.sin((k / LANES) * 6.283 - o.a), Math.cos((k / LANES) * 6.283 - o.a)), f = Math.exp(-((off / o.wide) ** 2) * 1.6) * (0.3 + 0.7 * Math.sin(k * 2.4 + this.gate0) ** 2); share[k] = f > 0.16 ? f : 0; sum += share[k] }
        share.forEach((f, k) => f && fluid.runs.feed(k, (o.ml * f) / sum, dt, 0, (k / LANES) * 6.283 + 0.12 * Math.sin(k * 5.1)))
        continue
      }
      fluid.emit(o.ml, 1, (i, f, F) => {
        const a = o.a + (Math.random() + Math.random() + Math.random() - 1.5) * 0.9 * o.wide, ca = Math.cos(a), sa = Math.sin(a), r = R - 0.1 + 0.2 * Math.random()
        world(i, F, ca * r, H + 0.03 + (o.lift || 0) * (0.3 + 0.7 * Math.random()), sa * r)
        F.u[i] = glass.u * 0.6 + ca * o.out; F.v[i] = o.up; F.w[i] = glass.w * 0.6 + sa * o.out
      })
    }
    queue.length = 0
    fluid.level = glass.y + this.level
    if (fluid.runs.runs.length) fluid.runs.step(dt, glass,
      (ml, x, y, z) => fluid.emit(ml, 1, (i, f, F) => { F.x[i] = x + (Math.random() - 0.5) * 0.2; F.y[i] = y - 0.1; F.z[i] = z; F.u[i] = glass.u * 0.5; F.v[i] = -10; F.w[i] = 0; F.age[i] = 0.3 }),
      (x, z, ml) => this.toTable(x, z, ml))
    if (!fluid.n) return
    const goes = dt > 0.021 ? 2 : 1, began = performance.now()
    for (let k = 0; k < goes; k++) fluid.step(Math.min(dt, 0.04) / goes, glass, {
      y0: g.table.y0, at: g.table.at, lively: 0, calm,
      level: (x, z) => this.level + shape.sx * x + shape.sz * z,
    }, (ml, x, z, v) => this.toGlass(ml, x, z, v), (x, z, ml) => this.toTable(x, z, ml))
    // A slower device gets fewer, larger drops of the same wine.
    this.effort = mix(this.effort || 0, performance.now() - began, 0.1)
    if (this.effort > 7 && fluid.max > 320) fluid.max = Math.max(320, Math.round(fluid.max * 0.96))
  }

  paint(dt, level, damp) {
    const { g, fade } = this
    const P = this.puddle.material.uniforms, want = this.pool > 0.3 ? Math.min(8.6, 3 + Math.sqrt(this.pool / 1.8)) : 0
    P.uP.value[0].set(this.at + 0.6, 0.6, mix(P.uP.value[0].z, want, damp(3)))
    P.uAlpha.value = 1; P.uSweep.value = this.wiping ? mix(24, -26, fade) : -40; this.puddle.visible = this.spilt > 0.1
  }
}
