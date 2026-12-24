import { WineScene } from './scene.js'

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v))
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t) }
// Two poses, the same two the hero moves between: pouring, and standing beside a glass of the wine.
const stops = [
  { id: 'pour', box: [4.6, 15.6, 32, 35], side: 0, pitch: 9 },
  { id: 'stand', box: [-0.4, 16.2, 23, 34], side: 0, pitch: 4 },
]
const FRONT = 0.5 // undoes the slight turn the story gives a standing bottle

// The hero's scene, with its pouring and spilling untouched, driven by buttons instead of scrolling.
export class CellarScene extends WineScene {
  constructor(canvas, opts) {
    super(canvas, { ...opts, stops: stops.map((s) => ({ ...s })), props: [] })
    this.glide = true; this.pouring = false; this.turned = this.aim = FRONT; this.keep = null
    Object.assign(this, { tops: [0], heights: [0], wide: false, holds: Array(7).fill(0) }) // the hero's poses read all seven stops
  }
  locate() { return { a: 0, hold: 0, out: this.pouring ? 0 : 1, seen: true, linked: true } }

  // top, bottom: pixels of the canvas that the page's own words and buttons cover.
  // foot: room under the glass for the words that belong to it while pouring.
  fit(top, bottom, foot = 0) {
    const c = this.renderer.domElement, W = c.clientWidth, h = c.clientHeight
    if (!W || !h) return
    this.W = W; this.vh = this.canvasH = h; this.camera.aspect = W / h
    this.stops[0].box = W < h ? [1.9, 15.6, 43.4, 35] : stops[0].box // on a phone: the scale on the left and the whole bottle on the right
    this.regions = [bottom + foot, bottom].map((b) => ({ cy: (top + h - b) / 2 / h, h: (h - top - b) / h, w: 0.95 }))
    const size = [W, h, this.dpr].join(), again = size !== this.size
    if (again) { this.size = size; this.renderer.setPixelRatio(this.dpr); this.renderer.setSize(W, h, false) }
    this.dirty = true
    if (again && this.wine && !this.covered) this.loop(performance.now()) // a new size wipes the picture
  }

  async open(w) {
    const { studio } = await import('./materials.js')
    this.scene.environment = studio(this.renderer)
    await this.load(w); this.want = { story: w }
    const r = this.renderer, { fluid } = this.play
    r.setRenderTarget(fluid.rt); const a = r.compileAsync(fluid.stage, this.camera); r.setRenderTarget(null)
    await Promise.all([a, r.compileAsync(this.scene, this.camera)]); this.touch()
  }
  async load(w) {
    const b = this.bottle(w); this.glass(w); await b.ready
    if (this.gone || this.bottles.get(w.slug) !== b) return
    b.group.traverse((o) => o.material?.map && this.renderer.initTexture(o.material.map))
  }
  // Brings in a wine once its labels are here, then gets its neighbours ready and lets the others go.
  async go(w, way, near) {
    this.goal = w; this.keep = new Set([w, ...near].map((x) => x.slug))
    await this.load(w)
    if (this.gone || this.goal !== w) return
    this.setWines({ story: w }, way)
    for (const n of near) { await new Promise((k) => setTimeout(k, 350)); if (this.gone || this.goal !== w) return; await this.load(n) }
  }
  tidy() {
    const free = (o) => { this.scene.remove(o); o.traverse((m) => { m.geometry?.dispose(); if (m.material) { m.material.map?.dispose(); for (const u of Object.values(m.material.uniforms || {})) if (u.value?.isDataTexture) u.value.dispose(); m.material.dispose() } }) }
    const stays = (slug) => this.keep.has(slug) || slug === this.wine.slug || slug === this.want.story.slug
    for (const [slug, b] of this.bottles) if (!stays(slug)) { this.bottles.delete(slug); free(b.group) }
    for (const [slug, g] of this.glasses) if (!stays(slug)) { this.glasses.delete(slug); free(g.group) }
  }

  show(w, auto) { this.turned = this.aim = FRONT; super.show(w, auto) }
  turn(by) { if (!this.pouring) { this.aim += by; this.dirty = true } }
  pour(on) { this.pouring = on; this.fresh = on; this.aim = FRONT + Math.round((this.aim - FRONT) / 6.28318) * 6.28318; this.dirty = true }

  pose(dt, damp) {
    const { T, play, b, g } = this
    this.turned = this.reduced ? this.aim : this.turned + (this.aim - this.turned) * damp(11)
    if (Math.abs(this.aim - this.turned) > 1e-3) this.dirty = true
    // Uncorked for pouring: the show glass empties as the bottle lifts, then the first pour fills it.
    if (this.fresh && !this.spin) {
      if (T > 0.3) play.ml = g.style.pour * smooth(0.35, 0.95, T)
      else { this.fresh = false; play.serve(b, g, true) }
    }
    super.pose(dt, damp)
    b.cap.visible = T > 0.86; b.cap.position.y = Math.max(0, 0.985 - T) * 26
    const u = b.glassMat.userData.u.uLevel, e = smooth(0, 1, T)
    u.value = play.bottleLevel + (b.spec.fills[0] - play.bottleLevel) * e
    if (this.keep && !this.spin && !this.next && (this.bottles.size > this.keep.size || this.glasses.size > this.keep.size)) this.tidy()
  }
  dispose() { this.gone = true; super.dispose() }
}
