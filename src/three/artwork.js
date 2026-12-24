// Front labels drawn after the producers' own, for the bottles whose photos are too small to use.
// Every drawing is in millimetres-times-ten (100 units = 1 cm of label), with x = 0 at the front of the bottle.
const SERIF = '"Libre Caslon Display"', SANS = '"Barlow Condensed"'

const text = (c, s, x, y, font, { width, fill, space = 0, align = 'center', bold = 0 } = {}) => {
  c.font = font; c.textAlign = align; if (fill) c.fillStyle = fill
  if ('letterSpacing' in c) c.letterSpacing = `${space}px`
  c.save(); c.translate(x, y)
  if (width) c.scale(width / c.measureText(s).width, 1) // set to the width it has on the real label
  c.fillText(s, 0, 0); if (bold) { c.strokeStyle = c.fillStyle; c.lineWidth = bold; c.strokeText(s, 0, 0) } c.restore()
  if ('letterSpacing' in c) c.letterSpacing = '0px'
}
const gold = (c, x0, y0, x1, y1) => { const g = c.createLinearGradient(x0, y0, x1, y1); [['#8f6f2c', 0], ['#e9d48c', 0.3], ['#b8923f', 0.55], ['#f0dfa0', 0.8], ['#96752f', 1]].forEach(([k, o]) => g.addColorStop(o, k)); return g }
const disc = (c, x, y, r, fill) => { c.beginPath(); c.arc(x, y, r, 0, 7); c.fillStyle = fill; c.fill() }
const shape = (c, fill, d) => { c.fillStyle = fill; c.fill(new Path2D(d)) }
const line = (c, stroke, w, d) => { c.strokeStyle = stroke; c.lineWidth = w; c.lineCap = c.lineJoin = 'round'; c.stroke(new Path2D(d)) }

// Scanavino: white card, small capitals, and a square seal that hangs over the lower left corner.
function scanavino(c, w, [ribbon, script, seal]) {
  const ink = '#1b1819'
  c.fillStyle = '#fbfaf7'; c.beginPath(); c.roundRect(-445, 0, 890, 700, 8); c.fill()
  c.fillStyle = gold(c, -400, 0, 400, 0); c.fillRect(-405, 28, 810, 5); c.fillRect(-405, 668, 810, 5)
  // The name, with its tall S and the swash between A, V and I.
  text(c, 'S', -196, 160, `112px ${SERIF}`, { fill: ink, bold: 3.5 }); text(c, 'CANAVINO', 32, 158, `86px ${SERIF}`, { width: 392, fill: ink, bold: 3.5 })
  line(c, ink, 5, 'M44 150C60 176 92 180 118 168')
  const [big, small] = w.slug.includes('barolo') ? ['BAROLO', 262] : ['MOSCATO D’ASTI', 420]
  text(c, big, 0, 396, `64px ${SERIF}`, { width: small, fill: ink, bold: 2.5 })
  text(c, 'DENOMINAZIONE DI ORIGINE CONTROLLATA', 0, 432, `600 17px ${SANS}`, { width: 372, fill: ink }); text(c, 'E GARANTITA', 0, 453, `600 17px ${SANS}`, { width: 110, fill: ink })
  // Restored from the producer's label, at the places measured on its photo.
  c.save(); c.globalCompositeOperation = 'multiply'
  if (ribbon) c.drawImage(ribbon, -204, 145, 395, 197)
  if (script) c.drawImage(script, -190, 471, 376, 188)
  c.restore()
  if (seal) c.drawImage(seal, -476, 462, 320, 320)
}
// w, h: the drawing's size in the same units
export const art = { scanavino: { w: 960, h: 782, draw: scanavino, images: (w) => ['scanavino-ribbon', 'scanavino-script', w.label.image] } }

// images: restored pieces of the real label, in the order `art` lists them. Without them the label is drawn plain.
export function drawLabel(wine, images = []) {
  const a = art[wine.label.draw], k = 2, cv = document.createElement('canvas')
  cv.width = a.w * k; cv.height = a.h * k
  const c = cv.getContext('2d'); c.scale(k, k); c.translate(a.w / 2, 0); a.draw(c, wine, images)
  return cv
}

// The Diva neck wrap: its logo in slanting rows, spaced as on the photo, where the neck is 1081 units round.
// The rows are set so the pattern meets itself at the back. tall: height of the wrap over its length round the neck.
export function drawCapsule(tall, logo) {
  const cv = document.createElement('canvas'), c = cv.getContext('2d'), R = 1081, k = 2048 / R
  cv.width = 2048; cv.height = Math.round(2048 * tall)
  if (!logo) return cv
  c.scale(k, k)
  const h = R * tall, w = 200, lh = (w * logo.height) / logo.width
  for (let i = -9; i < 10; i++) for (let j = -9; j < 10; j++) {
    const x = R / 2 - 17 - 75 * i + 171.2 * j, y = h - 268 + 225 * i + 135 * j
    if (x < -w || x > R + w || y < -w || y > h + w) continue
    c.save(); c.translate(x, y); c.rotate(-0.33); c.drawImage(logo, -w / 2, -lh / 2, w, lh); c.restore()
  }
  return cv
}
