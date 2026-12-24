// Opened by render-bottles.mjs. Photographs the shelf bottles and engraves the background sketches.
import '@fontsource/barlow-condensed/latin-400.css'
import '@fontsource/barlow-condensed/latin-500.css'
import '@fontsource/barlow-condensed/latin-600.css'
import '@fontsource/libre-caslon-display/latin-400.css'
import * as THREE from 'three'
import { BottleViewer } from '../src/three/viewer.js'
import { fontsReady } from '../src/three/label.js'
import { wines } from '../src/data/wines.js'
import * as O from '../src/three/objects.js'

const canvas = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h })
window.ready = fontsReady().then(() => true)
window.slugs = wines.map((w) => w.slug)
// The small picture of each bottle, all to the same scale and on a clear ground.
window.shoot = async (slug) => {
  const c = canvas(260, 720), v = new BottleViewer(c, wines.find((w) => w.slug === slug), { ground: '#f1ede8', still: true })
  await v.b.ready; v.size(520, 1440, 38, 1.2)
  const out = canvas(260, 720); out.getContext('2d').drawImage(c, 0, 0, 260, 720)
  const url = out.toDataURL('image/webp', 0.86); v.dispose(); return url
}

window.shootReal = async (slug, turn = 0) => {
  const c = canvas(600, 1400), v = new BottleViewer(c, wines.find((w) => w.slug === slug), { ground: '#f1ede8', still: true })
  await v.b.ready; v.angle = turn; v.size(600, 1400, Math.max(34, v.b.spec.H * 1.1), 1)
  const out = canvas(600, 1400), x = out.getContext('2d'); x.fillStyle = '#f1ede8'; x.fillRect(0, 0, 600, 1400); x.drawImage(c, 0, 0)
  const url = out.toDataURL('image/png'); v.dispose(); return url
}

// Engraving: line weight follows the light, line direction follows the form.
const hatch = (freq, axis, light) => new THREE.ShaderMaterial({
  side: THREE.DoubleSide,
  uniforms: { f: { value: freq }, uk: { value: light }, ax: { value: new THREE.Vector3(...axis) } },
  vertexShader: `varying vec3 n, l, v; void main(){ vec4 p = vec4(position,1.); vec3 q = normal; l = position;
    #ifdef USE_INSTANCING
    p = instanceMatrix * p; q = mat3(instanceMatrix) * q;
    #endif
    n = normalize(normalMatrix * q); vec4 m = modelViewMatrix * p; v = -m.xyz; gl_Position = projectionMatrix * m; }`,
  fragmentShader: `varying vec3 n, l, v; uniform float f, uk; uniform vec3 ax;
    float line(float c, float w){ float t = abs(fract(c) - .5) * 2.; float a = fwidth(c) * 2.; return smoothstep(w + a, w - a, t); }
    void main(){ vec3 N = normalize(n); if (!gl_FrontFacing) N = -N;
      float lum = clamp(dot(N, normalize(vec3(-.5,.75,.65))), 0., 1.); lum = pow(lum, .8);
      float ink = line(dot(l, ax) * f, clamp(.95 - lum * uk, 0., .8));
      ink = max(ink, line((gl_FragCoord.x + gl_FragCoord.y) / 13., clamp(.42 - lum * 1.3, 0., .5)));
      ink = max(ink, smoothstep(.3, .16, abs(dot(N, normalize(v)))));
      gl_FragColor = vec4(vec3(1. - ink), 1.); }`,
})
const hull = new THREE.ShaderMaterial({ side: THREE.BackSide,
  vertexShader: `void main(){ vec4 p = vec4(position + normal * .045,1.);
    #ifdef USE_INSTANCING
    p = instanceMatrix * p;
    #endif
    gl_Position = projectionMatrix * modelViewMatrix * p; }`,
  fragmentShader: 'void main(){ gl_FragColor = vec4(0.,0.,0.,1.); }' })

const jobs = {
  vine: [O.vineBranch, 1.3, 22, [0.05, -0.15, 0]], leaf: [O.vineLeaf, 1, 9.5, [0.1, 0.35, 0.2]],
  decanter: [O.decanter, 1, 16.5, [0.22, 0, 0]],
  barrel: [O.barrel, 1, 16, [0.6, 0.3, 0.5]], candle: [O.candle, 0.8, 16, [0.18, -0.3, 0]],
  cherries: [O.cherries, 1, 11.5, [0, 0.2, 0]], lemon: [O.lemon, 1, 11.5, [0.15, 0, 0]], cheese: [O.cheese, 1.3, 7.5, [0.5, 0.35, 0]],
}
window.sketches = Object.keys(jobs)
window.engrave = (name) => {
  const light = name === 'barrel' ? 1.5 : 1.15
  const [make, ratio, tall, rot] = jobs[name], H = name === 'vine' ? 800 : 560, W = Math.round(H * ratio), K = 3
  const c = canvas(W * K, H * K), r = new THREE.WebGLRenderer({ canvas: c, antialias: true, preserveDrawingBuffer: true })
  r.setSize(W * K, H * K, false); r.setClearColor('#fff', 1); r.autoClear = false; r.outputColorSpace = THREE.LinearSRGBColorSpace
  const s = new THREE.Scene(), g = make(); g.rotation.set(...rot); s.add(g)
  const meshes = []; g.traverse((m) => m.isMesh && meshes.push(m))
  const cam = new THREE.PerspectiveCamera(20, ratio, 1, 500); cam.position.z = tall / 2 / Math.tan(Math.PI / 18)
  r.clear()
  meshes.forEach((m) => (m.material = hull)); r.render(s, cam)
  meshes.forEach((m) => {
    const round = m.isInstancedMesh, tubeLike = m.geometry.type === 'TubeGeometry'
    m.material = hatch(tubeLike ? 0.01 : name === 'leaf' || (name === 'vine' && !round) ? 5.5 : round ? 6 : 4.2, name === 'leaf' ? [0.75, 0.66, 0] : [0.12, 1, 0.1], light)
  })
  r.render(s, cam)
  const out = canvas(W, H), x = out.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(c, 0, 0, W, H)
  const d = x.getImageData(0, 0, W, H)
  for (let i = 0; i < d.data.length; i += 4) { d.data[i + 3] = Math.round((255 - d.data[i]) / 36.5) * 36.43; d.data[i] = d.data[i + 1] = d.data[i + 2] = 0 }
  x.putImageData(d, 0, 0); r.dispose(); r.forceContextLoss()
  return out.toDataURL('image/webp', 0.7)
}

// Crumpled paper: folded planes of light, multiplied over the page colour in CSS.
window.paper = () => {
  const W = 1400, H = 1000, out = canvas(W, H), x = out.getContext('2d'), d = x.createImageData(W, H)
  let s = 11; const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647)
  const folds = Array.from({ length: 34 }, () => { const a = rnd() * 6.28; return { nx: Math.cos(a), ny: Math.sin(a), c: rnd() * W, e: rnd() * H, len: 120 + rnd() * 420, w: 10 + rnd() * 46, k: (rnd() - 0.5) * 2, b: (rnd() - 0.5) * 0.002 } })
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    let v = 0
    for (const f of folds) {
      let X = i - f.c, Y = j - f.e; X -= Math.round(X / W) * W; Y -= Math.round(Y / H) * H
      const t = -X * f.ny + Y * f.nx, u = X * f.nx + Y * f.ny + f.b * t * t
      const along = Math.max(0, 1 - (t / f.len) ** 2)
      if (along > 0) v += f.k * along * (u / f.w) * Math.exp(-(u * u) / (f.w * f.w))
    }
    const k = (j * W + i) * 4
    d.data[k] = d.data[k + 1] = d.data[k + 2] = 238 + 17 * Math.tanh(v * 1.1); d.data[k + 3] = 255
  }
  x.putImageData(d, 0, 0)
  return out.toDataURL('image/webp', 0.5)
}
