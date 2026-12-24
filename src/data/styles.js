// The seven groups of drinks. Each sets the glass, the pour, the tint of the paper and general serving advice.
// A drink's own colour is in wines.js, as how strongly it absorbs red, green and blue light per centimetre.
export const styles = {
  red: { label: 'Red', plural: 'red wines', ground: '#ebe6e1', glassware: 'bordeaux', pour: 150, chill: 'About 30 minutes in the fridge' },
  white: { label: 'White', plural: 'white wines', ground: '#ebe9de', glassware: 'white', pour: 150, chill: 'About 2 hours in the fridge' },
  rose: { label: 'Rosé', plural: 'rosé wines', ground: '#efe4de', glassware: 'white', pour: 150, chill: 'About 2 hours in the fridge' },
  sparkling: { label: 'Sparkling', plural: 'sparkling wines', ground: '#e6e8e5', glassware: 'flute', pour: 125, chill: 'About 3 hours in the fridge' },
  fruit: { label: 'Fruit Moscato', short: 'Fruit', plural: 'fruit Moscatos', ground: '#efe8dc', glassware: 'flute', pour: 125, chill: 'About 3 hours in the fridge' },
  free: { label: 'Alcohol-free', plural: 'alcohol-free cocktails', ground: '#ece7e6', glassware: 'white', pour: 150, chill: 'About 3 hours in the fridge' },
  brandy: { label: 'Brandy', plural: 'brandies', ground: '#ebe3d8', glassware: 'port', pour: 50 },
}
export const styleKeys = Object.keys(styles)
export const heroKeys = ['red', 'white', 'rose', 'sparkling', 'fruit'] // on the small shelf in the hero

// The colour light has after crossing `cm` of something that absorbs it, ready for CSS and for three.js.
const srgb = (v) => Math.round(255 * (v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055))
export const through = (sigma, cm) => `#${sigma.map((k) => srgb(Math.min(1, 0.012 + 0.985 * Math.exp(-k * cm))).toString(16).padStart(2, '0')).join('')}`

// Everything the glass and the pour need to know about one drink.
export const look = (w) => ({ ...styles[w.group], sigma: w.liquid, bubbles: !!w.fizz, dot: through(w.liquid, 3) })
export const glassName = (w) => {
  if (w.paint) return 'Painted bottle'
  const [r, g, b] = w.bottleGlass.map((k) => Math.exp(-0.82 * k))
  return Math.max(r, g) < 0.06 ? 'Dark glass' : b > g * 0.6 ? 'Clear glass' : r > g * 1.7 ? 'Amber glass' : 'Green glass'
}
