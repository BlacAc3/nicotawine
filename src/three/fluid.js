import {
  AdditiveBlending, BufferAttribute, BufferGeometry, DynamicDrawUsage, FramebufferTexture, HalfFloatType, InstancedBufferAttribute, InstancedBufferGeometry,
  LinearFilter, Mesh, NoBlending, PlaneGeometry, Scene, ShaderMaterial, Vector2, Vector3, Vector4, WebGLRenderTarget,
} from 'three'
import { glassPoints } from './shapes.js'
import { Jet } from './jet.js'
import { Runs } from './runs.js'

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v))
const rnd = (a = 1) => (Math.random() * 2 - 1) * a

// Every bit of wine outside the bottle and above the glass is a particle with a real volume. The
// particles pull on each other, cling to glass, and are drawn together as one clear surface.
const REACH = 0.56 // how far a particle feels its neighbours, cm
const CELLS = 4096, G = 800

// Signed distance to the outside of the glass, so wine can hug it. Built once per glass.
const STEP = 0.14, NR = 52
function wall(spec) {
  const pts = glassPoints(spec), out = []
  for (let i = 0; i < pts.length; i++) if (!i || pts[i].y >= out.at(-1).y - 0.001) out.push(pts[i])
  out.push({ x: 0, y: spec.H })
  const NY = Math.ceil((spec.H + 3) / STEP) + 1, D = new Float32Array(NR * NY), n = out.length - 1, f = () => new Float64Array(n), X = f(), Y = f(), EX = f(), EY = f(), L = f()
  for (let k = 0; k < n; k++) { X[k] = out[k].x; Y[k] = out[k].y; EX[k] = out[k + 1].x - X[k]; EY[k] = out[k + 1].y - Y[k]; L[k] = 1 / (EX[k] ** 2 + EY[k] ** 2 || 1) }
  for (let j = 0; j < NY; j++) for (let i = 0; i < NR; i++) {
    const x = i * STEP, y = j * STEP - 1
    let best = 1e9, inside = false
    for (let k = 0; k < n; k++) {
      const ax = X[k], ay = Y[k], ex = EX[k], ey = EY[k], px = x - ax, py = y - ay
      let t = (px * ex + py * ey) * L[k]
      t = t < 0 ? 0 : t > 1 ? 1 : t
      const dx = px - ex * t, dy = py - ey * t, d = dx * dx + dy * dy
      if (d < best) best = d
      if (ay <= y !== ay + ey <= y && x < ax + (py / ey) * ex) inside = true
    }
    best = Math.sqrt(best); D[j * NR + i] = inside ? -best : best
  }
  return (r, y) => {
    const fx = Math.min(NR - 1.01, r / STEP), fy = clamp((y + 1) / STEP, 0, NY - 1.01), i = fx | 0, j = fy | 0, u = fx - i, v = fy - j, k = j * NR + i
    return (D[k] * (1 - u) + D[k + 1] * u) * (1 - v) + (D[k + NR] * (1 - u) + D[k + NR + 1] * u) * v
  }
}

export class Fluid {
  constructor(scene, page, max) {
    this.max = max; this.n = 0; this.walls = new Map(); this.shrink = 1
    const f = () => new Float32Array(max)
    Object.assign(this, { x: f(), y: f(), z: f(), u: f(), v: f(), w: f(), ml: f(), size: f(), age: f(), stuck: f(), near: f(), rest: f(), stay: f(), free: f() })
    this.kind = new Uint8Array(max) // 0 falling into or inside the glass, 1 free or on the outside
    this.fu = f(); this.fv = f(); this.fw = f()
    this.head = new Int32Array(CELLS); this.next = new Int32Array(max)
    this.carry = 0

    // Pass 1: particles as soft streaks, adding up how much wine lies along each line of sight.
    const quad = new PlaneGeometry(2, 2), geo = (this.geo = new InstancedBufferGeometry())
    geo.index = quad.index; geo.setAttribute('position', quad.attributes.position)
    const attr = (name, k) => { const a = new InstancedBufferAttribute(new Float32Array(max * k), k).setUsage(DynamicDrawUsage); geo.setAttribute(name, a); return a }
    this.aP = attr('aP', 4); this.aV = attr('aV', 4)
    this.splat = new Mesh(geo, new ShaderMaterial({
      depthTest: false, depthWrite: false, transparent: true, blending: AdditiveBlending, premultipliedAlpha: true,
      vertexShader: `attribute vec4 aP, aV; varying vec2 q; varying vec3 k;
        void main(){
          vec4 c = viewMatrix * vec4(aP.xyz, 1.); vec2 v = (viewMatrix * vec4(aV.xyz, 0.)).xy; float s = length(v);
          float r = aP.w, st = 1. + min(1.3, s * .009); vec2 d = s > 1. ? v / s : vec2(0., 1.);
          q = position.xy; float wide = r * mix(1., .84, (st - 1.) / 1.3);
          c.xy += d * position.y * r * st + vec2(d.y, -d.x) * position.x * wide;
          float vol = fract(aV.w) * 2., lay = floor(aV.w);
          k = vec3(lay, vol * .955 / (r * st * wide), step(.0001, r)); // volume over the area of the streak
          gl_Position = projectionMatrix * c;
        }`,
      fragmentShader: `varying vec2 q; varying vec3 k;
        void main(){ float a = max(0., 1. - dot(q, q)); a *= a; vec2 o = vec2(a * k.z, a * k.y * k.z); gl_FragColor = k.x < .5 ? vec4(o, 0., 0.) : vec4(0., 0., o); }`,
    }))
    this.splat.frustumCulled = false
    this.stage = new Scene(); this.stage.add(this.splat); this.jet = new Jet(this.stage); this.runs = new Runs(this.stage)
    this.rt = new WebGLRenderTarget(4, 4, { type: HalfFloatType, minFilter: LinearFilter, magFilter: LinearFilter, depthBuffer: false })

    // Pass 2: read that as a surface. Bend what is behind it, tint by depth, reflect the studio.
    this.u = { tF: { value: this.rt.texture }, uRes: { value: new Vector2() }, uTexel: { value: new Vector2() }, uR: { value: 5 }, uWine: { value: new Vector3() }, uPage: { value: page }, uMouth: { value: new Vector4() }, uJoin: { value: new Vector4(0, -1e4, 1, 0) }, uNeck: { value: 1.6 } }
    // Each layer covers only the part of the screen that has loose wine in it.
    const box = new BufferGeometry().setAttribute('position', new BufferAttribute(new Float32Array([0, 0, 0, 1, 0, 0, 0, 1, 0, 1, 1, 0]), 3)).setIndex([0, 1, 2, 2, 1, 3])
    this.boxes = [new Vector4(), new Vector4()]
    this.layers = [0, 1].map((layer) => {
      const u = { ...this.u, tB: { value: null }, uBox: { value: new Vector4(-1, -1, 1, 1) } }
      const m = new Mesh(box, new ShaderMaterial({
        uniforms: u, transparent: true, depthTest: false, depthWrite: false, blending: NoBlending,
        vertexShader: 'uniform vec4 uBox; void main(){ gl_Position = vec4(mix(uBox.xy, uBox.zw, position.xy), 0., 1.); }',
        fragmentShader: `uniform sampler2D tF, tB; uniform vec2 uRes, uTexel; uniform float uR; uniform vec3 uWine, uPage; uniform vec4 uMouth, uJoin; uniform float uNeck;
          vec2 f(vec2 p){ return texture2D(tF, p).${layer ? 'ba' : 'rg'}; }
          void main(){
            vec2 uv = gl_FragCoord.xy / uRes, e = uTexel * max(1.2, uR * .3), k = e * .7071, c = f(uv);
            if (c.x < .05 && f(uv + e).x + f(uv - e).x < .05) discard;
            vec2 l = f(uv - vec2(e.x, 0.)), r = f(uv + vec2(e.x, 0.)), d = f(uv - vec2(0., e.y)), t = f(uv + vec2(0., e.y));
            vec2 p1 = f(uv + k), p2 = f(uv - k), p3 = f(uv + vec2(k.x, -k.y)), p4 = f(uv + vec2(-k.x, k.y));
            vec2 all = c * .2 + (l + r + d + t + p1 + p2 + p3 + p4) * .1; float a = all.x, thick = all.y, cut = .36;
            float w = max(fwidth(a), .02), on = smoothstep(cut - w * .6, cut + w * .6, a);
            // The stream comes out of the mouth of the bottle, and goes into the wine without an end.
            vec2 m = (gl_FragCoord.xy - uMouth.xy) / uJoin.z; float back = -dot(m, uMouth.zw), off = dot(m, vec2(uMouth.w, -uMouth.z));
            if (off > -.12 && off < uNeck * 1.7 && back < 2.5) on *= smoothstep(.1, -.06, back);
            ${layer ? '' : `            vec2 j = (gl_FragCoord.xy - uJoin.xy) / uJoin.z; float sink = 0.;
            if (abs(j.x) < 1.3) { sink = smoothstep(.22, -.3, j.y + .1 * j.x * j.x); on *= 1. - sink; }`}
            if (on < .01) discard;
            // Rounded shoulders: the field rises like a square root from the edge.
            vec2 gx = (r - l) * .5 + (p1 - p4 + p3 - p2) * .3536, gy = (t - d) * .5 + (p1 - p3 + p4 - p2) * .3536;
            float px = uR / max(1.2, uR * .3) * .5; vec2 g = vec2(gx.x, gy.x) * px, g2 = vec2(gx.y, gy.y) * px;
            float lift = max(a - cut, 0.);
            // Crowded wine levels off into a smooth film; only its rim and its folds are steep.
            float flat_ = exp(-1.5 * lift);
            vec3 n = normalize(vec3(-(g * 2.1 * flat_ + g2 * ${layer ? '.45' : '.3'}), 1.));
            float edge = 1. - n.z;
            vec4 b0 = texture2D(tB, uv), b = texture2D(tB, uv - n.xy * uTexel * uR * ${layer ? '(.5 + 1.3 * min(1., thick))' : '(.25 + .3 * min(1., thick))'});
            vec3 deep = vec3(uWine.r, uWine.g, max(uWine.b, uWine.g * .8));
            vec3 T = pow(exp(-deep * mix(1.9, 1., smoothstep(.3, 1.6, uWine.g)) * (thick * ${layer ? '3.2' : '3.2'} + .5 * (1. - exp(-3. * lift)))), vec3(.4545)) * (1. - mix(.2, .4, smoothstep(.5, 2., uWine.g)) * smoothstep(.2, .75, edge));
            // Over wine that is already deep, one more thin layer hardly shows: only its edges do.
            float behind = b.a * (1. - smoothstep(.12, .5, b.g));
            T = mix(T, vec3(1. - .3 * smoothstep(.15, .7, edge)), .75 * behind);
            // What the curved surface reflects: a tall softbox left, a strip right, one overhead.
            vec3 R = vec3(2. * n.z * n.xy, 2. * n.z * n.z - 1.);
            float fr = min(1., fwidth(R.x)), thin = .19 / (.19 + fr); // a lamp thinner than a pixel is dimmer, not dotted
            float hot = thin * smoothstep(.12 + fr, .0, abs(R.x + .58) - .13) * smoothstep(.75, .35, abs(R.y - .12)) * .72
              + thin * smoothstep(.2 + fr, .0, abs(R.x - .7) - .03) * smoothstep(.7, .3, abs(R.y)) * .34
              + smoothstep(.62, .85, R.y) * .3;
            float low = min(T.r, min(T.g, T.b));
            vec3 o = b.rgb * T + (1. - b.a) * uPage * (T - low);
            float al = 1. - (1. - b.a) * low;
            hot = clamp(hot * smoothstep(0., .25, lift) * ${layer ? '.6' : '.85'}, 0., 1.);
            vec4 wet = mix(vec4(o, al), vec4(1.), hot);
            gl_FragColor = mix(b0, wet, on);
          }`,
      }))
      m.frustumCulled = false; m.visible = false; m.renderOrder = layer ? 5 : 2.5
      m.onBeforeRender = (renderer) => {
        const s = renderer.getDrawingBufferSize(this.s ||= new Vector2()), old = u.tB.value
        if (!old || old.image.width !== s.x || old.image.height !== s.y) { old?.dispose(); u.tB.value = new FramebufferTexture(s.x, s.y); u.tB.value.minFilter = u.tB.value.magFilter = LinearFilter }
        const b = this.boxes[layer], tex = u.tB.value, id = renderer.properties.get(tex).__webglTexture
        if (!id) return renderer.copyFramebufferToTexture(tex)
        const gl = renderer.getContext()
        renderer.state.bindTexture(gl.TEXTURE_2D, id); gl.copyTexSubImage2D(gl.TEXTURE_2D, 0, b.x, b.y, b.x, b.y, b.z - b.x, b.w - b.y); renderer.state.unbindTexture()
      }
      scene.add(m)
      return m
    })
  }
  dispose() { this.jet.dispose(); this.runs.dispose(); this.rt.dispose(); this.geo.dispose(); this.splat.material.dispose(); this.layers.forEach((m) => m.material.uniforms.tB.value?.dispose()) }
  use(spec, sigma) { if (!this.walls.has(spec)) this.walls.set(spec, wall(spec)); this.dist = this.walls.get(spec); this.runs.use(spec); this.H = spec.H; this.lip = spec.rim + 0.12; this.u.uWine.value.fromArray(sigma) }
  clear() { this.jet.clear(); this.runs.clear(); this.n = 0; this.shrink = 1; this.carry = 0 }

  // Release `ml` of wine. `place(i)` sets where each particle starts and how it moves.
  emit(ml, kind, place) {
    const unit = 0.026 + 0.09 * clamp(this.n / this.max - 0.12) ** 1.3
    this.carry += ml
    let made = 0
    const count = Math.floor(this.carry / unit)
    for (let k = 0; k < count; k++) {
      this.carry -= unit; made += unit
      if (this.n >= this.max) { this.spare?.(unit, kind); continue }
      const i = this.n++
      this.ml[i] = unit; this.size[i] = Math.cbrt(unit) * 1.12 * (0.88 + 0.24 * Math.random()); this.kind[i] = kind; this.age[i] = this.free[i] = 0; this.stuck[i] = 0; this.rest[i] = 0; this.near[i] = 6; this.stay[i] = Math.random() < 0.13 ? 3 + 3 * Math.random() : 0.25 + 0.5 * Math.random()
      place(i, (k + Math.random()) / count, this)
    }
    return made
  }
  drop(i) {
    const j = --this.n
    if (i === j) return
    for (const a of [this.x, this.y, this.z, this.u, this.v, this.w, this.ml, this.size, this.age, this.stuck, this.near, this.rest, this.stay, this.free, this.kind]) a[i] = a[j]
  }

  // glass: position, tilt and velocity. inside: { level(x, z), at(y) }. Callbacks take what lands.
  step(dt, glass, inside, onWine, onTable) {
    const { x, y, z, u, v, w, head, next, fu, fv, fw, kind, near } = this
    const key = (a, b, c) => ((a * 73856093) ^ (b * 19349663) ^ (c * 83492791)) & (CELLS - 1)
    head.fill(-1)
    for (let i = 0; i < this.n; i++) {
      const k = key(Math.floor(x[i] / REACH), Math.floor(y[i] / REACH), Math.floor(z[i] / REACH))
      next[i] = head[k]; head[k] = i; fu[i] = fv[i] = fw[i] = 0; near[i] = 0
    }
    // Neighbours: too close pushes apart, a little apart pulls together, and they share speed.
    for (let i = 0; i < this.n; i++) {
      const cx = Math.floor(x[i] / REACH), cy = Math.floor(y[i] / REACH), cz = Math.floor(z[i] / REACH)
      for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (let c = -1; c <= 1; c++) {
        for (let j = head[key(cx + a, cy + b, cz + c)]; j >= 0; j = next[j]) {
          if (j <= i || (kind[i] !== kind[j] && Math.min(y[i], y[j]) < glass.y + this.H - 0.6) || (kind[i] === 0 && (this.age[i] < 5 || this.age[j] < 5))) continue
          const dx = x[j] - x[i], dy = y[j] - y[i], dz = z[j] - z[i], d2 = dx * dx + dy * dy + dz * dz
          if (d2 > REACH * REACH || d2 < 1e-8) continue
          const d = Math.sqrt(d2), q = d / REACH
          near[i]++; near[j]++
          // Loose bits in the air run together into one round drop, as surface tension makes them.
          if (d < 0.27 && this.ml[j] && this.ml[i] && this.free[i] && this.free[j] && kind[i] === kind[j] && this.ml[i] + this.ml[j] < 0.42) {
            const t = this.ml[i] + this.ml[j], a = this.ml[i] / t, b = 1 - a
            for (const q of [x, y, z, u, v, w]) q[i] = q[i] * a + q[j] * b
            this.ml[i] = t; this.size[i] = Math.cbrt(t) * 1.12; this.ml[j] = 0; continue
          }
          const push = q < 0.45 ? -2600 * (1 - q / 0.45) : 430 * Math.sin(((q - 0.45) / 0.55) * Math.PI)
          const s = push / d, share = 8 * (1 - q)
          const px = s * dx + share * (u[j] - u[i]), py = s * dy + share * (v[j] - v[i]), pz = s * dz + share * (w[j] - w[i])
          fu[i] += px; fv[i] += py; fw[i] += pz; fu[j] -= px; fv[j] -= py; fw[j] -= pz
        }
      }
    }
    for (let i = this.n - 1; i >= 0; i--) if (!this.ml[i]) { const j = this.n - 1; fu[i] = fu[j]; fv[i] = fv[j]; fw[i] = fw[j]; this.drop(i) }
    const cs = Math.cos(glass.tilt), sn = Math.sin(glass.tilt), e = 0.05, subs = 2, h = dt / subs, { dist, H } = this
    for (let i = this.n - 1; i >= 0; i--) {
      this.age[i] += dt
      const m = 1 / (1 + near[i] * 0.03), lim = 2000, f = Math.min(1, this.age[i] * 7 + 0.1) * Math.min(1, lim / (Math.hypot(fu[i], fv[i], fw[i]) * m + 1)) * m
      // Free: flying, off the glass for a moment, and no longer part of a thick stream.
      const flying = this.age[i] >= 0.1 && near[i] < 9 && (kind[i] || this.age[i] > 9.05); let touch = false
      let gone = false
      for (let s = 0; s < subs && !gone; s++) {
        u[i] += fu[i] * f * h; v[i] += (fv[i] * f - G) * h; w[i] += fw[i] * f * h
        x[i] += u[i] * h; y[i] += v[i] * h; z[i] += w[i] * h
        // Into the frame of the glass, which may be moving and leaning.
        const ox = x[i] - glass.x, oy = y[i] - glass.y, lz = z[i] - glass.z
        const lx = cs * ox + sn * oy, ly = -sn * ox + cs * oy, r = Math.hypot(lx, lz)
        if (kind[i] === 0) {
          // Wine riding up the wall fast enough to leave curls outwards over the rim.
          if (this.age[i] >= 9 && v[i] > 8 && ly > H - 0.7 && ly < H + 0.9 && r > inside.at(H) - 1) { const push = (1500 + 260 * (i % 7)) * h; u[i] += (lx / (r || 1)) * push; w[i] += (lz / (r || 1)) * push }
          if (ly < H && r < 6 && ly > inside.y0 - 3) {
            const R = Math.max(0.3, inside.at(ly) - 0.09)
            if (r > R && (ly < H - 0.25 || r < R + 0.5)) { // against the inner wall
              const nx = lx / (r || 1), nz = lz / (r || 1), k = R / r
              const wx = nx * cs, wy = nx * sn, vn = (u[i] - glass.u) * wx + v[i] * wy + w[i] * nz
              x[i] += (lx * k - lx) * cs; y[i] += (lx * k - lx) * sn; z[i] += lz * k - lz
              if (vn > 0) { u[i] -= vn * wx; v[i] -= vn * wy; w[i] -= vn * nz }
              touch = true
              if (near[i] < 5 || (this.age[i] > 9.1 && v[i] < 0)) this.stuck[i] += h // what falls back spreads out on the wall
              const slow = Math.exp(-3.5 * h); u[i] = glass.u + (u[i] - glass.u) * slow; v[i] *= slow; w[i] *= slow
            }
            if (kind[i] === 0 && (ly < inside.y0 + 0.12 || (r <= R + 0.05 && ly < inside.level(lx, lz)))) {
              // Landing: most joins the wine, some is thrown up and around, more so in a shallow glass.
              const speed = Math.hypot(u[i], v[i], w[i])
              if (this.age[i] < 5 && speed > 45 && Math.random() < inside.lively) {
                const calm = inside.calm, a = Math.random() < 0.62 ? Math.PI + rnd(0.75) : rnd(Math.PI), k = speed * (0.22 + 0.5 * Math.random()) * calm
                u[i] = glass.u + Math.cos(a) * k; w[i] = Math.sin(a) * k; v[i] = speed * (0.35 + 0.65 * Math.random()) * 0.72 * calm; y[i] += Math.max(0.1, inside.y0 + 0.2 - ly); this.age[i] = 9
              } else { onWine(this.ml[i], lx, lz, speed); gone = true }
            }
          } else if (ly > H - 1 ? r > this.lip : y[i] < glass.y + H - 0.4) { kind[i] = 1; this.age[i] = 0.15; this.stay[i] = Math.random() < 0.13 ? 3 + 3 * Math.random() : 0.4 + 0.5 * Math.random(); this.stuck[i] = 0 }
        } else {
          const d = dist(r, ly)
          if (ly > H - 0.35 && ly < H + 0.25 && r < inside.at(H) - 0.05) { kind[i] = 0; this.age[i] = 9; continue }
          if (ly < 0.75 && d < 0.3 && r > 0.8) { this.rest[i] += h; if (this.rest[i] > 0.12 + 0.16 * (i % 7) / 7) { onTable(x[i], z[i], this.ml[i]); gone = true; continue } }
          if (d < 0.5 && ly < H + 0.35) {
            touch = true
            const gr = (dist(r + e, ly) - dist(Math.max(0, r - e), ly)) / (2 * e), gy = (dist(r, ly + e) - dist(r, ly - e)) / (2 * e), l = 1 / (Math.hypot(gr, gy) || 1)
            const nr = gr * l, ny = gy * l, nx = (nr * lx) / (r || 1), nz = (nr * lz) / (r || 1), wx = nx * cs - ny * sn, wy = nx * sn + ny * cs
            const gap = 0.1, vn = (u[i] - glass.u) * wx + v[i] * wy + (w[i] - glass.w) * nz
            if (d < gap) { const p = gap - d; x[i] += wx * p; y[i] += wy * p; z[i] += nz * p; if (vn < 0) { u[i] -= vn * wx; v[i] -= vn * wy; w[i] -= vn * nz } }
            else { // wetting: glass pulls wine on, strongly enough to follow the underside of the bowl
              const pull = 2300 * (1 - (d - gap) / 0.4) * h; u[i] -= wx * pull; v[i] -= wy * pull; w[i] -= nz * pull
              if (vn > 0) { const k = 1 - Math.exp(-16 * h); u[i] -= vn * wx * k; v[i] -= vn * wy * k; w[i] -= vn * nz * k }
            }
            // A full trickle runs. A lone bead drags, then sticks.
            const lone = clamp(1 - near[i] / 9), rub = Math.exp(-(15 + 30 * lone * lone * lone) * h)
            u[i] = glass.u + (u[i] - glass.u) * rub; v[i] *= rub; w[i] = glass.w + (w[i] - glass.w) * rub
            this.stuck[i] = lone > 0.6 ? this.stuck[i] + h : Math.max(0, this.stuck[i] - h * 2)
          }
          if (y[i] < 0.09) {
            const hit = -v[i]
            if (hit > 110 && this.ml[i] > 0.05 && this.age[i] < 20) { // a heavy drop throws up a few small ones
              onTable(x[i], z[i], this.ml[i] * 0.86); this.ml[i] *= 0.14; this.size[i] = Math.cbrt(this.ml[i]) * 1.12
              const a = rnd(Math.PI), k = hit * (0.1 + 0.22 * Math.random())
              u[i] = u[i] * 0.3 + Math.cos(a) * k; w[i] = w[i] * 0.3 + Math.sin(a) * k; v[i] = hit * (0.16 + 0.2 * Math.random()); y[i] = 0.12; this.age[i] = 20
            } else { onTable(x[i], z[i], this.ml[i]); gone = true }
          }
        }
      }
      this.free[i] = flying && !touch ? 1 : 0
      if (!gone && kind[i] === 0 && this.stuck[i] > this.stay[i]) onWine(this.ml[i], 0.5, 0, 0) // it dried on the wall: count it as back in the glass
      if (gone || this.stuck[i] > this.stay[i] || this.age[i] > 26) this.drop(i)
    }
  }

  // Screen area of a layer, in pixels, from the world box around its wine.
  bound(layer, camera, w, h, B, px) {
    const q = (this.q ||= new Vector3()), b = this.boxes[layer], pad = 0.9 * px + 12
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9
    for (let i = 0; i < 8; i++) {
      q.set(B[i & 1 ? 3 : 0], B[i & 2 ? 4 : 1], B[i & 4 ? 5 : 2]).project(camera)
      const x = (q.x * 0.5 + 0.5) * w, y = (q.y * 0.5 + 0.5) * h
      x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y)
    }
    b.set(clamp(Math.floor(x0 - pad), 0, w), clamp(Math.floor(y0 - pad), 0, h), clamp(Math.ceil(x1 + pad), 0, w), clamp(Math.ceil(y1 + pad), 0, h))
    this.layers[layer].material.uniforms.uBox.value.set((b.x / w) * 2 - 1, (b.y / h) * 2 - 1, (b.z / w) * 2 - 1, (b.w / h) * 2 - 1)
    if (b.z <= b.x || b.w <= b.y) this.layers[layer].visible = false
  }

  // Draw the particles into the small buffer. The two layers then show in the main picture.
  render(renderer, camera, glass, scale) {
    const n = this.n, P = this.aP.array, V = this.aV.array
    let inner = 0, outer = 0
    const { x, y, z, kind } = this, B = (this.around ||= [new Float32Array(6), new Float32Array(6)])
    for (const b of B) b.fill(1e9, 0, 3).fill(-1e9, 3)
    const grow = (b, x, y, z, r) => { if (x - r < b[0]) b[0] = x - r; if (y - r < b[1]) b[1] = y - r; if (z < b[2]) b[2] = z; if (x + r > b[3]) b[3] = x + r; if (y + r > b[4]) b[4] = y + r; if (z > b[5]) b[5] = z }
    for (let i = 0; i < n; i++) {
      const dry = clamp((this.stay[i] - this.stuck[i]) / (this.stay[i] * 0.7)), b = i * 4, crowd = kind[i] === 0 && this.age[i] < 5 ? 1.12 : 0.36 + 0.64 * clamp((this.near[i] - 1) / 7)
      let shiftX = 0, shiftY = 0, r = this.size[i] * (kind[i] ? 2.65 : 1.9) * this.shrink * (0.25 + 0.75 * dry) * crowd
      if (kind[i]) {
        // Wine on the far side of the bowl is hidden by the wine in it.
        const ly = y[i] - glass.y, lz = z[i] - glass.z
        if (ly > this.H * 0.45 && y[i] < this.level && lz < 0 && Math.hypot(x[i] - glass.x, lz) < 5.4) r *= clamp((lz + 1.4) / 0.9)
        outer++
      } else {
        inner++
        // Splashes stay inside the outline of the glass, however large the drop is drawn.
        const ox = x[i] - glass.x, oy = y[i] - glass.y, c = Math.cos(glass.tilt), s = Math.sin(glass.tilt), lx = c * ox + s * oy, ly = c * oy - s * ox
        if (ly < this.H && ly > 5 && Math.abs(lx) < 6) { const most = Math.max(0, this.inner(ly) - r * 0.66), by = Math.abs(lx) - most; if (by > 0) { shiftX = -Math.sign(lx) * by * c; shiftY = -Math.sign(lx) * by * s } }
      }
      grow(B[kind[i]], x[i], y[i], z[i], r * 2.3)
      P[b] = x[i] + shiftX; P[b + 1] = y[i] + shiftY; P[b + 2] = z[i]; P[b + 3] = r
      V[b] = this.u[i]; V[b + 1] = this.v[i]; V[b + 2] = this.w[i]; V[b + 3] = kind[i] + Math.min(0.49, (this.ml[i] / 2) * this.shrink)
    }
    const { runs } = this; runs.draw(glass, this.level, this.shrink)
    if (runs.on) for (let i = 0; i < 3; i++) { B[1][i] = Math.min(B[1][i], runs.box[i]); B[1][i + 3] = Math.max(B[1][i + 3], runs.box[i + 3]) }
    this.layers[0].visible = inner > 0 || (this.jet.on && this.jet.within); this.layers[1].visible = outer > 0 || runs.on || (this.jet.on && this.jet.outside)
    this.splat.visible = n > 0
    if (!n && !this.jet.on && !runs.on) return
    this.aP.clearUpdateRanges(); this.aV.clearUpdateRanges(); this.aP.addUpdateRange(0, n * 4); this.aV.addUpdateRange(0, n * 4)
    this.aP.needsUpdate = this.aV.needsUpdate = true; this.geo.instanceCount = n
    const s = renderer.getDrawingBufferSize(this.s ||= new Vector2()), k = Math.min(1, 1500 / Math.max(s.x, s.y)), W = Math.round(s.x * k), H = Math.round(s.y * k)
    if (this.rt.width !== W || this.rt.height !== H) this.rt.setSize(W, H)
    this.u.uRes.value.copy(s); this.u.uTexel.value.set(1 / W, 1 / H); this.u.uR.value = scale * renderer.getPixelRatio() * k * 0.5
    const { jet } = this, flat = (p) => { const q = (this.q ||= new Vector3()).copy(p).project(camera); return [(q.x * 0.5 + 0.5) * s.x, (q.y * 0.5 + 0.5) * s.y] }
    this.u.uMouth.value.set(...flat(jet.mouth), jet.on ? jet.axis.x : 0, jet.on ? jet.axis.y : 0); this.u.uJoin.value.set(...flat(jet.entry), scale * renderer.getPixelRatio(), 0)
    if (jet.on) { const p = jet.p.array, m = (jet.geo.drawRange.count / 6 + 1) * 2; for (let i = 0; i < m; i++) grow(B[jet.o.array[i]], p[i * 3], p[i * 3 + 1], 0, 0.2) }
    for (let i = 0; i < 2; i++) if (this.layers[i].visible) this.bound(i, camera, s.x, s.y, B[i], scale * renderer.getPixelRatio())
    renderer.setRenderTarget(this.rt); renderer.clear(); renderer.render(this.stage, camera); renderer.setRenderTarget(null)
  }
}

// ---- The surface of the wine in the glass: a small round pool with real travelling waves. ----
const M = 36
export class Waves {
  constructor() { this.a = new Float32Array(M * M); this.b = new Float32Array(M * M); this.energy = 0; this.on = []; for (let j = 1; j < M - 1; j++) for (let i = 1; i < M - 1; i++) if (Math.hypot(i - (M - 1) / 2, j - (M - 1) / 2) < M / 2 - 1) this.on.push(j * M + i); this.in = new Uint8Array(M * M); for (const k of this.on) this.in[k] = 1 }
  calm() { this.a.fill(0); this.b.fill(0); this.energy = 0 }
  // Press the surface at x, z (in radii) with a blow of this strength.
  hit(x, z, power, wide = 1.5) {
    const cx = (x * 0.45 + 0.5) * (M - 1), cz = (z * 0.45 + 0.5) * (M - 1), r = Math.ceil(wide * 2)
    for (let j = Math.max(1, (cz | 0) - r); j <= Math.min(M - 2, (cz | 0) + r); j++) for (let i = Math.max(1, (cx | 0) - r); i <= Math.min(M - 2, (cx | 0) + r); i++) {
      const k = j * M + i
      if (this.in[k]) this.b[k] -= power * Math.exp(-((i - cx) ** 2 + (j - cz) ** 2) / (wide * wide))
    }
  }
  step(dt, R) {
    if (this.energy < 1e-5 && !this.b.some((v) => v)) return
    const { a, b, on } = this, cell = (2 * R) / (M - 1), n = Math.max(1, Math.ceil((dt * 27 * 1.5) / cell)), h = dt / n, c = Math.min(0.45, ((27 * h) / cell) ** 2), fade = Math.exp(-2.6 * h), soft = 0.012
    let e = 0
    for (let s = 0; s < n; s++) {
      for (const k of on) {
        const m = a[k], l = this.in[k - 1] ? a[k - 1] : m, r = this.in[k + 1] ? a[k + 1] : m, u = this.in[k - M] ? a[k - M] : m, d = this.in[k + M] ? a[k + M] : m
        b[k] = (b[k] + (l + r + u + d - 4 * m) * c) * fade
      }
      let mean = 0
      for (const k of on) { a[k] += b[k]; mean += a[k] }
      mean /= on.length; e = 0
      for (const k of on) {
        let v = a[k] - mean
        const l = this.in[k - 1] ? a[k - 1] : v, r = this.in[k + 1] ? a[k + 1] : v, u = this.in[k - M] ? a[k - M] : v, d = this.in[k + M] ? a[k + M] : v
        v += (l + r + u + d - 4 * v) * soft; a[k] = Math.max(-1.6, Math.min(1.6, v)); e += v * v
      }
    }
    this.energy = e / on.length
    if (this.energy < 1e-7) this.calm()
  }
  // Height at x, z (in radii), leaving its slope per radius in gx, gz.
  at(x, z) {
    const fx = clamp((x * 0.45 + 0.5) * (M - 1), 1, M - 2.01), fz = clamp((z * 0.45 + 0.5) * (M - 1), 1, M - 2.01), i = fx | 0, j = fz | 0, p = fx - i, q = fz - j, k = j * M + i, { a, in: on } = this
    const A = a[k], B = on[k + 1] ? a[k + 1] : A, C = on[k + M] ? a[k + M] : A, D = on[k + M + 1] ? a[k + M + 1] : A, s = 0.45 * (M - 1)
    this.gx = ((B - A) * (1 - q) + (D - C) * q) * s; this.gz = ((C - A) * (1 - p) + (D - B) * p) * s
    return (A * (1 - p) + B * p) * (1 - q) + (C * (1 - p) + D * p) * q
  }
}
