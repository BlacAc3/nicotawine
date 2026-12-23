import { BufferAttribute, BufferGeometry, CustomBlending, DoubleSide, DynamicDrawUsage, MaxEquation, Mesh, OneFactor, Points, ShaderMaterial, Vector3 } from 'three'

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), G = 800, NODES = 110

// The falling stream, as one smooth body. Each moment of the pour leaves the lip as a slice that
// falls freely, so the stream curves over the lip, narrows as it speeds up, and has a real start
// and end. Slices leave flat, and surface tension makes them trade width for depth as they round off.
export class Jet {
  constructor(stage) {
    this.s = []; this.t = 0; this.on = false; this.rough = 0
    this.mouth = new Vector3(); this.entry = new Vector3(); this.axis = { x: -1, y: 0 }
    const geo = (this.geo = new BufferGeometry()), idx = []
    for (let i = 0; i < NODES - 1; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2) }
    geo.setIndex(idx)
    this.p = new BufferAttribute(new Float32Array(NODES * 6), 3).setUsage(DynamicDrawUsage)
    this.k = new BufferAttribute(new Float32Array(NODES * 8), 4).setUsage(DynamicDrawUsage)
    this.o = new BufferAttribute(new Float32Array(NODES * 2), 1).setUsage(DynamicDrawUsage)
    geo.setAttribute('position', this.p).setAttribute('aK', this.k).setAttribute('aO', this.o)
    this.mesh = new Mesh(geo, new ShaderMaterial({
      depthTest: false, depthWrite: false, transparent: true, side: DoubleSide,
      blending: CustomBlending, blendEquation: MaxEquation, blendSrc: OneFactor, blendDst: OneFactor, // where it bends over itself it is still one body
      vertexShader: 'attribute vec4 aK; attribute float aO; varying vec4 k; varying float o; void main(){ k = aK; o = aO; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }',
      // k: across the stream, depth of wine, twist, strength
      fragmentShader: `varying vec4 k; varying float o;
        void main(){
          float x = k.x, a = max(0., 1. - x * x), c = sqrt(max(0., 1. - x * x * 1.96));
          float fold = 1. + .13 * sin(x * 2.7 + k.z) * a;
          vec2 f = vec2(a * a * 1.5 * k.w, k.y * c * fold * k.w); gl_FragColor = vec4(f * (1. - o), f * o);
        }`,
    }))
    this.mesh.frustumCulled = false; this.mesh.visible = false; this.mesh.renderOrder = -1; stage.add(this.mesh)
  }
  dispose() { this.geo.dispose(); this.mesh.material.dispose() }
  clear() { this.s.length = 0; this.on = false; this.mesh.visible = false }

  // `ml` leaves the lip during this step at `flow` ml/s, moving at vx, vy.
  pour(dt, ml, flow, lip, axis, vx, vy) {
    this.t += dt
    this.mouth.set(lip.x, lip.y, 0); this.axis = axis
    const s = this.s, last = s.at(-1), n = Math.max(1, Math.min(5, Math.ceil(dt / 0.007)))
    if (!(ml > 0)) { if (last && last.flow > 0) s.push({ t: this.t, x: lip.x, y: lip.y, vx, vy, ml: 0, flow: 0 }); return }
    if (!last || !last.flow) s.push({ t: this.t - dt, x: lip.x, y: lip.y, vx, vy, ml: 0, flow: 0, tip: true })
    const from = last && last.flow ? last : { x: lip.x, y: lip.y, flow }
    for (let i = 1; i <= n; i++) { const f = i / n; s.push({ t: this.t - dt * (1 - f), x: from.x + (lip.x - from.x) * f, y: from.y + (lip.y - from.y) * f, vx, vy, ml: ml / n, flow: from.flow + (flow - from.flow) * f }) }
  }
  at(q) { const a = this.t - q.t; return { x: q.x + q.vx * a, y: q.y + q.vy * a - 0.5 * G * a * a, v: q.vy - G * a, a } }

  // Half the thickness of the stream: flat at the lip, then wide, then flat, less each time.
  half(flow, speed, a = 0, bump = 0) {
    const R = Math.sqrt(flow / (Math.PI * Math.max(8, speed))), flat = Math.exp(-0.42 * Math.cos(a * 44) * Math.exp(-a * 9)), full = R * flat * (1 + bump)
    return [full / (1 + (full / 0.62) ** 4) ** 0.25, (2 * R) / flat]
  }
  // Every slice falls on its own. `meet` says what it has reached: 0 nothing yet, 1 the wine, 2 the
  // glass itself, 3 the table. It is then handed over once: land(ml, x, y, vx, vy, bump, what).
  fall(meet, land) {
    const s = this.s
    for (const q of s) {
      if (q.down) continue
      const p = this.at(q), what = p.a > 0 || q.y < 0.1 ? meet(q, p) : 0
      if (what) { q.down = what; q.end = p.y; if (q.ml) land(q.ml, p.x, p.y, q.vx, p.v, 1 + this.bump(q, p.a) * 4, what) }
    }
    while (s.length > 1 && s[0].down && s[1].down) s.shift() // keep one landed slice, to end the shape on
    if (s.length === 1 && s[0].down) s.length = 0
  }
  // Small swellings that travel down with the wine and grow; a thin stream beads up.
  bump(q, a) { return (0.02 + 0.5 * Math.max(0, 1 - q.flow / 16)) * Math.min(1, a * 9) * (Math.sin(q.t * 61) + 0.6 * Math.sin(q.t * 143 + 1)) }

  // `ends(q, x, y)`: the height at which a landed slice stops showing.
  draw(ends) {
    const s = this.s, P = this.p.array, K = this.k.array, runs = []
    this.on = s.length > 1
    this.mesh.visible = this.on; this.entry.y = -99; this.outside = this.within = false
    if (!this.on) return
    let run = null, prev = null, count = 0
    const finish = (loose) => { // a torn end closes to a round tip
      if (run && loose && run.length) { const e = run.at(-1); run.push({ ...e, x: e.x + e.dx * 0.16, y: e.y + e.dy * 0.16, w: e.w * 0.5 }, { ...e, x: e.x + e.dx * 0.26, y: e.y + e.dy * 0.26, w: 0.01 }) }
      run = null
    }
    for (let i = s.length - 1; i >= 0 && count < NODES - 24; i--) {
      const q = s[i], p = this.at(q), speed = Math.max(8, Math.hypot(q.vx, p.v)), [wide, thick] = this.half(q.flow, speed, p.a, this.bump(q, p.a))
      const node = { x: p.x, y: p.y + wide * Math.exp(-p.a * 22), w: wide, d: Math.min(1.7, thick, wide * 2.3), tw: q.t * 7 + p.a * 16, dx: q.vx / speed, dy: p.v / speed }
      if (q.down) {
        const up = run?.at(-1)
        if (run && q.down === 2) run.outside = true
        if (up) {
          const f = Math.min(up.y, ends(q, up.x, up.y)), m = clamp((up.y - f) / (up.y - p.y || 1))
          for (const k of ['x', 'y', 'w', 'd', 'tw']) node[k] = up[k] + (node[k] - up[k]) * m
          if (!q.flow) node.w = up.w
          node.y = f; run.push(node); count++
          if (q.down === 1) { // where it meets the wine the surface climbs a little way up the stream
            this.entry.set(node.x, node.y, 0)
            for (const e of run) { const h = e.y - node.y; if (h < 1.4) e.w += 0.34 * Math.min(1, node.w * 3) * Math.exp(-h / 0.24) }
            run.push({ ...node, y: node.y - 0.5, w: node.w * 1.25 })
          }
        }
        finish(false); prev = q; continue
      }
      // If the glass has been pulled away, the stream tears: part of it is in the glass and part is not.
      if (run && prev && (Math.abs(prev.px - p.x) > 1.5 || (prev.in && q.in && prev.in !== q.in))) finish(true)
      if (!run) {
        runs.push((run = []))
        if (i < s.length - 1) run.push({ ...node, x: node.x - node.dx * 0.26, y: node.y - node.dy * 0.26, w: 0.01 }, { ...node, x: node.x - node.dx * 0.14, y: node.y - node.dy * 0.14, w: node.w * 0.55 })
      }
      if (q.in === 2) run.outside = true
      run.push(node); count++; q.px = p.x; prev = q
    }
    // Behind the lip it runs back into the neck. The picture is cut there at the mouth of the bottle.
    const first = runs[0], top = first?.[0]
    if (top && s.at(-1).flow && !s.at(-1).down) {
      const { axis } = this, w0 = first[1] ? Math.max(top.w, first[1].w) : top.w
      top.w = w0
      first.unshift(...[1.3, 0.5].map((b) => ({ ...top, x: top.x - axis.x * b, y: top.y - axis.y * b, w: w0, dx: axis.x, dy: axis.y })))
    }
    const nodes = []
    for (const r of runs) if (r.length > 1) { if (nodes.length) nodes.push({ ...nodes.at(-1), gap: true }, { ...r[0], gap: true }); this[r.outside ? 'outside' : 'within'] = true; r.forEach((q, i) => { q.o = r.outside ? 1 : 0; q.a = r[Math.max(0, i - 1)]; q.b = r[Math.min(r.length - 1, i + 1)]; nodes.push(q) }) }
    if (nodes.length > NODES) nodes.length = NODES
    if (!nodes.length) { this.on = this.mesh.visible = false; return }
    const n = nodes.length
    nodes.forEach((q, i) => {
      const { a = q, b = q } = q, l = Math.hypot(b.x - a.x, b.y - a.y) || 1, nx = -(b.y - a.y) / l, ny = (b.x - a.x) / l, w = q.gap ? 0 : q.w * 1.36
      for (let e = 0; e < 2; e++) {
        const j = (i * 2 + e) * 3, k = (i * 2 + e) * 4, o = e ? w : -w
        P[j] = q.x + nx * o; P[j + 1] = q.y + ny * o; P[j + 2] = 0; this.o.array[i * 2 + e] = q.o || 0
        K[k] = e ? 1 : -1; K[k + 1] = q.d; K[k + 2] = q.tw; K[k + 3] = q.gap ? 0 : clamp(q.w * 14)
      }
    })
    this.p.needsUpdate = this.k.needsUpdate = this.o.needsUpdate = true
    this.geo.setDrawRange(0, (n - 1) * 6)
  }
}

// Bubbles: a little froth where the stream goes in, drifting out and popping, and some carried under.
const FROTH = 90
export class Froth {
  constructor(tint) {
    this.b = Array.from({ length: FROTH }, () => ({ life: 0 })); this.i = 0; this.owed = 0
    const g = new BufferGeometry()
    this.p = new BufferAttribute(new Float32Array(FROTH * 4), 4).setUsage(DynamicDrawUsage)
    g.setAttribute('position', new BufferAttribute(new Float32Array(FROTH * 3), 3)); g.setAttribute('aB', this.p)
    this.u = { uPx: { value: 20 }, uTint: { value: tint }, uSoft: { value: 1 } }
    this.mesh = new Points(g, new ShaderMaterial({
      uniforms: this.u, transparent: true, depthTest: false, depthWrite: false,
      vertexShader: 'attribute vec4 aB; uniform float uPx; varying float s; void main(){ s = aB.w; gl_Position = projectionMatrix * modelViewMatrix * vec4(aB.xyz, 1.); gl_PointSize = max(0., aB.w * uPx * 2.); }',
      fragmentShader: `uniform vec3 uTint; uniform float uSoft; varying float s;
        void main(){
          vec2 q = gl_PointCoord * 2. - 1.; float r = length(q); if (r > 1. || s <= 0.) discard;
          float rim = smoothstep(.45, .92, r) * smoothstep(1., .86, r), glint = smoothstep(.34, .0, length(q - vec2(-.34, -.38)));
          gl_FragColor = vec4(mix(uTint, vec3(1.), glint * .8), (rim * .5 + glint * .75 + .1) * uSoft);
        }`,
    }))
    this.mesh.frustumCulled = false; this.mesh.renderOrder = 2.6
  }
  clear() { this.b.forEach((b) => (b.life = 0)) }
  add(x, z, ml, bump) {
    this.owed += ml * 0.75 * bump
    while (this.owed > 1) {
      this.owed--
      const a = Math.random() * 6.283, v = 2 + 5 * Math.random(), under = Math.random() < 0.35
      Object.assign(this.b[(this.i = (this.i + 1) % FROTH)], { x: x + Math.cos(a) * 0.35, z: z + Math.sin(a) * 0.35, vx: Math.cos(a) * v, vz: Math.sin(a) * v, y: under ? -0.5 - 1.6 * Math.random() : 0, r: 0.035 + 0.085 * Math.random() ** 2, life: 0.5 + 1.3 * Math.random() })
    }
  }
  step(dt, surface, radius) {
    const P = this.p.array
    let any = false
    this.b.forEach((b, i) => {
      if (b.life > 0) {
        any = true; b.life -= dt
        const k = Math.exp(-2.2 * dt); b.vx *= k; b.vz *= k; b.x += b.vx * dt; b.z += b.vz * dt; b.y = Math.min(0, b.y + dt * 3.4)
        const r = Math.hypot(b.x, b.z), R = radius - 0.12
        if (r > R) { b.x *= R / r; b.z *= R / r }
        P[i * 4] = b.x; P[i * 4 + 1] = surface(b.x, b.z) + b.y; P[i * 4 + 2] = b.z
      }
      P[i * 4 + 3] = b.life > 0 ? b.r * Math.min(1, b.life * 8) : 0
    })
    this.mesh.visible = any; this.p.needsUpdate = any
  }
}
