// Build only: leaves out the parts of three.js that this site never uses (VR, shadow maps, morphs and
// about a dozen shader families), and strips dead branches and comments from the shaders that stay.
// If you start using one of these features, delete its name here. `npm run dev` always runs full three.js.
const unusedShaders = ['background', 'backgroundCube', 'depth', 'distance', 'linedashed', 'meshlambert', 'meshmatcap', 'meshnormal', 'meshphong', 'meshtoon', 'shadow', 'sprite', 'vsm']
const never = new Set(('TRANSMISSION CLEARCOAT CLEARCOATMAP CLEARCOAT_NORMALMAP CLEARCOAT_ROUGHNESSMAP IRIDESCENCE IRIDESCENCEMAP IRIDESCENCE_THICKNESSMAP ANISOTROPY ANISOTROPYMAP DISPERSION RETROREFLECTION '
  + 'DIFFUSE_ROUGHNESS DIFFUSE_ROUGHNESSMAP BUMPMAP NORMALMAP NORMALMAP_TANGENTSPACE NORMALMAP_OBJECTSPACE SKINNING MORPHTARGETS MORPHNORMALS MORPHCOLORS INSTANCING_MORPH BATCHING BATCHING_COLOR FOG LOGARITHMIC_DEPTH_BUFFER ALPHAMAP ALPHAHASH AOMAP LIGHTMAP '
  + 'DISPLACEMENTMAP ROUGHNESSMAP METALNESSMAP EMISSIVEMAP SPECULARMAP SPECULAR_COLORMAP SPECULAR_INTENSITYMAP SHEEN_COLORMAP SHEEN_ROUGHNESSMAP TRANSMISSIONMAP THICKNESSMAP SHADOWMAP LIGHT_PROBES_GRID TANGENT').split(' ').map((n) => 'USE_' + n))
const emptyChunks = /\/(shadowmap_\w+|shadowmask_\w+|lights_toon_\w+|lights_phong_\w+|lights_lambert_\w+|gradientmap_\w+|lightprobes_\w+)\.glsl\.js$/

export function slimGlsl(src) {
  const out = [], open = [] // known: the answer is certain; live: this part stays; done: a part was already kept
  const kept = () => open.every((o) => !o.known || o.live)
  for (const raw of src.replace(/\/\*[\s\S]*?\*\//g, '').split('\n')) {
    const line = raw.replace(/\/\/.*$/, '').trim()
    if (!line) continue
    const d = line.match(/^#\s*(ifdef|ifndef|if|elif|else|endif)\b\s*(\w*)/)
    if (d) {
      const [, word, name] = d
      if (word === 'ifdef' || word === 'ifndef') { const known = never.has(name); if (!known && kept()) out.push(line); open.push({ known, live: word === 'ifndef', done: word === 'ifndef' }); continue }
      if (word === 'if') { if (kept()) out.push(line); open.push({ known: false }); continue }
      const top = open.at(-1)
      if (word === 'endif') { open.pop(); if (!top.known && kept()) out.push(line); continue }
      if (top.known && word === 'else') { top.live = !top.done; continue }
      if (top.known) {
        const names = [...line.matchAll(/defined\( ?(\w+) ?\)/g)].map((m) => m[1])
        if (top.done || (names.length && names.every((n) => never.has(n)))) { top.live = false; continue }
        top.known = false; if (kept()) out.push(line.replace('elif', 'if')); continue
      }
    }
    if (kept()) out.push(line.startsWith('#') ? line : line.replace(/\s+/g, ' ').replace(/ ?([-+*/=<>,;(){}?:&|]) ?/g, '$1'))
  }
  return out.join('\n')
}

const stubs = {
  'webxr/WebXRManager.js': `export class WebXRManager { constructor(){ this.enabled = this.isPresenting = this.cameraAutoUpdate = false }
    addEventListener(){} removeEventListener(){} dispose(){} setAnimationLoop(){} updateCamera(){} getCamera(){ return null } getDepthSensingMesh(){ return null } hasDepthSensing(){ return false } getEnvironmentBlendMode(){ return null } }`,
  'webgl/WebGLShadowMap.js': 'export function WebGLShadowMap(){ this.enabled = false; this.autoUpdate = true; this.needsUpdate = false; this.type = 1; this.render = () => {} }',
  'webgl/WebGLMorphtargets.js': 'export function WebGLMorphtargets(){ return { update(){} } }',
}

export default function slimThree() {
  return {
    name: 'slim-three', apply: 'build', enforce: 'pre',
    config: () => ({ resolve: { alias: [{ find: /^three$/, replacement: 'three/src/Three.js' }] } }),
    load(id) {
      const path = id.split('?')[0]
      if (!path.includes('three/src/renderers/')) return
      for (const k in stubs) if (path.endsWith(k)) return stubs[k]
      const lib = path.match(/ShaderLib\/(\w+)\.glsl\.js$/)
      if (lib && unusedShaders.includes(lib[1])) return 'export const vertex = "", fragment = ""'
      if (emptyChunks.test(path)) return 'export default ""'
    },
    transform(code, id) {
      if (!/three\/src\/renderers\/shaders\/Shader(Chunk|Lib)\/\w+\.glsl\.js/.test(id)) return
      return { code: code.replace(/`([\s\S]*?)`/g, (_, s) => '`' + slimGlsl(s) + '\n`'), map: null }
    },
  }
}
