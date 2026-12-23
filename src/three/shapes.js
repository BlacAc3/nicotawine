import { Path, Vector2 } from 'three'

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

const base = (r) => [[r - 0.5, 0], [r - 0.15, 0, r, 0.15, r, 0.6]]
const lip = (r, y) => [[r, y - 1.1], [r + 0.16, y - 1.05], [r + 0.16, y - 0.25], [r + 0.16, y - 0.05, r + 0.05, y, r - 0.1, y], [r - 0.45, y], [r - 0.45, y - 1.5]]

export const bottles = {
  bordeaux: { H: 30, r: 3.75, neck: 1.42, foil: 22.8, label: [4.2, 16.2], fills: [24.6, 22.6, 21.4, 20.4],
    body: [[3.75, 18.6], [3.75, 20.6, 1.75, 20.9, 1.42, 23.2]] },
  burgundy: { H: 29.6, r: 4.15, neck: 1.42, foil: 23.4, label: [3.4, 13], fills: [25, 23, 21, 19],
    body: [[4.15, 14], [4.15, 18.4, 1.75, 19.4, 1.42, 24]] },
  flute: { H: 33, r: 3.7, neck: 1.35, foil: 27, label: [3.6, 14], fills: [28, 26, 24, 22],
    body: [[3.7, 13.5], [3.7, 20, 1.6, 21.5, 1.35, 27.4]] },
  champagne: { H: 31.5, r: 4.4, neck: 1.5, foil: 21.6, label: [3.6, 12.2], fills: [26, 24, 22, 20],
    body: [[4.4, 13], [4.4, 18.6, 2, 19.6, 1.5, 26]] },
  port: { H: 28.5, r: 3.95, neck: 1.5, foil: 23.4, label: [3.8, 14.2], fills: [23, 20.6, 19.6, 18.4],
    body: [[3.95, 16.6], [3.95, 18.6, 1.6, 18.2, 1.5, 19.8], [1.55, 20.6, 1.85, 21.4, 1.75, 22.6], [1.65, 23.6, 1.5, 23.8, 1.5, 24.6]] },
}
export const bottlePoints = (b) => trace([0, 0.9], [[0.4 * b.r, 0.8, 0.7 * b.r, 0.3, b.r - 0.5, 0], ...base(b.r).slice(1), ...b.body, ...lip(b.neck, b.H)])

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
