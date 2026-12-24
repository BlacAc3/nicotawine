import {
  BufferAttribute, BufferGeometry, CanvasTexture, Color, CylinderGeometry, DoubleSide, Group, LatheGeometry, Mesh, MeshBasicMaterial,
  MeshPhysicalMaterial, PlaneGeometry, Points, PointsMaterial, TorusGeometry, Vector2,
} from 'three'
import { bottles, bottlePoints, bowlTable, glasses, glassPoints, radiusAt } from './shapes.js'
import { canvasMap, loadImage, photoMap } from './label.js'
import { art, drawCapsule, drawLabel } from './artwork.js'
import { dress } from './dress.js'
import { crystalMaterial, paintMaterial, throughMaterial } from './materials.js'
import { makeFilm } from './film.js'

// Bottles of the same shape share one body.
const made = new Map()
const once = (key, make) => { if (!made.has(key)) made.set(key, make()); return made.get(key) }

// Foil pressed by hand over a wired cork: creased above y0, smooth below. Whole-number waves, so the creases meet all the way round.
function crumple(geo, y0) {
  const p = geo.attributes.position
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.atan2(z, x), k = Math.min(1, Math.max(0, (y - y0) / 0.5)) * Math.min(1, Math.hypot(x, z))
    const n = Math.abs(Math.sin(4 * a + 2.3 * y + 1.4 * Math.sin(3.1 * y))) + Math.abs(Math.sin(7 * a - 3.7 * y + Math.sin(2 * a))) * 0.8 + Math.abs(Math.sin(11 * a + 5.3 * y)) * 0.4
    const f = 1 + k * 0.05 * (n - 0.9); p.setXYZ(i, x * f, y, z * f)
  }
  geo.computeVertexNormals(); return geo
}
const finer = (pts) => pts.flatMap((p, i) => { const q = pts[i + 1]; if (!q) return [p]; const n = Math.max(1, Math.ceil(p.distanceTo(q) / 0.09)); return Array.from({ length: n }, (_, j) => p.clone().lerp(q, j / n)) })

// A real bottle: its traced outline, its own glass, wine, capsule and label.
// Swap in the finished drawing once its pictures have loaded.
const redraw = (map, cv) => { const c = map.image.getContext('2d'); c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, cv.width, cv.height); c.drawImage(cv, 0, 0); map.needsUpdate = true }

export function makeBottle(wine, back) {
  const own = dress[wine.slug], spec = own?.foil ? once(wine.shape + own.foil, () => ({ ...bottles[wine.shape], foil: own.foil })) : bottles[wine.shape], g = new Group()
  const glassMat = wine.paint ? paintMaterial(wine.paint) : throughMaterial({ back, mode: 'bottle', glass: wine.bottleGlass, wine: wine.liquid, rough: 0.08 })
  glassMat.userData.u.uLevel.value = spec.fills[0]
  g.add(new Mesh(once(spec, () => new LatheGeometry(bottlePoints(spec), 96)), glassMat))

  // Labels are cut from the bottle's own surface, so they follow its taper.
  const label = (map, y0, y1, arc, turn, clear) => {
    const pts = Array.from({ length: 25 }, (_, i) => { const y = y0 + ((y1 - y0) * i) / 24; return new Vector2(radiusAt(spec, y) + 0.025, y) })
    const m = new Mesh(new LatheGeometry(pts, 72, turn - arc / 2, arc), new MeshPhysicalMaterial({ map, color: '#b9b9b9', roughness: 0.8, specularIntensity: 0.25, transparent: !!clear }))
    g.add(m)
  }
  const [y0, y1] = spec.label, r = radiusAt(spec, (y0 + y1) / 2)
  let ready = Promise.resolve()
  if (own) ready = Promise.all(own.pieces.map((p) => { const m = photoMap(`/labels/${p.src}.webp`); label(m.map, p.y0, p.y1, p.a1 - p.a0, (p.a0 + p.a1) / 2, p.clear); return m.ready }))
  else if (wine.label.draw) {
    const cv = drawLabel(wine), map = canvasMap(cv)
    ready = Promise.all(art[wine.label.draw].images(wine).map((n) => n && loadImage(`/labels/${n}.webp`))).then((ims) => redraw(map, drawLabel(wine, ims)))
    label(map, y0, y1, ((y1 - y0) * cv.width) / cv.height / r * (wine.label.wide ?? 1), 0, true)
  }
  else { const p = photoMap(`/labels/${wine.slug}.webp`); ready = p.ready; label(p.map, y0, y1, (wine.label.arc ?? 224) * Math.PI / 180, 0, wine.label.cut) }

  const satin = new MeshPhysicalMaterial({ color: new Color(wine.capsule).multiplyScalar(0.72), roughness: 0.42, metalness: 0.25, specularIntensity: 0.45, side: DoubleSide })
  const split = spec.H - 1.2, pts = spec.points.filter(([, y]) => y >= spec.foil - 0.01).map(([x, y]) => new Vector2(x, y))
  const cut = (y) => new Vector2(radiusAt(spec, y), y), cap = new Group()
  // The foil over a sparkling cork is thicker on top and creased down to the wire.
  const lift = wine.wired ? 1.3 : 1.14, sleeve = (list) => wine.wired ? crumple(new LatheGeometry(finer(list), 144, Math.PI), spec.H * 0.885) : new LatheGeometry(list, 64)
  g.add(new Mesh(sleeve([cut(spec.foil), ...pts.filter((p) => p.y > spec.foil && p.y < split), cut(split)]), satin))
  if (wine.capsuleArt) {
    const a = spec.foil + 0.02, b = spec.H - 2.9, tall = (b - a) / (2 * Math.PI * radiusAt(spec, (a + b) / 2)), map = canvasMap(drawCapsule(tall))
    label(map, a, b, Math.PI * 2, 0, true)
    ready = Promise.all([ready, loadImage(`/labels/${wine.capsuleArt}-logo.webp`).then((im) => redraw(map, drawCapsule(tall, im)))])
  }
  cap.add(new Mesh(sleeve([cut(split), ...pts.filter((p) => p.y > split && p.x > 0.4).map((p) => new Vector2(p.x + 0.02, split + (p.y - split) * lift)), new Vector2(0, split + 1.2 * lift + 0.01)]), satin))
  g.add(cap)
  return { group: g, spec, wine, cap, glassMat, ready }
}

const ANG = 64, RINGS = 18, DOME = 0.42
// s: how the drink looks, from look() in styles.js
export function makeGlass(s, back, edge) {
  const spec = glasses[s.glassware], table = bowlTable(spec), g = new Group()
  const crystal = crystalMaterial(edge)
  const shell = new Mesh(new LatheGeometry(glassPoints(spec), 72), crystal)
  shell.renderOrder = 3
  const rim = new Mesh(new TorusGeometry(spec.rim, 0.05, 8, 72), crystal)
  rim.rotation.x = Math.PI / 2; rim.position.y = spec.H; rim.renderOrder = 4
  g.add(shell, rim)

  const bodyMat = throughMaterial({ back, wine: s.sigma, mode: 'body' })
  const body = new Mesh(new LatheGeometry(table.points, 64), bodyMat)
  const geo = new BufferGeometry()
  const n = 1 + ANG * RINGS
  const pos = new BufferAttribute(new Float32Array(n * 3), 3), nor = new BufferAttribute(new Float32Array(n * 3), 3), dep = new BufferAttribute(new Float32Array(n), 1)
  geo.setAttribute('position', pos).setAttribute('normal', nor).setAttribute('aDepth', dep)
  const idx = []
  for (let a = 0; a < ANG; a++) {
    const b = (a + 1) % ANG
    idx.push(0, 1 + b, 1 + a)
    for (let k = 0; k < RINGS - 1; k++) {
      const i = 1 + k * ANG
      idx.push(i + a, i + b, i + ANG + a, i + b, i + ANG + b, i + ANG + a)
    }
  }
  geo.setIndex(idx)
  const surfMat = throughMaterial({ back, wine: s.sigma, mode: 'surface', rough: 0.04 })
  surfMat.side = DoubleSide
  const surf = new Mesh(geo, surfMat)
  surf.frustumCulled = false
  const film = makeFilm(table, back, bodyMat.userData.u)
  g.add(body, surf, film)

  let bubbles
  if (s.bubbles) {
    const N = 70, bp = new Float32Array(N * 3), seed = Array.from({ length: N }, () => [Math.random(), Math.random() * 6.28, Math.random()])
    const bg = new BufferGeometry().setAttribute('position', new BufferAttribute(bp, 3))
    bubbles = new Points(bg, new PointsMaterial({ color: '#fffdf0', size: 0.13, transparent: true, opacity: 0.85, depthTest: false }))
    bubbles.renderOrder = 2; bubbles.frustumCulled = false
    bubbles.userData = { seed, bp }
    g.add(bubbles)
  }

  const u = bodyMat.userData.u.uTilt.value, brim = bodyMat.userData.u.uBrim.value, line = new Float32Array(ANG).fill(table.y0) // height of the wine against the glass
  return {
    group: g, spec, table, style: s, film, line,
    // ml: volume, (sx, sz): slope of the surface, dish: how far it bowls out when spinning
    // waves: the moving surface, if any; bulge: how far it swells above a full glass
    // climb: { a, h }, wine thrown up the wall at angle a
    setLiquid(ml, sx, sz, dish, time, waves, bulge = 0, climb = null) {
      const wet = ml > 0.4
      body.visible = surf.visible = wet
      if (bubbles) bubbles.visible = ml > 20
      if (!wet) { line.fill(table.y0); return table.y0 }
      const flat = table.levelFor(ml), R0 = table.at(flat), level = flat - (dish * R0 * R0) / 2
      u.set(sx, sz, dish, level)
      const P = pos.array, Q = nor.array, D = dep.array
      const wave = (x, z) => waves.at(x / R0, z / R0)
      // Over the rim, surface tension holds a dome: almost flat on top, rounding down to the edge of the glass.
      const edge = R0 + 0.1 * Math.min(1, bulge * 6), dome = (r) => (bulge > 0 ? bulge * (1 - Math.exp(-(edge - r) / DOME)) : 0)
      const run = (x, z, r, wall) => { const c = r > 0.01 && climb?.h > 0.01 ? (x * climb.x + z * climb.z) / r : 0; return c > 0 ? climb.h * c ** 8 * (r / wall) ** 7 : 0 }
      const put = (i, x, z, wall = 1) => {
        const r = Math.hypot(x, z)
        let y = level + sx * x + sz * z + dish * (x * x + z * z) + dome(r) + run(x, z, r, wall), wx = -0, wz = 0
        if (waves) { y += wave(x, z); wx = waves.gx / R0; wz = waves.gz / R0 }
        y = Math.min(y, spec.H + 0.75)
        const steep = r > 0.01 ? ((bulge > 0 ? (-bulge / DOME) * Math.exp(-(edge - r) / DOME) : 0) + (7 * run(x, z, r, wall)) / wall) / r : 0
        const nx = -(sx + (2 * dish + steep) * x + wx), nz = -(sz + (2 * dish + steep) * z + wz), l = 1 / Math.hypot(nx, 1, nz)
        P[i * 3] = x; P[i * 3 + 1] = y; P[i * 3 + 2] = z
        Q[i * 3] = nx * l; Q[i * 3 + 1] = l; Q[i * 3 + 2] = nz * l
        // The wine against the glass is cut to the same height, so the two always meet.
        if (i >= n - ANG) brim[i - (n - ANG)] = (line[i - (n - ANG)] = y) - (level + sx * x + sz * z + dish * (x * x + z * z))
        D[i] = Math.max(0, y - table.floorAt(Math.hypot(x, z))) * 1.5
      }
      put(0, 0, 0)
      for (let a = 0; a < ANG; a++) {
        const c = Math.cos((a / ANG) * 6.28318), q = Math.sin((a / ANG) * 6.28318)
        let r = R0
        for (let k = 0; k < 5; k++) r = (r + table.at(level + (sx * c + sz * q) * r + dish * r * r + run(c * r, q * r, r, r) + (waves ? wave(c * r, q * r) : 0))) / 2
        if (bulge > 0) r += edge - R0
        for (let k = 0; k < RINGS; k++) { const f = 1 - (1 - (k + 1) / RINGS) ** 1.6; put(1 + k * ANG + a, c * r * f, q * r * f, r) }
      }
      pos.needsUpdate = nor.needsUpdate = dep.needsUpdate = true
      if (bubbles?.visible) {
        const { seed, bp } = bubbles.userData, h = level - table.y0
        seed.forEach(([o, ang, sp], i) => {
          const f = (o + time * (0.12 + sp * 0.14)) % 1, y = table.y0 + f * h * 0.97
          const r = table.at(y) * (i % 3 ? 0.85 * sp : 0.06)
          bp[i * 3] = Math.cos(ang) * r; bp[i * 3 + 1] = y; bp[i * 3 + 2] = Math.sin(ang) * r
        })
        bubbles.geometry.attributes.position.needsUpdate = true
      }
      return level
    },
  }
}

let blob
export function makeShadow(color, w, d) {
  if (!blob) {
    const cv = document.createElement('canvas'); cv.width = cv.height = 128
    const c = cv.getContext('2d'), g = c.createRadialGradient(64, 64, 0, 64, 64, 64)
    g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.45, 'rgba(255,255,255,.55)'); g.addColorStop(1, 'rgba(255,255,255,0)')
    c.fillStyle = g; c.fillRect(0, 0, 128, 128)
    blob = new CanvasTexture(cv)
  }
  const m = new Mesh(new PlaneGeometry(w, d), new MeshBasicMaterial({ map: blob, color: new Color(color), transparent: true, depthWrite: false }))
  m.rotation.x = -Math.PI / 2
  m.renderOrder = -1
  return m
}
