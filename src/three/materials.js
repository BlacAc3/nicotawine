import {
  Color, DoubleSide, Mesh, MeshBasicMaterial, MeshPhysicalMaterial, PMREMGenerator, Scene, Vector3, Vector4, BoxGeometry, BackSide, FrontSide,
} from 'three'

// A photographer's light tent: two tall softboxes, one overhead, on a grey room.
export const LIGHT = '#f1ede8'

export function studio(renderer) {
  const s = new Scene(), box = new BoxGeometry(1, 1, 1)
  const add = (x, y, z, w, h, d, v, side) => {
    const m = new Mesh(box, new MeshBasicMaterial({ color: new Color(v, v, v), side: side ?? FrontSide }))
    m.position.set(x, y, z); m.scale.set(w, h, d); s.add(m)
  }
  add(0, 0, 0, 40, 30, 40, 0.5, BackSide)
  add(-14, 3, 9, 1, 19, 7, 10)
  add(15, 4, 3, 1, 21, 2.6, 7)
  add(0, 14, 2, 16, 0.5, 10, 5)
  add(0, -14, 0, 30, 0.5, 30, 0.35)
  const g = new PMREMGenerator(renderer), t = g.fromScene(s, 0.012).texture
  g.dispose(); box.dispose(); s.children.forEach((m) => m.material.dispose())
  return t
}

// Coloured liquid and coloured glass are lit from behind by a soft pale light.
// Light is absorbed with distance (Beer-Lambert), so thin edges glow and deep parts darken,
// without a costly transmission pass.
export function throughMaterial({ back, wine, glass = [0, 0, 0], mode, rough = 0.14 }) {
  const u = {
    uBack: { value: back },
    uWine: { value: new Vector3(...wine) },
    uGlass: { value: new Vector3(...glass) },
    uUp: { value: new Vector3(0, 1, 0) },
    uLevel: { value: 99 },
    uBrim: { value: new Float32Array(64) }, // ripple height where the wine meets the glass, all the way round
    uTilt: { value: new Vector4() }, // slope x, slope z, dish, level
  }
  const m = new MeshPhysicalMaterial({ color: 0x000000, roughness: rough, specularIntensity: mode === 'bottle' ? 0.6 : mode === 'surface' ? 0.42 : 0.2 })
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u)
    s.vertexShader = s.vertexShader
      .replace('#include <common>', `#include <common>\nvarying vec3 vL;${mode === 'surface' ? 'attribute float aDepth; varying float vD;' : ''}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>\nvL = position;${mode === 'surface' ? 'vD = aDepth;' : ''}`)
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>
        varying vec3 vL; ${mode === 'surface' ? 'varying float vD;' : ''}
        uniform vec3 uBack, uWine, uGlass, uUp; uniform float uLevel; uniform vec4 uTilt;
        ${mode === 'body' ? `uniform float uBrim[64];
        float topOf(vec3 p){ float a = fract(atan(p.z, p.x) / 6.28318) * 64., i = floor(a); return uTilt.w + dot(p.xz, uTilt.xy) + uTilt.z * dot(p.xz, p.xz) + mix(uBrim[int(mod(i, 64.))], uBrim[int(mod(i + 1., 64.))], a - i); }` : ''}`)
      .replace('#include <clipping_planes_fragment>', mode === 'body'
        ? 'float under = topOf(vL) - vL.y; if (under < -.04) discard;' : '')
      .replace('#include <emissivemap_fragment>', `
        float nv = clamp(abs(dot(normal, normalize(vViewPosition))), 0., 1.);
        ${mode === 'surface' ? 'float path = vD;' : mode === 'body' ? 'float path = 2. * length(vL.xz) * nv + 1.1;' : 'float path = 2. * length(vL.xz) * nv;'}
        float wet = ${mode === 'bottle' ? 'smoothstep(.06, -.06, dot(vL, uUp) - uLevel)' : '1.'};
        vec3 sig = uGlass / (nv + .22) + uWine * path * wet;
        vec3 lit = uBack * exp(-sig);
        ${mode === 'bottle' ? 'lit *= mix(mix(.86, .42, clamp(uGlass.g * 1.3, 0., 1.)), 1., wet); lit *= mix(.5, 1., smoothstep(0., .4, nv)); lit *= 1. - .35 * smoothstep(.16, .0, abs(dot(vL, uUp) - uLevel));' : ''}
        ${mode === 'bottle' ? '' : `
        // Wine works as a lens: it gathers the light into a bright crescent low on the far side,
        // and thins to a pale line where it climbs the glass.
        float lens = pow(clamp(dot(normal, normalize(vec3(.72, -.5, .48))), 0., 1.), 3.5);
        lit += uBack * exp(-uWine * ${mode === 'surface' ? '1.4) * lens * .12' : '1.9) * lens * .5'};
        ${mode === 'body' ? `lit = mix(lit, uBack * exp(-uWine * .8), .55 * smoothstep(.2, .02, under));
        lit *= 1. - .22 * smoothstep(.5, .22, under) * smoothstep(.12, .24, under);` : ''}`}
        ${mode === 'bottle' ? '// The room reflects off dark glass as a faint grey veil. Real bottles read near black, so take most of it back.\nlit -= .009;' : ''}
        totalEmissiveRadiance += lit;`)
  }
  m.customProgramCacheKey = () => 'through-' + mode
  m.userData.u = u
  return m
}

// A painted bottle: nothing shows through. It keeps the same controls as clear glass, which it ignores.
export function paintMaterial(colour) {
  const m = new MeshPhysicalMaterial({ color: new Color(colour).multiplyScalar(0.78), roughness: 0.34, specularIntensity: 0.6 })
  m.userData.u = { uUp: { value: new Vector3(0, 1, 0) }, uLevel: { value: 99 } }
  return m
}

// Clear crystal: nearly invisible face-on, visible at its edges and in its highlights.
export function crystalMaterial(edge) {
  const m = new MeshPhysicalMaterial({ color: 0x000000, roughness: 0.2, specularIntensity: 0.5, transparent: true, depthWrite: false, side: DoubleSide })
  const u = { uEdge: { value: edge } }
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u)
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform vec3 uEdge;')
      .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\nreflectedLight.directSpecular = vec3(0.);') // no pin-point lamp reflections
      .replace('#include <opaque_fragment>', `
        float nv = clamp(abs(dot(normal, normalize(vViewPosition))), 0., 1.);
        float rim = pow(1. - nv, 2.6);
        float hot = smoothstep(.12, .7, max(outgoingLight.r, outgoingLight.g));
        outgoingLight = mix(uEdge, outgoingLight + vec3(.35), hot);
        diffuseColor.a = clamp(.035 + rim * .6 + hot * .3, 0., 1.);
        #include <opaque_fragment>`)
  }
  m.customProgramCacheKey = () => 'crystal'
  return m
}
