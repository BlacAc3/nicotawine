import {
  BufferGeometry, CanvasTexture, CatmullRomCurve3, Curve, CylinderGeometry, DoubleSide, Float32BufferAttribute, Group, InstancedMesh,
  LatheGeometry, Mesh, MeshPhysicalMaterial, Object3D, SphereGeometry, SplineCurve, SRGBColorSpace, TorusGeometry, TubeGeometry, Vector2, Vector3,
} from 'three'
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js'

// Wine objects, all built in code. Used live in the scene and as the source of the engraved sketches.
// Each is roughly centred on the origin and `userData.size` tall.
const mat = (color, roughness = 0.7, metalness = 0) => new MeshPhysicalMaterial({ color, roughness, metalness })
const lathe = (pts, m, seg = 48) => new Mesh(new LatheGeometry(pts.map((p) => new Vector2(...p)), seg), m)
const round = (pts, m, seg = 64) => new Mesh(new LatheGeometry(new SplineCurve(pts.map((p) => new Vector2(...p))).getPoints(70).map((v) => new Vector2(Math.max(0, v.x), v.y)), seg), m)
const tube = (pts, r, m, seg = 60) => new Mesh(new TubeGeometry(new CatmullRomCurve3(pts.map((p) => new Vector3(...p))), seg, r, 8), m)
const done = (g, size) => { g.userData.size = size; return g }

export function grapeCluster(color = '#4b1330') {
  const g = new Group(), berries = []
  let seed = 7
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647)
  for (let l = 0; l < 9; l++) {
    const y = 4 - l * 1.12, R = [1.5, 2.5, 2.9, 2.7, 2.35, 1.9, 1.35, 0.8, 0][l], n = [5, 9, 11, 10, 8, 7, 5, 3, 1][l]
    for (let i = 0; i < n; i++) {
      const a = (i / n) * 6.283 + l * 0.7 + rnd() * 0.3
      berries.push([Math.cos(a) * R, y + (rnd() - 0.5) * 0.5, Math.sin(a) * R * 0.85, 0.82 + rnd() * 0.16])
    }
  }
  const m = new InstancedMesh(new SphereGeometry(1, 24, 18), new MeshPhysicalMaterial({ color, roughness: 0.38, sheen: 0.22, sheenColor: '#a99cc4', sheenRoughness: 0.5 }), berries.length)
  const o = new Object3D()
  berries.forEach(([x, y, z, s], i) => { o.position.set(x, y, z); o.scale.setScalar(s); o.updateMatrix(); m.setMatrixAt(i, o.matrix) })
  g.add(m, tube([[0, 4, 0], [0.1, 5.4, 0], [0.5, 6.6, 0.1], [1.4, 7.4, 0]], 0.2, mat('#6d5a35')))
  g.userData.berries = m.material
  return done(g, 13)
}

export function vineLeaf(color = '#5d7a3c') {
  // Five lobes with a toothed edge and a notch at the stalk, as ampelographers draw them.
  const lobes = [[90, 1], [38, 0.86], [142, 0.86], [-22, 0.66], [202, 0.66]].map(([d, r]) => [(d * Math.PI) / 180, r])
  const edge = (a) => {
    let r = 0.4
    for (const [b, k] of lobes) { let d = Math.abs(((a - b + 9.4248) % 6.28318) - 3.14159); r = Math.max(r, k * (0.42 + 0.58 * Math.exp(-d * d * 7.5))) }
    const notch = Math.abs(((a + 1.5708 + 9.4248) % 6.28318) - 3.14159)
    r *= 1 - 0.75 * Math.exp(-notch * notch * 22)
    return 4 * r * (1 + 0.055 * (Math.abs(((a * 9) % 1) - 0.5) * 2))
  }
  const A = 220, K = 14, p = [], idx = []
  const lift = (x, y) => 0.5 * Math.sin(x * 0.7) * Math.cos(y * 0.55) - 0.035 * (x * x + y * y)
  for (let a = 0; a < A; a++) for (let k = 0; k <= K; k++) {
    const t = (a / A) * 6.28318, r = (edge(t) * k) / K, x = Math.cos(t) * r, y = Math.sin(t) * r
    p.push(x, y, lift(x, y))
    if (k < K) { const i = a * (K + 1) + k, j = ((a + 1) % A) * (K + 1) + k; idx.push(i, i + 1, j, j, i + 1, j + 1) }
  }
  let geo = new BufferGeometry().setAttribute('position', new Float32BufferAttribute(p, 3))
  geo.setIndex(idx); geo = mergeVertices(geo, 1e-3); geo.computeVertexNormals()
  const m = mat(color, 0.75); m.side = DoubleSide
  const g = new Group(), vein = mat('#c9cf9a', 0.8)
  g.add(new Mesh(geo, m))
  for (const [a, r] of lobes) {
    const pts = [0, 0.3, 0.6, 0.92].map((f) => { const x = Math.cos(a) * 4 * r * f, y = Math.sin(a) * 4 * r * f; return [x, y, lift(x, y) + 0.05] })
    g.add(tube(pts, 0.055, vein, 20))
    for (const f of [0.35, 0.6]) for (const s of [-1, 1]) {
      const x = Math.cos(a) * 4 * r * f, y = Math.sin(a) * 4 * r * f, L = 1.1 * r, x2 = x + Math.cos(a + s * 0.75) * L, y2 = y + Math.sin(a + s * 0.75) * L
      g.add(tube([[x, y, lift(x, y) + 0.04], [(x + x2) / 2, (y + y2) / 2, lift((x + x2) / 2, (y + y2) / 2) + 0.05], [x2, y2, lift(x2, y2) + 0.04]], 0.03, vein, 8))
    }
  }
  g.add(tube([[0, 0, 0], [0.1, -1.6, 0.5], [0.6, -3.6, 0.6]], 0.1, mat('#8a7a45')))
  return done(g, 8)
}

class Helix extends Curve {
  getPoint(t, v = new Vector3()) {
    const a = t * 6.28318 * 5, r = 0.62 * Math.min(1, (1 - t) * 7, t * 12 + 0.05)
    return v.set(Math.cos(a) * r, 1.2 - t * 7.2, Math.sin(a) * r)
  }
}
export function corkscrew() {
  // T-handle with the disk above the screw, after Henshall's 1795 patent.
  const g = new Group(), steel = mat('#c9ccca', 0.22, 1), wood = mat('#4d2413', 0.45)
  g.add(new Mesh(new TubeGeometry(new Helix(), 220, 0.17, 8), steel))
  g.add(lathe([[0, 1], [0.36, 1.1], [0.3, 2.2], [0.42, 2.6], [0.28, 3], [0.28, 4.2], [0, 4.3]], steel, 24))
  g.add(lathe([[0, 1.1], [1.25, 1.15], [1.32, 1.28], [1.25, 1.42], [0, 1.5]], steel, 40))
  const h = round([[0, -3.9], [0.5, -3.8], [0.72, -3.3], [0.62, -2.6], [0.5, -2.2], [0.68, -1], [0.78, 0], [0.68, 1], [0.5, 2.2], [0.62, 2.6], [0.72, 3.3], [0.5, 3.8], [0, 3.9]], wood, 32)
  h.rotation.z = Math.PI / 2; h.position.y = 4.4
  g.add(h)
  return done(g, 11.5)
}

export function corkProp() {
  const cv = document.createElement('canvas'); cv.width = 256; cv.height = 256
  const c = cv.getContext('2d')
  c.fillStyle = '#cda372'; c.fillRect(0, 0, 256, 256)
  for (let i = 0; i < 260; i++) { c.fillStyle = ['#a97a49', '#8a5d36', '#dcb98a'][i % 3]; c.globalAlpha = 0.55; c.beginPath(); c.ellipse(Math.random() * 256, Math.random() * 256, 1 + Math.random() * 4, 1 + Math.random() * 1.6, 0, 0, 7); c.fill() }
  const map = new CanvasTexture(cv); map.colorSpace = SRGBColorSpace
  const g = new Group(), m = new MeshPhysicalMaterial({ map, color: '#b5a294', roughness: 0.95 })
  g.add(lathe([[0, -2.2], [1.05, -2.2], [1.17, -2.08], [1.17, 2.08], [1.05, 2.2], [0, 2.2]], m, 40))
  return done(g, 4.4)
}

export function barrel() {
  const g = new Group(), wood = mat('#5a371c', 0.8), iron = mat('#4a4a46', 0.5, 0.7)
  const R = (y) => 4.6 - (y * y) * 0.034
  const pts = []
  for (let y = -6; y <= 6.01; y += 0.75) pts.push([R(y), y])
  g.add(lathe([[0, -5.6], [R(6) - 0.4, -5.6], [R(6) - 0.4, -6], ...pts, [R(6) - 0.4, 6], [R(6) - 0.4, 5.6], [0, 5.6]], wood, 64))
  for (const y of [-5.5, -4.2, -2.1, 2.1, 4.2, 5.5]) g.add(lathe([[R(y) - 0.05, y - 0.32], [R(y) + 0.12, y - 0.3], [R(y) + 0.12, y + 0.3], [R(y) - 0.05, y + 0.32]], iron, 64))
  for (let i = 0; i < 22; i++) { // stave joints
    const a = (i / 22) * 6.283
    g.add(tube(pts.map(([r, y]) => [Math.cos(a) * (r + 0.01), y, Math.sin(a) * (r + 0.01)]), 0.035, iron, 20))
  }
  for (let i = -2; i <= 2; i++) { const L = Math.sqrt(9 - i * i * 1.4); const s = new Mesh(new CylinderGeometry(0.04, 0.04, L * 2, 6), iron); s.rotation.z = Math.PI / 2; s.position.set(0, 5.62, i * 1.15); g.add(s) }
  return done(g, 12.5)
}

export function decanter() {
  const g = new Group(), glass = mat('#dfe5e0', 0.1)
  g.add(round([[0, -6], [4.4, -6], [5.7, -5.5], [5.95, -4.6], [5, -3.2], [2.6, -2], [1.45, -0.4], [1.1, 2], [1.1, 4.2], [1.45, 5.6], [2.2, 6.4]], glass, 72))
  return done(g, 12.4)
}

export function candle() {
  const g = new Group(), wax = mat('#e9dfc3'), brass = mat('#a8813c', 0.35, 1)
  g.add(lathe([[0, -1], [1.02, -1], [1.02, 4.2], [0.9, 4.5], [0.3, 4.3], [0, 4.3]], wax, 32))
  g.add(lathe([[0, -5], [3.3, -5], [3.5, -4.7], [3.3, -4.5], [1, -4.3], [0.5, -3.7], [0.75, -3], [0.5, -2.2], [1.3, -1.3], [1.4, -0.4], [1.1, -0.4]], brass, 48))
  const loop = new Mesh(new TorusGeometry(0.85, 0.14, 10, 30), brass); loop.position.set(4, -4.4, 0); g.add(loop)
  g.add(tube([[0, 4.2, 0], [0.05, 4.7, 0], [0.1, 5.1, 0]], 0.06, mat('#222222'), 8))
  g.add(round([[0, 4.8], [0.42, 5.3], [0.46, 5.8], [0.24, 6.7], [0.02, 7.6]], mat('#ffd889'), 24))
  return done(g, 12.8)
}

export function cherries() {
  const g = new Group(), red = mat('#8c1329', 0.2), stem = mat('#6d7a35')
  const body = () => round([[0, -1.75], [0.7, -1.62], [1.45, -1], [1.75, 0], [1.6, 0.85], [1, 1.4], [0.35, 1.35], [0, 1.1]], red, 40)
  const a = body(), b = body(); a.position.set(-1.7, -2.4, 0.4); b.position.set(2.1, -3, -0.3); b.rotation.z = -0.2
  g.add(a, b, tube([[-1.7, -1.2, 0.4], [-1.3, 1.2, 0.2], [0.3, 4.4, 0]], 0.09, stem), tube([[2.1, -1.8, -0.3], [1.9, 1.2, 0], [0.3, 4.4, 0]], 0.09, stem))
  const l = new Mesh(new SphereGeometry(1, 28, 20), mat('#5d7a3c')); l.scale.set(2.3, 0.95, 0.14); l.position.set(2.5, 4.1, 0); l.rotation.z = -0.25
  g.add(l, tube([[0.4, 4.6, 0.15], [2.4, 4.15, 0.2], [4.6, 3.6, 0.1]], 0.04, stem))
  return done(g, 10)
}

export function lemon() {
  const g = new Group(), y = mat('#d8b93a', 0.55)
  const a = round([[0, -3.1], [0.35, -2.95], [0.6, -2.5], [1.5, -1.8], [2.1, -0.6], [2.1, 0.6], [1.5, 1.8], [0.6, 2.4], [0.4, 2.8], [0, 2.9]], y, 48)
  a.rotation.z = 1.05; a.position.set(-1, 0.8, 0); g.add(a)
  const half = new Group()
  half.add(lathe([[0, -0.3], [1.95, -0.3], [2.05, -0.2], [1.8, 0.6], [0, 0.6]], y, 48))
  for (let i = 0; i < 9; i++) { const s = tube([[0.2, -0.33, 0], [1.6, -0.33, 0]], 0.05, y, 4); s.rotation.y = (i / 9) * 6.283; half.add(s) }
  half.add(new Mesh(new TorusGeometry(1.7, 0.05, 8, 48).rotateX(Math.PI / 2).translate(0, -0.32, 0), y))
  half.rotation.set(-1.15, 0, -0.35); half.position.set(2.7, -1.7, 1.2); g.add(half)
  return done(g, 7)
}

export function cheese() {
  const g = new Group(), rind = mat('#d9b25f')
  const arc = 0.85, R = 6.5, H = 2.9
  g.add(new Mesh(new CylinderGeometry(R, R, H, 24, 1, false, -arc / 2 - 1.1, arc), rind))
  for (const s of [-1, 1]) {
    const a = -1.1 + (s * arc) / 2
    const face = new BufferGeometry().setAttribute('position', new Float32BufferAttribute([0, -H / 2, 0, 0, H / 2, 0, Math.sin(a) * R, -H / 2, Math.cos(a) * R, Math.sin(a) * R, H / 2, Math.cos(a) * R], 3))
    face.setIndex([0, 1, 2, 2, 1, 3]); face.computeVertexNormals()
    const m = mat('#f0d38a'); m.side = DoubleSide
    g.add(new Mesh(face, m))
    if (s > 0) for (const [f, y, r] of [[0.35, 0.3, 0.42], [0.55, -0.6, 0.55], [0.75, 0.55, 0.38], [0.83, -0.5, 0.25]]) {
      const h = new Mesh(new SphereGeometry(r, 20, 14), mat('#b98f3e')); h.scale.z = 0.25; h.position.set(Math.sin(a) * R * f, y, Math.cos(a) * R * f); h.rotation.y = a + Math.PI / 2; g.add(h)
    }
  }
  g.children.forEach((c) => { c.position.x += 3; c.position.z -= 1.5 })
  return done(g, 6.5)
}

export function vineBranch() {
  const g = new Group(), wood = mat('#6d5a35')
  const c = grapeCluster(); c.position.set(0, -4.5, 0); g.add(c)
  const put = (x, y, z, s, r) => { const l = vineLeaf(); l.position.set(x, y, z); l.scale.setScalar(s); l.rotation.set(...r); g.add(l) }
  put(-5.2, 3.4, 0.5, 1.15, [-0.3, 0.3, 2.3]); put(5.4, 5.2, -0.5, 1.3, [-0.3, -0.35, -2.2]); put(3.6, -2.2, -2, 0.9, [0, -0.3, -2.7])
  g.add(tube([[-11, 1.8, 0], [-6, 3.6, 0], [-1, 3.2, 0], [4, 4, 0], [11, 7.5, 0]], 0.34, wood, 80))
  const spiral = []
  for (let i = 0; i < 40; i++) { const t = i / 39, a = t * 15, r = 1.5 * (1 - t) + 0.12; spiral.push([-8 + Math.cos(a) * r - t, 1.2 - t * 5.5, Math.sin(a) * r]) }
  g.add(tube([[-8.2, 2.9, 0], ...spiral], 0.09, wood, 200))
  return done(g, 19)
}
