import { DataTexture, DataUtils, DoubleSide, HalfFloatType, LatheGeometry, LinearFilter, Mesh, RGFormat, RepeatWrapping, ShaderMaterial, Vector3 } from 'three'

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v))
const A = 256, Y = 96, EDGE = 64, TAU = Math.PI * 2

// What wine leaves on the inside of a glass. A thin sheet stays wherever the wine has been, so its
// top edge is the shape of the wave that made it. The sheet drains, thinning from the top. Alcohol
// leaves it, which pulls wine up into a ridge along that edge, and the ridge gathers into drops
// that run down as legs, with arches between them.
export function makeFilm(table, back, liquid) {
  const h = new Float32Array(A * Y), trail = new Float32Array(A * Y), half = new Uint16Array(A * Y * 2)
  const top = new Float32Array(A), was = new Float32Array(A), age = new Float32Array(A), now = new Float32Array(A), grain = new Float32Array(A)
  const y0 = table.y0, dy = (table.top - y0) / (Y - 1), tex = new DataTexture(half, A, Y, RGFormat, HalfFloatType)
  tex.magFilter = tex.minFilter = LinearFilter; tex.wrapS = RepeatWrapping
  for (let i = 0; i < A; i++) { const a = (i / A) * TAU; grain[i] = 0.4 * Math.sin(a * 11 + 1) + 0.3 * Math.sin(a * 23 + 4) + 0.3 * Math.sin(a * 41 + 2) }

  // Where legs will form: about every 8 mm, never evenly.
  const legs = [], N = Math.round((TAU * table.at(y0 + (table.top - y0) * 0.6)) / 0.85)
  for (let i = 0; i < N; i++) legs.push({ at: Math.floor(((i + 0.5 + (Math.random() - 0.5) * 0.75) / N) * A + A) % A, run: false, wait: 1, y: 0, size: 0, big: 0.6 + 0.8 * Math.random(), spent: false })
  const near = new Float32Array(A) // 1 at a leg, 0 halfway between two
  for (let i = 0; i < A; i++) { let d = 1e9; for (const l of legs) { const q = Math.abs(i - l.at); d = Math.min(d, q, A - q) } near[i] = Math.exp(-((d / 3.2) ** 2)) }

  const mesh = new Mesh(new LatheGeometry(table.points, 96), new ShaderMaterial({
    transparent: true, premultipliedAlpha: true, depthWrite: false, side: DoubleSide,
    uniforms: { uBack: { value: back }, uWine: { value: new Vector3() }, uAlpha: { value: 1 }, tH: { value: tex }, uY: { value: new Vector3(y0, table.top - y0, dy) }, uBrim: liquid.uBrim, uTilt: liquid.uTilt },
    vertexShader: 'varying vec3 vL, vN, vV, vT, vB; void main(){ vL = position; vec4 p = modelViewMatrix * vec4(position, 1.); vN = normalMatrix * normal; vT = normalMatrix * vec3(-position.z, 0., position.x); vB = normalMatrix * vec3(0., 1., 0.); vV = -p.xyz; gl_Position = projectionMatrix * p; }',
    fragmentShader: `varying vec3 vL, vN, vV, vT, vB; uniform sampler2D tH; uniform vec3 uBack, uWine, uY; uniform vec4 uTilt; uniform float uBrim[${EDGE}], uAlpha;
      // Sampled with rounded steps, so close up a drop has a curved outline and not a stepped one.
      vec2 H(vec2 p){ vec2 z = vec2(${A}., ${Y}.), q = p * z + .5, i = floor(q), f = q - i; f = f * f * f * (f * (f * 6. - 15.) + 10.); return mix(texture2D(tH, p).rg, texture2D(tH, (i + f - .5) / z).rg, .45); }
      void main(){
        float turn = fract(atan(vL.z, vL.x) / 6.283185), a = turn * ${EDGE}., i = floor(a);
        float line = uTilt.w + dot(vL.xz, uTilt.xy) + uTilt.z * dot(vL.xz, vL.xz) + mix(uBrim[int(mod(i, ${EDGE}.))], uBrim[int(mod(i + 1., ${EDGE}.))], a - i);
        float dryland = smoothstep(.0, .07, vL.y - line);
        vec2 p = vec2(turn, (vL.y - uY.x) / uY.y * ${((Y - 1) / Y).toFixed(5)} + ${(0.5 / Y).toFixed(5)}), e = vec2(1. / ${A}., 1. / ${Y}.);
        vec2 both = H(p); float h = both.x, up = both.y; if (dryland < .01 || h + up < .004) discard; // sheet, and what stands up from it
        vec2 dx = (H(p + vec2(e.x, 0.)) - H(p - vec2(e.x, 0.))) / (2. * 6.283185 / ${A}. * length(vL.xz)), dy = (H(p + vec2(0., e.y)) - H(p - vec2(0., e.y))) / (2. * uY.z), s = vec2(dx.y + dx.x * .25, dy.y + dy.x * .25);
        // The sheet itself is almost clear. What shows is light bending at its edges, the ridge and the legs.
        vec3 N = normalize(vN); if (dot(N, vV) < 0.) N = -N;
        vec3 n = normalize(N - .55 * (s.x * normalize(vT) + s.y * normalize(vB))), v = normalize(vV);
        float bend = clamp(length(s) * .32, 0., 1.), side = dot(s, vec2(.55, .83));
        vec3 wine = vec3(uWine.r, uWine.g, max(uWine.b, uWine.g * .8));
        // Drops and legs stand proud of the sheet, with a crisp rim. The sheet ends in a fine line.
        float fw = max(fwidth(up), .012), d = up - .16, bead = smoothstep(-.5 * fw, fw, d), rim = bead * (1. - smoothstep(fw, .13 + fw, d));
        float brink = smoothstep(.015, .05, h) * (1. - smoothstep(.06, .12, h)) * smoothstep(.1, .5, length(vec2(dx.x, dy.x)));
        vec3 T = exp(-wine * (h * .1 + bead * (.05 + up * .2))) * (1. - .34 * rim * (.55 + .45 * clamp(side, -1., 1.))) * (1. - .13 * brink) * (1. - .3 * bend - .16 * clamp(side * .5, 0., 1.));
        float hot = pow(max(dot(n, normalize(v + normalize(vec3(-.72, .5, .5)))), 0.), 60.) * .75 + pow(max(dot(n, normalize(v + normalize(vec3(.85, .3, .42)))), 0.), 70.) * .4;
        hot = hot * bead * .5 + bead * .42 * smoothstep(.5, 1.3, dot(s, vec2(.45, -.9)) * -1.) * (1. - rim * .5) + .1 * clamp(-side * .5, 0., 1.);
        float on = smoothstep(.004, .05, h + up) * dryland * uAlpha;
        vec3 base = pow(uBack, vec3(.4545)) * .93, t = mix(vec3(1.), pow(clamp(T, 0., 1.), vec3(.4545)), on);
        float al = 1. - min(t.r, min(t.g, t.b));
        gl_FragColor = mix(vec4(base * max(vec3(0.), t - 1. + al), al), vec4(1.), clamp(hot * on, 0., 1.));
      }`,
  }))
  mesh.frustumCulled = false; mesh.renderOrder = 3; mesh.visible = false

  let awake = false, owed = 0, rest = 0.022, cost = 0
  mesh.userData.clear = () => { h.fill(0); trail.fill(0); top.fill(0); was.fill(0); age.fill(0); legs.forEach((l) => { l.run = l.spent = false; l.wait = 1 }); awake = false; mesh.visible = false }
  // line: how high the wine stands against the glass at each of EDGE points. touch(angle, y): a leg reaches the wine.
  mesh.userData.step = (dt, line, fade, touch) => {
    owed += dt
    if (owed < rest) return // it moves slowly, so 30 times a second is plenty, and 15 on a slow device
    const began = performance.now()
    dt = owed; owed = 0
    let wake = false
    for (let i = 0; i < A; i++) {
      const f = (i / A) * EDGE, k = f | 0, c = clamp(line[k] + (line[(k + 1) % EDGE] - line[k]) * (f - k), y0, table.top)
      now[i] = c
      if (was[i] - c > 0.05) wake = true
    }
    if (!awake && !wake) { was.set(now); return }
    awake = true
    dt = Math.min(dt, 0.07)
    let left = 0
    const steps = Math.ceil(dt / 0.02), d = dt / steps
    for (let i = 0; i < A; i++) {
      const c = now[i], fell = was[i] - c, cj = Math.ceil((c - y0) / dy)
      if (c > top[i] - 0.06) { top[i] = c; age[i] = 0 } else age[i] += dt
      // Laid down as the wine draws back, thicker the faster it goes.
      if (fell > 0) {
        const lay = (0.12 + 0.34 * clamp(fell / dt / 45) ** 0.66) * (1 + 0.22 * grain[i])
        for (let j = Math.max(0, cj); j <= Math.min(Y - 1, Math.floor((was[i] - y0) / dy)); j++) h[j * A + i] = Math.max(h[j * A + i] * 0.5, lay * (0.9 + 0.2 * Math.random()))
      }
      for (let j = Math.min(cj, Y); j-- > 0;) { h[j * A + i] = 0.3; trail[j * A + i] = 0 } // under the wine
      was[i] = c
      const last = Math.min(Y - 1, Math.floor((top[i] - y0) / dy))
      for (let s = 0; s < steps; s++) {
        // Thick wine runs faster than thin (as its thickness cubed), so the sheet drains from the top.
        let above = 0
        for (let j = last; j >= cj; j--) {
          const m = j * A + i, q = Math.min(h[m] * 0.8, (0.62 * h[m] * h[m] * h[m] * d) / dy)
          h[m] = Math.max(0, h[m] + above - q - 0.0045 * d * (1 + h[m])); above = q
        }
      }
      if (last >= cj) left = Math.max(left, h[cj * A + i], h[(((last + cj) >> 1) * A + i)])
    }
    for (const l of legs) {
      const i = l.at, wet = top[i] - now[i], w = age[i]
      if (l.run) {
        // Heavier drops go faster. Each leaves a trail and slows as it thins out.
        l.v += ((0.5 + 3.4 * l.size ** 1.5) - l.v) * Math.min(1, dt * 5); const from = l.y; l.y -= l.v * dt; l.size = Math.max(0.12, l.size - dt * 0.035)
        const j = Math.floor((l.y - y0) / dy)
        l.x += Math.sin(l.y * 2.1 + i) * dt * 0.5
        for (let k = j + 1; k <= Math.min(Y - 1, Math.floor((from - y0) / dy) + 1); k++) for (let o = -1; o <= 1; o++) { const m = Math.max(0, k) * A + ((i + Math.round(l.x) + o + A) % A); trail[m] = Math.max(trail[m], (0.25 + 0.14 * l.size) * (o ? 0.3 : 1)) }
        if (l.y <= now[i] + 0.05) { l.run = false; l.spent = true; l.size = 0; touch?.((i / A) * TAU, l.size) }
      } else if (w < 0.25 || wet < 0.35) { l.spent = false; l.size = 0; // a new wave has wet the glass here: it may run once more
        l.wait = 0.25 + 1.6 * Math.random(); l.big = 0.6 + 0.8 * Math.random() }
      else if (l.spent) l.size = 0 // one run down the glass, then it is dry
      else if (w < 13) { l.wait -= dt; l.size = Math.min(l.big, l.size + dt * 0.5 * l.big); if (l.wait < 0 && l.size > l.big * 0.6) { l.run = true; l.y = top[i] - 0.15; l.v = 0.2; l.x = 0 } }
      else l.size *= 1 - dt * 0.5
      if (l.size > 0.02) left = 1
    }
    // The picture: the sheet, the ridge along its edge, and the drops.
    const pic = (mesh.userData.pic ||= new Float32Array(A * Y)); { const k = Math.exp(-dt * 0.16); for (let m = 0; m < pic.length; m++) pic[m] = trail[m] *= k }
    const dab = (i, y, wide, tall, tail, v) => {
      const j0 = Math.max(0, Math.floor((y - tall - y0) / dy)), j1 = Math.min(Y - 1, Math.ceil((y + tail - y0) / dy)), n = Math.ceil(wide)
      for (let j = j0; j <= j1; j++) { const e = y0 + j * dy - y, b = e < 0 ? 1 - (e / tall) ** 2 : (1 - e / tail) ** 2; for (let o = -n; o <= n; o++) { const g = 1 - (o / (wide * (e < 0 ? 1 : 0.55 + 0.45 * b))) ** 2; if (g > 0 && b > 0) { const m = j * A + ((Math.round(i) + o + A) % A); pic[m] = Math.max(pic[m], v * Math.sqrt(g * b)) } } }
    }
    for (let i = 0; i < A; i++) {
      const w = age[i]
      if (w < 0.08 || top[i] - now[i] < 0.12) continue
      const g = Math.min(1, w * 1.6) * Math.exp(-w / 7) , y = top[i] - 0.05 - 0.2 * near[i] * Math.min(1, w * 0.6), v = (0.2 + 0.2 * near[i] + 0.07 * grain[i]) * g
      if (v > 0.02) dab(i, y, 1.15, 0.1 + 0.05 * near[i], 0.08, v)
    }
    for (const l of legs) if (l.size > 0.06) l.run ? dab(l.at + l.x, l.y, 1.02 + 0.4 * l.size, 0.09 + 0.05 * l.size, 0.3 + 0.25 * l.size, 0.4 + 0.35 * l.size) : dab(l.at, top[l.at] - 0.17, 1.02 + 0.5 * l.size, 0.08 + 0.06 * l.size, 0.13, 0.22 + 0.38 * l.size)
    // Surface tension leaves no hard corners.
    for (let j = 0; j < Y; j++) {
      const lo = Math.max(0, j - 1) * A, hi = Math.min(Y - 1, j + 1) * A, o = j * A
      for (let i = 0; i < A; i++) { const l = (i + A - 1) % A, r = (i + 1) % A; half[(o + i) * 2] = DataUtils.toHalfFloat(h[o + i] * 0.4 + (h[o + l] + h[o + r] + h[lo + i] + h[hi + i]) * 0.15); half[(o + i) * 2 + 1] = DataUtils.toHalfFloat(pic[o + i] * 0.4 + (pic[o + l] + pic[o + r] + pic[lo + i] + pic[hi + i]) * 0.11 + (pic[lo + l] + pic[lo + r] + pic[hi + l] + pic[hi + r]) * 0.04) }
    }
    tex.needsUpdate = true
    cost += (performance.now() - began - cost) * 0.1; if (cost > 4) rest = 0.055
    mesh.material.uniforms.uAlpha.value = fade
    mesh.visible = left > 0.012
    if (!mesh.visible) { awake = false; h.fill(0); trail.fill(0); top.set(now) }
  }
  return mesh
}
