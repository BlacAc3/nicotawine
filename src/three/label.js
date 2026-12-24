import { CanvasTexture, SRGBColorSpace } from 'three'

const SERIF = '"Libre Caslon Display"', SANS = '"Barlow Condensed"'
export const fontsReady = () =>
  Promise.all([document.fonts.load(`40px ${SERIF}`), document.fonts.load(`500 40px ${SANS}`), document.fonts.load(`600 40px ${SANS}`)]).catch(() => {})

const finish = (cv) => {
  const t = new CanvasTexture(cv)
  t.colorSpace = SRGBColorSpace
  t.anisotropy = 8
  return t
}

export const canvasMap = finish
export const loadImage = (src) => new Promise((done) => { const im = new Image(); im.onload = () => done(im); im.onerror = () => done(null); im.src = src })
// A label photo. It arrives after the bottle is built; `ready` says when it is there.
export function photoMap(src) {
  const cv = document.createElement('canvas'), img = new Image(), map = finish(cv)
  cv.width = cv.height = 4
  const ready = new Promise((done) => { img.onload = () => { cv.width = img.width; cv.height = img.height; cv.getContext('2d').drawImage(img, 0, 0); map.dispose(); map.needsUpdate = true; done() }; img.onerror = done })
  img.src = src
  return { map, ready }
}
