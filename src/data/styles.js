// Each style sets the bottle, the glass, the pour and the tint of the paper.
// `sigma` is how strongly the wine absorbs red, green and blue light per centimetre.
export const styles = {
  red: {
    label: 'Red', plural: 'red wines', ground: '#ebe6e1', dot: '#6d1128',
    bottle: 'bordeaux', glassware: 'bordeaux', glassName: 'Large tulip glass',
    sigma: [0.42, 2.4, 1.75], pour: 150,
    temp: '13 to 16 °C', headTemp: '15 °C', chill: 'About 30 minutes in the fridge',
    decant: '30 to 45 minutes', keeps: '3 to 5 days, somewhere cool',
  },
  white: {
    label: 'White', plural: 'white wines', ground: '#ebe9de', dot: '#d3bd55',
    bottle: 'burgundy', glassware: 'white', glassName: 'Medium tulip glass',
    sigma: [0.008, 0.035, 0.19], pour: 150,
    temp: '8 to 12 °C', headTemp: '10 °C', chill: 'About 2 hours in the fridge',
    decant: 'Not needed', keeps: '2 to 3 days in the fridge',
  },
  rose: {
    label: 'Rosé', plural: 'rosé wines', ground: '#efe4de', dot: '#dd8b7c',
    bottle: 'flute', glassware: 'white', glassName: 'Medium tulip glass',
    sigma: [0.006, 0.115, 0.1], pour: 150,
    temp: '8 to 12 °C', headTemp: '9 °C', chill: 'About 2 hours in the fridge',
    decant: 'Not needed', keeps: '2 to 3 days in the fridge',
  },
  sparkling: {
    label: 'Sparkling', plural: 'sparkling wines', ground: '#e6e8e5', dot: '#e3cf86',
    bottle: 'champagne', glassware: 'flute', glassName: 'Tulip flute',
    sigma: [0.006, 0.035, 0.16], pour: 125, bubbles: true,
    temp: '6 to 10 °C', headTemp: '8 °C', chill: 'About 3 hours in the fridge',
    decant: 'Never, it loses its bubbles', keeps: '2 to 3 days with a stopper',
  },
  fortified: {
    label: 'Fortified', plural: 'fortified wines', ground: '#ebe3d8', dot: '#a4531c',
    bottle: 'port', glassware: 'port', glassName: 'Small tulip glass',
    sigma: [0.05, 0.42, 1.3], pour: 75,
    temp: '10 to 14 °C', headTemp: '12 °C', chill: 'About 1 hour in the fridge',
    decant: 'Only for vintage port', keeps: '3 to 8 weeks for tawny',
  },
}
export const styleKeys = Object.keys(styles)
