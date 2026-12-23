import { CanvasTexture, SRGBColorSpace } from 'three'
import { styles } from '../data/styles.js'

const SERIF = '"Libre Caslon Display"', SANS = '"Barlow Condensed"'
export const fontsReady = () =>
  Promise.all([document.fonts.load(`40px ${SERIF}`), document.fonts.load(`500 40px ${SANS}`), document.fonts.load(`600 40px ${SANS}`)]).catch(() => {})

const kind = { red: 'Red wine', white: 'White wine', rose: 'Rosé wine', sparkling: 'Sparkling wine', fortified: 'Fortified wine' }

function motif(c, t, W, H, a, k) {
  c.save()
  c.strokeStyle = a
  c.fillStyle = a
  if (t === 'rows') { // vine rows running to a horizon
    c.beginPath(); c.rect(90, 80, W - 180, 330); c.clip()
    c.lineWidth = 5
    for (let i = -14; i <= 14; i++) { c.beginPath(); c.moveTo(W / 2 + i * 12, 190); c.lineTo(W / 2 + i * 92, 420); c.stroke() }
    c.beginPath(); c.moveTo(90, 190); c.bezierCurveTo(300, 120, 520, 210, W - 90, 150); c.lineTo(W - 90, 196); c.lineTo(90, 196); c.fill()
  } else if (t === 'sun') { // a low sun cut by strata
    c.beginPath(); c.arc(W / 2 + 90, 270, 170, 0, 7); c.fill()
    c.fillStyle = k.paper
    for (let i = 0; i < 6; i++) c.fillRect(0, 262 + i * 32, W, 5 + i * 3)
  } else if (t === 'arch') { // cellar vault
    c.lineWidth = 5
    for (let i = 0; i < 6; i++) { const r = 190 - i * 30; c.beginPath(); c.moveTo(W / 2 - r, 420); c.lineTo(W / 2 - r, 280); c.arc(W / 2, 280, r, Math.PI, 0); c.lineTo(W / 2 + r, 420); c.stroke() }
  } else if (t === 'waves') {
    c.lineWidth = 6
    for (let j = 0; j < 7; j++) { c.beginPath(); for (let x = 80; x <= W - 80; x += 8) { const y = 130 + j * 44 + Math.sin(x / 70 + j * 0.9) * (6 + j * 3); x === 80 ? c.moveTo(x, y) : c.lineTo(x, y) } c.stroke() }
  }
  c.restore()
}

function fit(c, text, font, size, max) {
  do { c.font = font(size); size -= 4 } while (c.measureText(text).width > max && size > 20)
}

const finish = (cv) => {
  const t = new CanvasTexture(cv)
  t.colorSpace = SRGBColorSpace
  t.anisotropy = 8
  return t
}

export function frontLabel(w) {
  const W = 900, H = 1080, cv = document.createElement('canvas')
  cv.width = W; cv.height = H
  const c = cv.getContext('2d'), { t, p, k, a } = w.label
  c.fillStyle = p; c.fillRect(0, 0, W, H)
  motif(c, t, W, H, a, { paper: p })
  c.fillStyle = k
  c.textAlign = 'center'
  const big = t === 'block'
  if (big) {
    c.textAlign = 'left'
    c.font = `600 48px ${SANS}`; c.fillText(w.producer, 80, 130)
    const parts = w.name.split(' ')
    parts.forEach((s, i) => { fit(c, s, (z) => `${z}px ${SERIF}`, 290, W - 150); c.fillText(s, 74, 400 + i * 230) })
    c.fillStyle = a; c.fillRect(80, 740, W - 160, 8); c.fillStyle = k
  } else {
    c.font = `600 48px ${SANS}`; c.fillText(w.producer, W / 2, 510)
    fit(c, w.name, (z) => `${z}px ${SERIF}`, 168, W - 130); c.fillText(w.name, W / 2, 660)
  }
  const x = big ? 80 : W / 2
  c.font = `600 60px ${SANS}`; c.fillText(kind[w.style], x, big ? 825 : 760)
  c.font = `500 48px ${SANS}`; c.fillText(w.region, x, big ? 885 : 822)
  if (w.grape.length < 30) c.fillText(w.grape, x, big ? 940 : 878)
  c.font = `600 50px ${SANS}`
  c.textAlign = 'left'; c.fillText(String(w.vintage), 80, 1010)
  c.textAlign = 'right'; c.font = `500 42px ${SANS}`; c.fillText(`${w.abv}% vol  750 ml`, W - 80, 1010)
  return finish(cv)
}

export function backLabel(w) {
  const W = 760, H = 800, cv = document.createElement('canvas')
  cv.width = W; cv.height = H
  const c = cv.getContext('2d'), { p, k, a } = w.label, s = styles[w.style]
  c.fillStyle = p; c.fillRect(0, 0, W, H)
  c.fillStyle = k
  c.font = `64px ${SERIF}`; c.fillText('How it tastes', 60, 120)
  c.font = `500 46px ${SANS}`
  let y = 185, line = ''
  for (const word of (w.taste + '.').split(' ')) {
    if (c.measureText(line + word).width > W - 120) { c.fillText(line, 60, y); y += 52; line = '' }
    line += word + ' '
  }
  c.fillText(line, 60, y)
  c.fillStyle = a; c.fillRect(60, y + 44, W - 120, 5); c.fillStyle = k
  y += 118
  for (const [h, v] of [['Serve at', s.temp], ['Glass', s.glassName], ['Decant', s.decant.split(',')[0]]]) {
    c.font = `500 40px ${SANS}`; c.fillText(h, 60, y)
    c.font = `600 40px ${SANS}`; c.fillText(v, 230, y); y += 58
  }
  c.font = `500 42px ${SANS}`; c.fillText('Contains sulphites. Drink responsibly.', 60, H - 60)
  return finish(cv)
}
