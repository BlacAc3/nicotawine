import { Color, DirectionalLight, PerspectiveCamera, Scene, WebGLRenderer } from 'three'
import { LIGHT, studio } from './materials.js'
import { makeBottle, makeShadow } from './props.js'

// One bottle that turns. Used by the product page and to photograph the shop shelf.
export class BottleViewer {
  constructor(canvas, wine, { ground = LIGHT, reduced = false, still = false }) {
    this.canvas = canvas; this.reduced = reduced
    const r = (this.renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true, preserveDrawingBuffer: still }))
    r.setClearColor(0, 0); r.setPixelRatio(still ? 1 : Math.min(devicePixelRatio, 2))
    this.scene = new Scene(); this.scene.environment = studio(r)
    const key = new DirectionalLight('#fff', 1.3); key.position.set(-10, 18, 22); this.scene.add(key)
    this.b = makeBottle(wine, new Color(ground)); this.scene.add(this.b.group)
    const sh = makeShadow('#3a2c30', 16, 8); sh.material.opacity = 0.45; sh.position.set(0.8, 0.02, 0.3); this.scene.add(sh)
    this.camera = new PerspectiveCamera(20, 1, 10, 600)
    this.angle = reduced || still ? 0 : -1.6; this.target = 0
  }
  size(w, h, tall = 44, below = 7.5) {
    this.renderer.setSize(w, h, false)
    const c = this.camera; c.aspect = w / h
    const d = Math.max(tall, 11 / c.aspect) / 2 / Math.tan((10 * Math.PI) / 180)
    c.position.set(0, tall / 2 - below + d * 0.06, d); c.lookAt(0, tall / 2 - below, 0); c.updateProjectionMatrix()
    this.draw()
  }
  draw() { this.b.group.rotation.y = this.angle; this.renderer.render(this.scene, this.camera) }
  turn(by) { this.target += by; this.run() }
  run() {
    if (this.raf) return
    const step = () => {
      const d = this.target - this.angle
      this.angle += this.reduced ? d : d * 0.11
      this.draw()
      this.raf = Math.abs(d) > 0.002 ? requestAnimationFrame(step) : 0
    }
    this.raf = requestAnimationFrame(step)
  }
  dispose() {
    cancelAnimationFrame(this.raf)
    this.scene.traverse((o) => { o.geometry?.dispose(); if (o.material) { o.material.map?.dispose(); o.material.dispose() } })
    this.scene.environment.dispose(); this.renderer.dispose(); this.renderer.forceContextLoss()
  }
}
