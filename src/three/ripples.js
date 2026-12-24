// Keeps the ripples on the wine slow, smooth and the same on every screen. The pouring itself is not touched.
// Left alone, small ripples cross the glass so fast that the surface trembles for seconds after a pour, and a
// 144 Hz screen makes them higher than a 60 Hz one. Here they move at half speed, short ones fade first, and once
// nothing falls into the glass any more the surface comes to rest, as wine does.
const HIGH = 0.42 // cm, the tallest ripple
const PACE = 0.5 // how fast ripples travel, against the wave sum's own speed
const SMOOTH = [4, 13] // how quickly short ripples fade: while wine is falling in, and once it has stopped
const REST = [0.6, 4.5] // the same for all ripples
const SHAKE = 2.4 // the width of the pushes sent once a frame while the glass is shaken
const DROP = 0.015 // a push weaker than this is only a tear of wine running back down the glass

// The glass also moves by itself now and then, to show that it can be moved. That is an invitation, not a shake:
// the wine sways instead of being thrown up the side. A visitor's own shake keeps its full strength.
const HINT = 34, SWAY = 9

export function steady(play) {
  const { waves, jolt } = play
  play.jolt = (v) => jolt.call(play, v === HINT ? SWAY : v)
  const { hit, step } = waves, M = Math.sqrt(waves.a.length), was = new Float32Array(waves.a.length)
  const slice = (dt, R) => dt / Math.max(1, Math.ceil((dt * 27 * 1.5 * (M - 1)) / (2 * R)))
  let size = 1, often = 1, before = 0, quiet = 1 // quiet: seconds since wine last fell in
  waves.hit = (x, z, power, wide) => {
    if (Math.abs(power) > DROP) quiet = 0
    hit.call(waves, x, z, power * size * (wide === SHAKE ? often : 1), wide)
  }
  waves.step = (dt, R) => {
    const { a, b, on, in: inside } = waves, pace = dt * PACE, now = slice(pace, R)
    // Ripples are stored as movement per step, so when the step changes length they are brought along.
    if (before && Math.abs(now / before - 1) > 0.01) for (const k of on) b[k] *= now / before
    before = now; size = Math.min(1, now / slice(PACE / 60, R)); often = Math.min(1, dt * 60)
    step.call(waves, pace, R)
    if (!waves.energy) return
    quiet += dt
    const calm = Math.min(1, quiet / 0.35), mix = ([from, to]) => from + (to - from) * calm
    const soft = Math.min(0.22, 1 - Math.exp(-mix(SMOOTH) * dt)), keep = Math.exp(-mix(REST) * dt)
    for (const v of [a, b]) {
      was.set(v)
      for (const k of on) { const m = was[k]; let sum = 0; for (const n of [k - 1, k + 1, k - M, k + M]) sum += inside[n] ? was[n] - m : 0; v[k] = (m + sum * soft) * keep }
    }
    let top = 0
    for (const k of on) top = Math.max(top, Math.abs(a[k]))
    if (top > HIGH) { const f = HIGH / top; for (const k of on) { a[k] *= f; b[k] *= f } waves.energy *= f * f }
  }
}
