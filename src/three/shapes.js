import { Path, Vector2 } from 'three'
import { outlines } from './outlines.js'

// All measurements are centimetres, taken as half-profiles from the axis outwards.
function trace(start, steps, n = 14) {
  const p = new Path().moveTo(...start)
  for (const s of steps) s.length === 2 ? p.lineTo(...s) : p.bezierCurveTo(...s)
  const pts = []
  p.curves.forEach((c, i) => {
    const q = c.getPoints(c.isLineCurve ? 1 : n)
    pts.push(...(i ? q.slice(1) : q))
  })
  return pts.map((v) => new Vector2(Math.max(v.x, 0), v.y))
}

export const bottles = {} // filled below from the traced outlines
// A traced bottle includes its capsule, so the glass under that is a touch narrower.
const traced = (b) => {
  const under = b.points.filter(([, y]) => y > 0.12 && y < b.H - 0.3).map(([r, y]) => [y > b.foil ? r - 0.05 : r, y])
  const foot = under[0][0], top = under.at(-1)[0]
  return trace([0, 0.9], [[0.4 * foot, 0.8, 0.7 * foot, 0.3, foot - 0.45, 0], [foot - 0.2, 0], ...under, [top, b.H - 0.2], [top - 0.1, b.H], [top - 0.45, b.H], [top - 0.45, b.H - 1.5]])
}
export const radiusAt = (b, y) => {
  const p = b.points; let i = 0
  while (i < p.length - 2 && p[i + 1][1] < y) i++
  const [r0, y0] = p[i], [r1, y1] = p[i + 1]
  return r0 + ((r1 - r0) * (y - y0)) / (y1 - y0 || 1)
}
for (const [k, o] of Object.entries(outlines)) { // four heights the wine can stand at, from full down to the shoulder
  const body = o.points.filter(([r]) => r > o.r * 0.9).at(-1)[1]
  bottles[k] = { ...o, traced: true, fills: [o.H - 5.5, o.H - 7, (o.H - 7 + body) / 2, body] }
}
export const bottlePoints = traced

export const glasses = {
  bordeaux: { H: 23.5, yb: 10.2, r: 4.75, rim: 3.35, foot: 3.9 },
  white: { H: 21.5, yb: 10.4, r: 4.0, rim: 2.9, foot: 3.6 },
  flute: { H: 24.5, yb: 11, r: 3.0, rim: 2.35, foot: 3.4 },
  port: { H: 17.5, yb: 8, r: 3.15, rim: 2.35, foot: 3.1 },
}
const bowl = (g) => {
  const h = g.H - g.yb
  return [0.75 * g.r, g.yb, g.r, g.yb + 0.16 * h, g.r, g.yb + 0.38 * h]
}
const upper = (g) => {
  const h = g.H - g.yb
  return [g.r, g.yb + 0.62 * h, g.rim + 0.12, g.yb + 0.82 * h, g.rim, g.H]
}
export const glassPoints = (g) =>
  trace([0, 0], [[g.foot - 0.1, 0], [g.foot, 0, g.foot, 0.18, g.foot - 0.1, 0.18],
    [g.foot * 0.5, 0.45, 0.45, 0.5, 0.36, 2.2], [0.34, g.yb - 2], [0.34, g.yb - 0.9, 0.5, g.yb - 0.35, 0.9, g.yb - 0.1],
    [0.9 + 0.3 * g.r, g.yb + 0.02, g.r, g.yb + 0.16 * (g.H - g.yb), g.r, g.yb + 0.38 * (g.H - g.yb)], upper(g)], 18)

// The inside of the bowl, as a height-to-radius table that also knows its volume.
export function bowlTable(g) {
  const wall = 0.1
  const pts = trace([0, g.yb], [bowl(g), upper(g)], 40)
  const outer = glassPoints(g).filter((p, i, all) => p.y > g.yb - 0.2 && p.y > all[i - 1].y)
  const N = 160, y0 = g.yb + 0.05, dy = (g.H - y0) / N
  const R = new Float32Array(N + 1), V = new Float32Array(N + 1)
  const across = (list, y, k) => { const a = list[k], b = list[k + 1]; return a.x + (b.x - a.x) * Math.min(1, Math.max(0, (y - a.y) / (b.y - a.y || 1))) }
  let j = 0, o = 0
  for (let i = 0; i <= N; i++) {
    const y = y0 + i * dy
    while (j < pts.length - 2 && pts[j + 1].y < y) j++
    while (o < outer.length - 2 && outer[o + 1].y < y) o++
    R[i] = Math.max(0.01, Math.min(across(pts, y, j), across(outer, y, o)) - wall)
    if (i) V[i] = V[i - 1] + (Math.PI * dy * (R[i] ** 2 + R[i - 1] ** 2)) / 2
  }
  const at = (y) => {
    const f = Math.min(N, Math.max(0, (y - y0) / dy)), i = Math.min(N - 1, f | 0)
    return R[i] + (R[i + 1] - R[i]) * (f - i)
  }
  const levelFor = (ml) => {
    let i = 1
    while (i < N && V[i] < ml) i++
    const t = Math.min(1, Math.max(0, (ml - V[i - 1]) / (V[i] - V[i - 1] || 1)))
    return y0 + (i - 1 + t) * dy
  }
  const floorAt = (r) => {
    let i = 0
    while (i < N && R[i] < r) i++
    return y0 + i * dy
  }
  const points = [new Vector2(0, y0)]
  for (let i = 0; i <= N; i += 4) points.push(new Vector2(R[i], y0 + i * dy))
  return { at, levelFor, floorAt, points, y0, top: g.H, volume: V[N] }
}
