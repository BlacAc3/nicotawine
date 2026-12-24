import { Color, DirectionalLight, PerspectiveCamera, Scene, Vector3, WebGLRenderer } from 'three'
import { look } from '../data/styles.js'
import { LIGHT, studio } from './materials.js'
import { makeBottle, makeGlass, makeShadow } from './props.js'
import { Play, REST } from './play.js'
import { steady } from './ripples.js'
import { barrel, corkProp, corkscrew, grapeCluster } from './objects.js'

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v))
const mix = (a, b, t) => a + (b - a) * t
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t) }
const RAD = Math.PI / 180

// Where the camera looks at each stop: centre x, y and the width, height that must fit (cm).
// side: which half of a wide screen the models take. The text gets the other half.
export const stops = [
  { id: 'pour', box: [4.6, 15.6, 32, 34], tallBox: [2.9, 14.6, 30, 30], side: 0, pitch: 9 },
  { id: 'choose', box: [5.2, 15.4, 14, 33], side: -1, pitch: 3 },
  { id: 'growers', box: [-6.6, 14, 17, 25], side: 1, pitch: 9 },
  { id: 'taste', box: [-5.8, 12.4, 15, 26], side: -1, pitch: 17 },
  { id: 'ready', box: [0, 15.5, 23, 33], side: 1, pitch: 8 },
  { id: 'pair', box: [0, 15.5, 23, 33], side: -1, pitch: 8 },
  { id: 'cellar', box: [5.2, 17.5, 13, 27], tallBox: [5.2, 15, 13, 32], side: 1, pitch: 2 },
]
const LAST_STORY = 4
const TAKES = 6 // frames in the hidden rehearsal: pour, shake, overflow
const GX = -5.8, BX = 5.2
const PALE = new Color(LIGHT), WARM = new Color('#ffcf87').multiplyScalar(1.25)

// Live objects that drift past, in fractions of the screen: [wide x, y, size], [stacked x, y, size]
const drifters = [
  { stop: 1, make: corkscrew, wide: [0.5, 0.66, 0.36], tall: [0.88, 0.36, 0.17], rot: [0.25, 0.3, -0.42], spin: 0.9 },
  { stop: 1, make: corkProp, wide: [0.455, 0.27, 0.12], tall: [0.84, 0.17, 0.06], rot: [0.5, 0, 0.9], spin: 1.6 },
  { stop: 2, make: grapeCluster, wide: [0.94, 0.4, 0.4], tall: [0.92, 0.23, 0.19], rot: [0.1, 0, 0.12], spin: 0.6 },
  { stop: 6, make: barrel, wide: [0.96, 0.8, 0.52], tall: [0.94, 0.37, 0.2], rot: [0.5, 0, 0.32], spin: 0.35 },
]
const grapeColour = { white: '#868f36', rose: '#8f3650', sparkling: '#8d9240', fruit: '#8d9240' }, dark = '#4a0f38'

export class WineScene {
  constructor(canvas, { reduced, onFrame, onPlay, stops: own = stops, props = drifters }) {
    this.stops = own; this.turned = 0; this.glide = false // turned: how far the visitor has turned the bottle; glide: bottles slide in while standing too
    this.reduced = reduced; this.onFrame = onFrame; this.onPlay = onPlay;
    const r = (this.renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' }))
    r.setClearColor(0, 0)
    this.maxDpr = matchMedia('(pointer: coarse)').matches ? 1.75 : 2
    this.dpr = Math.min(devicePixelRatio || 1, this.maxDpr)
    this.scene = new Scene()
    const key = new DirectionalLight('#fff', 1.3); key.position.set(-10, 18, 22); this.scene.add(key)
    this.camera = new PerspectiveCamera(24, 1, 5, 900)
    this.back = PALE.clone(); this.edge = new Color('#4f4146')
    this.bottles = new Map(); this.glasses = new Map()
    this.shB = makeShadow('#3a2c30', 18, 8.5); this.shG = makeShadow('#3a2c30', 14, 6.5); this.tint = makeShadow('#6d1128', 12, 5)
    this.scene.add(this.shB, this.shG, this.tint)
    this.play = new Play(this.scene, this.back, reduced); this.play.at = GX; steady(this.play)
    this.slide = this.slideV = this.slideA = 0; this.way = 1; this.viewW = 70
    this.T = 0; this.holds = own.map(() => 0); this.time = 0
    this.phase = 0; this.omega = 0; this.amp = 0; this.kick = 0; this.spin = 0; this.v = 0
    this.drift = props.map((d) => ({ ...d, obj: null }))
    this.want = {}; this.tmp = new Vector3()
    this.loop = this.loop.bind(this)
  }

  bottle(w) {
    let b = this.bottles.get(w.slug)
    if (!b) { b = makeBottle(w, this.back); b.group.visible = false; this.scene.add(b.group); this.bottles.set(w.slug, b) }
    return b
  }
  // Every drink has a glass of its own, because the glass holds its colour.
  glass(w) {
    let g = this.glasses.get(w.slug)
    if (!g) { g = makeGlass(look(w), this.back, this.edge); g.group.visible = false; this.scene.add(g.group); this.glasses.set(w.slug, g) }
    return g
  }
  show(w, auto) {
    if (this.b) { this.b.group.visible = false; this.g.group.visible = false }
    this.wine = w
    this.b = this.bottle(w); this.g = this.glass(w)
    this.b.group.visible = this.g.group.visible = true
    this.tint.material.color.set(this.g.style.dot)
    this.play.serve(this.b, this.g, auto)
  }
  // Build and upload the next pair before it moves, not in the middle of its entrance.
  ready(w) { const b = this.bottle(w); this.glass(w); b.group.traverse((o) => o.material?.map && this.renderer.initTexture(o.material.map)) }
  // way: 1 brings the next wine in from the right, -1 from the left
  setWines(want, way = 1) { this.want = want; this.way = way; this.dirty = true }
  // Clear up and bring in a fresh glass, the same way a new wine arrives.
  again() { if (!this.next) { this.next = this.wine; this.spin = 0.0001; this.play.wipe() } }
  swirl() { this.kick = 11; this.dirty = true }

  // Page geometry is read once per resize, never while scrolling.
  measure(sections, copies) {
    const W = document.documentElement.clientWidth, vh = sections[0].firstElementChild.clientHeight
    const canvasH = this.renderer.domElement.clientHeight
    this.W = W; this.vh = vh; this.canvasH = canvasH
    this.wide = matchMedia('(min-aspect-ratio: 1/1)').matches
    const y = scrollY
    this.tops = sections.map((s) => s.getBoundingClientRect().top + y)
    this.heights = sections.map((s) => s.offsetHeight)
    this.regions = copies.map((c) => {
      if (this.wide) return vh < 480 && c.classList.contains('corners') ? { cy: 0.44, h: 0.68, w: 0.5 } : { cy: 0.53, h: 0.84, w: 0.5 }
      let top = 60, bottom = Math.max(vh * 0.3, vh - c.offsetHeight - 34)
      if (c.classList.contains('corners')) { // words above and below: use the gap between them
        const at = c.getBoundingClientRect().top - c.parentElement.getBoundingClientRect().top
        const [a, b] = [...c.children].filter((e) => e.offsetHeight).map((e) => e.getBoundingClientRect()), y0 = c.getBoundingClientRect().top - at
        top = a.bottom - y0 + 6; bottom = Math.max(top + vh * 0.25, b.top - y0 - 78); top += 26
      }
      return { cy: (top + bottom) / 2 / vh, h: (bottom - top) / vh, w: 0.95 }
    })
    // Setting the size wipes the picture, so only when it really changed, and then draw at once.
    const size = [W, canvasH, this.dpr].join(), again = size !== this.size
    if (again) { this.size = size; this.renderer.setPixelRatio(this.dpr); this.renderer.setSize(W, canvasH, false) }
    this.camera.aspect = W / canvasH
    this.dirty = true
    if (again && this.wine && !this.rest && !this.covered) this.loop(performance.now())
  }

  // Gets the opening scene ready in small pieces, behind the loading screen: built, its shaders compiled,
  // drawn once so the graphics card holds it, then a short pour and spill nobody sees. Only the first wine:
  // every label the visitor has to wait for is a longer loading screen. The others follow in stock().
  async prepare(dead, wine, onStep) {
    const { renderer: r, scene, camera } = this, { fluid } = this.play, todo = []
    r.setRenderTarget(fluid.rt); const shaders = [r.compileAsync(fluid.stage, camera)]; r.setRenderTarget(null)
    const prop = (o) => () => { o.obj = o.make(); o.obj.visible = false; scene.add(o.obj) }
    // One model of every kind first: their shaders then compile in the background while the rest is built.
    todo.push(() => { scene.environment = studio(r) }, () => this.bottle(wine), () => this.glass(wine), ...this.drift.map(prop))
    todo.push(() => { shaders.push(r.compileAsync(scene, camera)) })
    todo.push(() => Promise.race([this.warm(wine), new Promise((k) => setTimeout(k, 4000))])) // its label; a very slow one follows by itself
    todo.push(() => Promise.all(shaders), () => this.touch())
    for (let i = 0; i < TAKES; i++) todo.push(() => this.rehearse(i, wine))
    // Work for a while, then let the screen draw. A pause after every step would cost more than the steps.
    const breathe = () => new Promise((k) => { const c = new MessageChannel(); c.port1.onmessage = () => { c.port1.close(); k() }; c.port2.postMessage(0) })
    let done = 0, since = 0
    for (const job of todo) {
      if (performance.now() - since > 40) { await breathe(); if (dead()) return; since = performance.now() }
      await job(); if (dead()) return
      onStep(++done / todo.length)
    }
    this.rehearse(-1)
  }
  // Builds a wine's bottle and glass and waits for its label. Asking twice is fine.
  warm(w) {
    const got = (this.warmed ||= new Map())
    if (!got.has(w.slug)) got.set(w.slug, (async () => {
      const b = this.bottle(w); this.glass(w); await b.ready
      if (this.gone) return
      b.group.traverse((o) => o.material?.map && this.renderer.initTexture(o.material.map))
      await this.renderer.compileAsync(this.scene, this.camera)
      b.warm = true
    })())
    return got.get(w.slug)
  }
  // The other wines, one at a time, whenever the page has a moment to spare.
  async stock(wines) {
    for (const w of wines) {
      await new Promise((k) => (window.requestIdleCallback ? requestIdleCallback(k, { timeout: 1500 }) : setTimeout(k, 120)))
      if (this.gone) return
      await this.warm(w)
    }
  }
  // Brings in wines once their labels are here. Until then the ones on show stay.
  bring(want, way) {
    this.goal = want
    const set = () => { if (this.goal === want && !this.gone) this.setWines(Object.fromEntries(Object.entries(want).map(([k, w]) => [k, this.bottles.get(w.slug)?.warm ? w : this.want[k]])), way) }
    set()
    for (const w of new Set(Object.values(want))) if (!this.bottles.get(w.slug)?.warm) this.warm(w).then(set)
  }
  // Draw everything once, unseen, so the graphics card already holds it.
  touch() {
    const was = []
    this.scene.traverse((m) => { was.push([m, m.visible, m.frustumCulled]); m.visible = true; m.frustumCulled = false })
    this.renderer.render(this.scene, this.camera)
    for (const [m, v, f] of was) { m.visible = v; m.frustumCulled = f }
  }
  rehearse(i, w) {
    const p = this.play
    if (i === 0) {
      this.rest = { onFrame: this.onFrame, onPlay: this.onPlay, max: p.fluid.max }; this.onFrame = this.onPlay = null
      this.last = this.sim = performance.now(); this.back2 = this.tops && scrollY < this.vh * 0.2 && !this.covered && window.vine
    }
    if (i < 0) {
      if (!this.rest) return
      Object.assign(this, { onFrame: this.rest.onFrame, onPlay: this.rest.onPlay, group: null, slow: 0, stillFor: 0, time: 0 }); p.fluid.max = this.rest.max; this.rest = null
      if (this.wine) { p.held = null; p.effort = p.idle = 0; p.th = REST; p.thV = p.bs = p.bv = p.gx = p.gz = p.vx = p.vz = p.sx = p.sz = p.wx = p.wz = p.tilt = 0; p.clear(); this.b.group.visible = this.g.group.visible = false; this.wine = null }
      return
    }
    if (!this.back2) return // the page opened somewhere else: the hero is not on screen
    if (i === 1) { p.auto = 0; p.held = 'bottle'; p.aim = p.th = 1.6; p.ml = p.cap * 0.5 }
    if (i > 2) { p.sx = 1.3 * (i % 4 < 2 ? 1 : -1); p.ml = Math.max(p.ml, p.cap * 0.8) }
    if (i > 4) p.ml = p.cap + p.area * 0.6
    this.loop((this.sim += 50))
  }
  start() {
    this.last = performance.now()
    this.renderer.setAnimationLoop(this.loop)
  }
  dispose() {
    this.gone = true; this.renderer.setAnimationLoop(null); this.play.fluid.dispose()
    this.scene.traverse((o) => { o.geometry?.dispose(); if (o.material) { o.material.map?.dispose(); o.material.dispose() } })
    this.scene.environment?.dispose(); this.renderer.dispose()
  }

  locate() {
    const y = scrollY, { tops, heights, vh } = this
    let a = 0
    for (let i = 1; i < tops.length; i++) if (y >= tops[i] - (i === LAST_STORY + 1 ? vh : 0)) a = i
    const past = y - tops[a], hold = clamp(past / Math.max(1, heights[a] - vh)), out = clamp((past - heights[a] + vh) / vh)
    const seen = past < heights[a]
    return { a, hold, out, seen, linked: a !== LAST_STORY && a !== tops.length - 1 }
  }

  loop(now) {
    if (!this.tops || !this.want.story || this.covered) { this.last = now; return }
    const dt = Math.min(0.05, Math.max(0.001, (now - this.last) / 1000)); this.last = now // never backwards, even when a resize redraws between frames
    const L = this.locate()
    this.onFrame?.(L)
    if (!L.seen) { this.away = true; return }
    this.time += dt
    // When nothing moves, the last picture is still right: save the battery.
    if (this.calm(L)) { this.play.idle += dt; return }

    // Which wine belongs here, and how to bring it on.
    const group = L.a <= LAST_STORY ? 'story' : L.a === 5 && L.out < 0.5 ? 'pair' : 'rare'
    const want = this.want[group], jump = this.group && (this.away || (group === 'story') !== (this.group === 'story'))
    const target = L.a + (L.linked ? L.out : 0)
    if (!this.wine || jump) {
      if (this.wine !== want) this.show(want, group === 'story' && target < 0.2)
      this.T = target; this.spin = 0
    } else if (this.wine !== want && !this.next) { this.next = want; this.spin = 0.0001; this.play.wipe(); this.ready(want) }
    this.group = group; this.away = false
    if (this.next) {
      const before = this.spin
      this.spin = Math.min(1, this.spin + dt / (this.reduced ? 0.01 : this.T < 0.4 || this.glide ? 1.25 : 0.75))
      if (before < 0.5 && this.spin >= 0.5) this.show(this.want[group], this.T < 0.2)
      if (this.spin >= 1) { this.spin = 0; this.next = null }
    }

    const damp = (k) => 1 - Math.exp(-k * dt)
    const oldT = this.T + this.holds[L.a] * 0.6
    this.T = this.reduced ? Math.round(target) : mix(this.T, target, damp(6))
    this.holds.forEach((h, i) => { const t = i < L.a ? 1 : i > L.a ? 0 : L.hold; this.holds[i] = this.reduced ? t : mix(h, t, damp(6)) })
    const v = Math.abs(this.T + this.holds[L.a] * 0.6 - oldT) / Math.max(dt, 0.004)
    this.v = mix(this.v, v, damp(8))

    this.moving = Math.abs(target - this.T) + Math.abs(L.hold - this.holds[L.a])

    this.govern(dt) // before drawing: a new size wipes the picture
    this.pose(dt, damp)
    this.frame(dt)
    this.play.froth.u.uPx.value = this.scale * this.renderer.getPixelRatio(); this.play.fluid.render(this.renderer, this.camera, this.at, this.scale)
    this.renderer.render(this.scene, this.camera)
    if (this.onPlay) this.report()
  }

  calm(L) {
    const p = this.play, y = scrollY, was = this.seenAt, same = was && was.y === y && was.want === this.want && !this.dirty
    this.seenAt = { y, want: this.want }; this.dirty = false
    const busy = !same || !this.wine || this.spin || this.next || this.moving > 2e-4 || this.v > 2e-3 || this.amp > 2e-3 || this.kick || this.g.style.bubbles || p.busy(L.a === 0)
    this.stillFor = busy ? 0 : (this.stillFor || 0) + 1
    return this.stillFor > 20
  }

  pose(dt, damp) {
    const { T, holds, b, g, play } = this
    const seg = (i) => smooth(0, 1, T - i)
    const [e01, e12, e23, e34, , e56] = [0, 1, 2, 3, 4, 5].map(seg)
    const H = b.spec.H, gH = g.spec.H, s = g.style

    // The light behind the bottle turns to candle colour for the rare section.
    this.back.copy(PALE).lerp(WARM, e56)

    // Bottle: described by its mouth and its tilt, so the pour always lands in the glass.
    // Changing wine in the hero: the pair glides off and the next one glides in, wine swaying.
    const near = 1 - smooth(0.1, 0.5, T), run = this.glide ? 1 : near, far = this.viewW / 2 + 24
    const gone = this.spin < 0.5 ? (this.spin * 2) ** 2.4 : -((2 - this.spin * 2) ** 2.4)
    const slide = this.spin && !this.reduced ? -this.way * far * gone * run : 0
    const jumped = Math.abs(slide - this.slide) > far * 0.9, sv = jumped ? this.slideV : (slide - this.slide) / Math.max(dt, 0.004)
    this.slideA = mix(this.slideA, clamp((sv - this.slideV) / Math.max(dt, 0.004), -1100, 1100), 0.4)
    if (Math.abs(this.slideA) < 1) this.slideA = 0
    this.slide = slide; this.slideV = sv
    play.step(dt, { hero: T < 0.3 && !slide, story: T > 0.3, slideA: this.slideA, time: this.time })
    const pouring = smooth(62 * RAD, 82 * RAD, play.th)
    const th = play.th * (1 - e01)
    const mouthX = mix(GX + 2.5, BX, e01) + slide * 1.12, mouthY = mix(mix(Math.max(gH + 5, 28.5), gH + 3, pouring), H, e01) + Math.sin(e01 * Math.PI) * 5
    const away = 48 * e12 * (1 - e34)
    const turn = this.spin * Math.PI * 2 * (1 - run) + this.turned * e01 + e01 * Math.PI * 2 + (T < 3 ? mix(0, mix(-0.5, 0.45, holds[1]), e01) * (1 - e12) : 0)
      + (T > 5 ? e56 * mix(-0.3, 0.3, holds[6]) : -0.12 * e34)
    b.group.rotation.set(0, 0, th); b.group.rotateY(turn)
    b.group.position.set(mouthX + H * Math.sin(th) + away, mouthY - H * Math.cos(th), 0)
    b.group.visible = away < 47
    b.cap.visible = T > 4.5
    const bu = b.glassMat.userData.u
    this.tmp.set(Math.sin(play.bs), Math.cos(play.bs), 0).applyQuaternion(b.group.quaternion.clone().invert())
    bu.uUp.value.copy(this.tmp)
    const full = b.spec.fills[b.wine.fill ?? 0], poured = Math.max(b.spec.fills[3], b.spec.label[1] + 2.5)
    bu.uLevel.value = mix(play.bottleLevel, T > 4.5 ? full : poured, e01)

    // Swirl: driven by scrolling, by the button, and gently by itself at the swirl stop.
    this.kick = Math.max(0, this.kick - dt * 5)
    const here = e23 * (1 - e34)
    const drive = this.reduced ? 0 : Math.min(9.5, this.v * 7 * (T < 1 ? 0.3 : 1) + here * 5.2 + this.kick) * (1 - 0.75 * e12 * (1 - e23))
    this.omega = mix(this.omega, drive, damp(drive > this.omega ? 4 : 1.7))
    this.phase += Math.max(this.omega, this.amp > 0.01 ? 3.5 : 0) * dt
    this.amp = mix(this.amp, Math.min(0.62, this.omega ** 2 * 0.0085), damp(3))
    const orbit = 0.95 * Math.min(1, this.omega / 6), cx = Math.cos(this.phase), cz = Math.sin(this.phase)

    // Look: the glass is lifted and tilted while the wine stays level.
    const tilt = 42 * RAD * e12 * (1 - e23) * mix(0.55, 1, holds[2]) + play.tilt * near
    const py = gH * 0.62, lift = 1.2 * Math.abs(Math.sin(tilt)) + 0.12 * Math.abs(play.gx)
    const gx = GX + orbit * cx - 45 * e56 + play.gx + slide
    g.group.rotation.set(0, 0, tilt - orbit * cx * 0.035); g.group.rotateX(orbit * cz * 0.035)
    g.group.position.set(gx + py * Math.sin(tilt), lift + py * (1 - Math.cos(tilt)), orbit * cz + play.gz)
    g.group.visible = e56 < 0.98
    const shrink = this.spin && run < 0.5 ? 1 - 0.25 * Math.sin(this.spin * Math.PI) : 1
    g.group.scale.setScalar(shrink)

    const ml = play.ml, { room } = play, soft = (v) => room * Math.tanh(v / room)
    const sx = -Math.tan(tilt) + soft(play.sx) + this.amp * cx, sz = soft(play.sz) + this.amp * cz
    play.shape.sx = sx; play.shape.sz = sz
    g.setLiquid(ml, sx, sz, this.amp * 0.05, this.time, near > 0.01 ? play.waves : null, play.bulge, play.climb)
    g.film.userData.step(dt, g.line, play.fade, (a, size) => near > 0.5 && play.waves.hit(Math.cos(a) * 0.86, Math.sin(a) * 0.86, 0.012 * size, 1.3))
    const G = (this.at = this.at || { x: gx, z: 0 }), px = g.group.position
    G.u = slide ? 0 : clamp((px.x - G.x) / Math.max(dt, 0.004), -160, 160); G.w = clamp((px.z - G.z) / Math.max(dt, 0.004), -160, 160)
    G.x = px.x; G.y = px.y; G.z = px.z; G.tilt = tilt
    if (T < 0.35) play.flowOn(dt, { x: mouthX - (b.spec.neck - 0.16) * Math.cos(th), y: mouthY - (b.spec.neck - 0.16) * Math.sin(th) }, G)

    // Shadows, including the coloured light that wine throws on a table.
    const bx = b.group.position.x - Math.sin(th) * H * 0.4, by = b.group.position.y + Math.cos(th) * 2
    this.shB.position.set(bx + 1.5, 0.02, 0.5); this.shB.scale.setScalar(1 + by * 0.02)
    this.shB.material.opacity = 0.42 * clamp(1 - by / 26) * (1 - e56 * 0.6); this.shB.visible = b.group.visible
    this.shG.position.set(g.group.position.x + 1, 0.03, 0.5); this.shG.material.opacity = 0.34 * (1 - Math.sin(tilt) * 0.7)
    this.tint.position.set(g.group.position.x + 3.6, 0.04, 1.6); this.tint.material.opacity = 0.5 * Math.min(1.15, ml / s.pour) * (1 - Math.sin(tilt) * 0.7)
    this.shG.visible = this.tint.visible = g.group.visible
  }

  frame() {
    const { T, W, canvasH, vh, camera: c, wide } = this
    const { stops } = this, i = Math.min(stops.length - 1, Math.floor(T)), j = Math.min(stops.length - 1, i + 1), e = smooth(0, 1, T - i)
    const need = (k) => {
      const { side, pitch } = stops[k], box = (!wide && stops[k].tallBox) || stops[k].box, r = this.regions[k]
      const tall = Math.max(box[3] / r.h, (box[2] / r.w) * (vh / W)) // world height shown over one viewport
      return [box[0], box[1], tall, wide ? 0.5 + (side ? side * 0.215 : 0.035) : 0.5, r.cy, pitch]
    }
    const A = need(i), B = need(j), [x, y, tall, cx, cy, pitch] = A.map((a, k) => mix(a, B[k], e))
    this.viewW = (tall * W) / vh; this.scale = vh / tall
    const full = (tall * canvasH) / vh, tan = Math.tan((c.fov / 2) * RAD), d = full / 2 / tan, p = pitch * RAD
    c.position.set(x, y + Math.sin(p) * d, Math.cos(p) * d)
    c.lookAt(x, y, 0)
    c.near = d * 0.3; c.far = d * 3
    const fy = (cy * vh) / canvasH
    c.setViewOffset(W, canvasH, (0.5 - cx) * W, (0.5 - fy) * canvasH, W, canvasH)
    this.centre = [cx, cy]

    for (const o of this.drift) {
      const rel = o.stop - T - this.holds[o.stop] * 0.14
      const near = Math.abs(rel) < 1.15 && (o.stop < 5 ? T < 4.6 : T > 4.6)
      if (!near) { if (o.obj) o.obj.visible = false; continue }
      if (!o.obj) { o.obj = o.make(); this.scene.add(o.obj) }
      const [fx, fyy, full] = wide ? o.wide : o.tall, size = wide ? full : full * Math.min(1, this.regions[o.stop].h / 0.42)
      const m = o.obj, depth = -8
      m.visible = true
      m.scale.setScalar((size * tall) / m.userData.size)
      const ox = (fx - cx) * tall * (W / vh), oy = (cy - (fyy + rel * 1.1)) * tall
      m.position.set(x + ox, y + oy * Math.cos(p) + depth * Math.sin(p), -oy * Math.sin(p) + depth * Math.cos(p))
      m.rotation.set(o.rot[0], o.rot[1] + rel * 2.2 * o.spin, o.rot[2] + rel * 0.25)
      if (m.userData.berries) m.userData.berries.color.set(grapeColour[this.wine.group] || dark)
    }
  }

  // Tell the page where the bottle and glass are on screen, so hands and notes can follow them.
  report() {
    const { T, b, g, W, canvasH, camera, tmp } = this
    if (T > 0.6 || !this.scale) { if (!this.quiet) { this.quiet = true; this.onPlay({ opacity: 0 }) } return }
    this.quiet = false
    const at = (o, x, y) => { tmp.set(x, y, 0).applyMatrix4(o.matrixWorld).project(camera); return { x: ((tmp.x + 1) / 2) * W, y: ((1 - tmp.y) / 2) * canvasH } }
    const flat = (x, y) => { tmp.set(x, y, 0).project(camera); return { x: ((tmp.x + 1) / 2) * W, y: ((1 - tmp.y) / 2) * canvasH } }
    const B = b.group, turn = B.rotation.y; B.rotation.y = 0; B.updateMatrixWorld()
    const mouth = at(B, 0, b.spec.H), base = at(B, 0, 0); B.rotation.y = turn
    const { H } = b.spec, my = Math.max(g.spec.H + 5, 28.5), s = Math.sin(RAD * 58), c = Math.cos(RAD * 58), along = H * 0.62
    this.hit = { mouth, base, foot: at(g.group, 0, 0), rim: at(g.group, 0, g.spec.H), half: b.spec.r * this.scale, bowl: g.spec.r * this.scale,
      note: flat(GX + 2.5 + along * s + (b.spec.r + 1.2) * c, my - along * c + (b.spec.r + 1.2) * s), hud: flat(GX, this.wide ? -1.4 : -2),
      gauge: flat(GX - g.spec.r - 1.1, g.spec.H), low: flat(GX, g.table.y0).y, level: flat(GX, this.play.level).y, proper: flat(GX, g.table.levelFor(g.style.pour)).y }
    this.onPlay({ hit: this.hit, play: this.play, opacity: clamp(1 - T * 4) * (this.spin && !this.reduced ? Math.abs(1 - this.spin * 2) ** 2 : 1) })
  }

  // Lower the resolution if the device can't keep up.
  govern(dt) {
    this.slow = (this.slow || 0) + (dt > 0.026 ? 1 : -0.6)
    if (this.slow < 0) this.slow = 0
    if (this.slow > 45 && this.dpr > 1) {
      this.dpr = Math.max(1, this.dpr - 0.35); this.slow = 0
      this.size = [this.W, this.canvasH, this.dpr].join(); this.renderer.setPixelRatio(this.dpr); this.renderer.setSize(this.W, this.canvasH, false)
    }
  }
}
