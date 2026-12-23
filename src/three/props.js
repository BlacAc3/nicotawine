import {
  BufferAttribute, BufferGeometry, CanvasTexture, Color, CylinderGeometry, DoubleSide, Group, LatheGeometry, Mesh, MeshBasicMaterial,
  MeshPhysicalMaterial, PlaneGeometry, Points, PointsMaterial, TorusGeometry, Vector2,
} from 'three'
import { bottles, bottlePoints, bowlTable, glasses, glassPoints } from './shapes.js'
import { backLabel, frontLabel } from './label.js'
import { crystalMaterial, throughMaterial } from './materials.js'
import { styles } from '../data/styles.js'
import { makeFilm } from './film.js'

export const bottleOf = (w) => w.bottle || styles[w.style].bottle
const glassTint = { // colour of the bottle glass itself
  red: [2.1, 1.25, 2.4], white: [0.2, 0.1, 0.42], rose: [0.015, 0.015, 0.02], sparkling: [1.75, 1.5, 2.6], fortified: [1.1, 1.15, 1.9],
}

// Bottles of the same shape share one body.
const made = new Map()
const once = (key, make) => { if (!made.has(key)) made.set(key, make()); return made.get(key) }

export function makeBottle(wine, back) {
  const spec = bottles[bottleOf(wine)], g = new Group(), s = styles[wine.style]
  const aged = wine.rare && wine.vintage < 2000
  const glassMat = throughMaterial({
    back, mode: 'bottle', glass: wine.rare ? [0.5, 0.34, 0.64] : glassTint[wine.style],
    wine: aged ? [0.26, 1.05, 1.2] : s.sigma,
  })
  glassMat.userData.u.uLevel.value = spec.fills[wine.fill ?? 0]
  g.add(new Mesh(once(spec, () => new LatheGeometry(bottlePoints(spec), 72)), glassMat))

  const label = (tex, r, y0, y1, arc, turn) => {
    const m = new Mesh(new CylinderGeometry(r, r, y1 - y0, 48, 1, true, turn - arc / 2, arc),
      new MeshPhysicalMaterial({ map: tex, color: '#b9b9b9', roughness: 0.85, specularIntensity: 0.25 }))
    m.position.y = (y0 + y1) / 2
    g.add(m)
  }
  const [y0, y1] = spec.label, h = y1 - y0, r = spec.r + 0.03
  label(frontLabel(wine), r, y0, y1, (h * 900) / 1080 / r, 0)
  label(backLabel(wine), r, y0 + 1, y1, ((h - 1) * 760) / 800 / r, Math.PI)

  // Foil: a sleeve that stays, and a cap with its cork that lifts off.
  const foil = new MeshPhysicalMaterial({ color: new Color(wine.label.f).multiplyScalar(0.5), roughness: 0.4, metalness: 0.4, side: DoubleSide })
  const pts = bottlePoints(spec).filter((p) => p.y >= spec.foil && p.x > 1).map((p) => new Vector2(p.x + 0.05, p.y))
  const sleeveTop = spec.H - 1.2
  // Skip the inside of the mouth, then split at the lip.
  const outer = pts.filter((p, i) => i === 0 || p.y >= pts[i - 1].y)
  g.add(new Mesh(new LatheGeometry([...outer.filter((p) => p.y < sleeveTop), new Vector2(spec.neck + 0.06, sleeveTop)], 48), foil))
  const cap = new Group(), nr = spec.neck + 0.24
  const crown = wine.style === 'sparkling' ? 1.5 : 0.08
  cap.add(new Mesh(new LatheGeometry([new Vector2(nr - 0.1, sleeveTop), new Vector2(nr, sleeveTop + 0.15), new Vector2(nr, spec.H + crown - 0.25), new Vector2(nr - 0.25, spec.H + crown), new Vector2(0, spec.H + crown + 0.02)], 40), foil))
  const cork = new Mesh(new CylinderGeometry(0.95, 0.95, 4.4, 28), once('cork', () => new MeshPhysicalMaterial({ color: '#c79b6b', roughness: 0.95 })))
  cork.position.y = spec.H - 2.3
  cap.add(cork)
  g.add(cap)
  return { group: g, spec, wine, cap, glassMat }
}

const ANG = 64, RINGS = 18, DOME = 0.42
export function makeGlass(styleKey, back, edge) {
  const s = styles[styleKey], spec = glasses[s.glassware], table = bowlTable(spec), g = new Group()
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
