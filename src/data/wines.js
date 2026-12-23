// Sample catalogue. Producers and wines are invented; regions and grapes are real.
// label: t = layout, p = paper, k = ink, a = accent, f = foil
// scale (0 to 4): body, acidity, tannin, sweetness
const L = (t, p, k, a, f) => ({ t, p, k, a, f })

export const wines = [
  { slug: 'quiet-row', name: 'Quiet Row', producer: 'Maison Aldane', style: 'red', grape: 'Cabernet Sauvignon, Merlot', region: 'Médoc, France', vintage: 2019, abv: 13.5, price: 42, stock: 64,
    taste: 'Blackcurrant, cedar and a dry, firm finish', scale: [3, 2, 3, 0], food: ['steak', 'cheese'],
    story: 'Two thirds Cabernet Sauvignon from gravel close to the river, aged fourteen months in oak.', label: L('rows', '#f1efe6', '#17362a', '#7b1733', '#5c1226') },
  { slug: 'low-fog', name: 'Low Fog', producer: 'Harrow & Pine', style: 'red', grape: 'Pinot Noir', region: 'Willamette Valley, USA', vintage: 2022, abv: 13, price: 38, stock: 40, bottle: 'burgundy',
    taste: 'Red cherry, forest floor and soft tannin', scale: [1, 3, 1, 0], food: ['mushroom', 'chicken'],
    story: 'Picked early on a cool hillside and handled as little as possible, so it stays light and bright.', label: L('sun', '#d9dfd9', '#23323a', '#a3423a', '#23323a') },
  { slug: 'iron-gate', name: 'Iron Gate', producer: 'Bodega Sorrel', style: 'red', grape: 'Malbec', region: 'Mendoza, Argentina', vintage: 2021, abv: 14, price: 24, stock: 120,
    taste: 'Plum, cocoa and violets, full and smooth', scale: [4, 2, 3, 0], food: ['steak', 'spice'],
    story: 'High-altitude Malbec, where hot days and cold nights give ripe fruit that still tastes fresh.', label: L('block', '#7b1733', '#f1efe6', '#e7c9a4', '#1d1d1b') },
  { slug: 'warm-stone', name: 'Warm Stone', producer: 'Tenuta Orlo', style: 'red', grape: 'Sangiovese', region: 'Chianti Classico, Italy', vintage: 2020, abv: 13.5, price: 29, stock: 88,
    taste: 'Sour cherry, dried herbs and lively acidity', scale: [2, 4, 3, 0], food: ['mushroom', 'cheese'],
    story: 'A table wine in the best sense. The acidity cuts through tomato, oil and hard cheese.', label: L('arch', '#ece2cf', '#4a2618', '#b4512c', '#7a2c1b') },
  { slug: 'salt-line', name: 'Salt Line', producer: 'Quinta Miragem', style: 'white', grape: 'Albariño', region: 'Rías Baixas, Spain', vintage: 2024, abv: 12.5, price: 23, stock: 96, bottle: 'flute',
    taste: 'Lime, green apple and a salty edge', scale: [1, 4, 0, 0], food: ['oysters', 'spice'],
    story: 'Grown a few kilometres from the Atlantic on vines trained overhead to stay dry in the sea air.', label: L('waves', '#eef1ec', '#1f4d5c', '#4b93a0', '#1f4d5c') },
  { slug: 'pale-field', name: 'Pale Field', producer: 'Domaine Vessel', style: 'white', grape: 'Chardonnay', region: 'Burgundy, France', vintage: 2021, abv: 13, price: 46, stock: 36,
    taste: 'Lemon curd, toasted hazelnut, round and dry', scale: [3, 3, 0, 0], food: ['chicken', 'oysters'],
    story: 'Fermented in barrel and left on its lees for ten months, which gives the creamy texture.', label: L('sun', '#f2edd9', '#2f3b22', '#cfa837', '#c8ab54') },
  { slug: 'glass-hill', name: 'Glass Hill', producer: 'Weingut Lenne', style: 'white', grape: 'Riesling', region: 'Mosel, Germany', vintage: 2023, abv: 9.5, price: 27, stock: 52, bottle: 'flute',
    taste: 'Peach, slate and gentle sweetness', scale: [1, 4, 0, 2], food: ['spice', 'cheese'],
    story: 'From a slope so steep it is picked by hand on ropes. Low in alcohol, off-dry and very fresh.', label: L('arch', '#e4e9dc', '#234034', '#8aa33c', '#8f9a4a') },
  { slug: 'first-light', name: 'First Light', producer: 'Three Kettles', style: 'white', grape: 'Sauvignon Blanc', region: 'Marlborough, New Zealand', vintage: 2024, abv: 12.5, price: 19, stock: 140, bottle: 'bordeaux',
    taste: 'Passionfruit, cut grass and grapefruit', scale: [1, 4, 0, 0], food: ['oysters', 'chicken'],
    story: 'Picked at night to keep the fruit cold, then bottled young while it is still sharp and loud.', label: L('block', '#d8dd6a', '#1f3a2b', '#1f3a2b', '#e9ecd0') },
  { slug: 'late-terrace', name: 'Late Terrace', producer: 'Mas Corail', style: 'rose', grape: 'Grenache, Cinsault', region: 'Provence, France', vintage: 2024, abv: 12.5, price: 26, stock: 110,
    taste: 'Wild strawberry, melon and a dry finish', scale: [1, 3, 0, 0], food: ['chicken', 'spice'],
    story: 'Pressed straight away so the skins leave only a little colour. Dry, pale and easy to like.', label: L('waves', '#f7efe8', '#8d3b34', '#e39a86', '#f3e3da') },
  { slug: 'red-tile', name: 'Red Tile', producer: 'Bodega Sorrel', style: 'rose', grape: 'Garnacha', region: 'Navarra, Spain', vintage: 2023, abv: 13.5, price: 18, stock: 75, bottle: 'bordeaux',
    taste: 'Ripe raspberry, orange peel, fuller bodied', scale: [2, 3, 1, 0], food: ['spice', 'mushroom'],
    story: 'A deeper rosé, left on its skins overnight. It has enough weight for grilled food.', label: L('rows', '#f0d9cc', '#6d2323', '#c4523e', '#c4523e') },
  { slug: 'small-hours', name: 'Small Hours', producer: 'Veuve Lacroix-Aubin', style: 'sparkling', grape: 'Pinot Noir, Chardonnay', region: 'Champagne, France', vintage: 'NV', abv: 12, price: 58, stock: 60,
    taste: 'Brioche, green apple and fine bubbles', scale: [2, 4, 0, 0], food: ['oysters', 'chicken'],
    story: 'A blend of several harvests, rested three years on its lees in chalk cellars.', label: L('arch', '#f3f0e3', '#1c2b28', '#b99a45', '#c3a453') },
  { slug: 'open-window', name: 'Open Window', producer: 'Cantina Brezza', style: 'sparkling', grape: 'Glera', region: 'Prosecco, Italy', vintage: 2024, abv: 11, price: 21, stock: 130,
    taste: 'Pear, white flowers, light and fruity', scale: [0, 3, 0, 1], food: ['spice', 'oysters'],
    story: 'Made in tank rather than bottle, which keeps the fruit simple and fresh. Good before dinner.', label: L('block', '#dfe9e6', '#27505a', '#27505a', '#dfe5df') },
  { slug: 'ten-winters', name: 'Ten Winters', producer: 'Quinta Miragem', style: 'fortified', grape: 'Touriga Nacional blend', region: 'Douro, Portugal', vintage: '10 yr', abv: 20, price: 44, stock: 48,
    taste: 'Toasted almond, fig and caramel, sweet', scale: [3, 2, 1, 4], food: ['chocolate', 'cheese'],
    story: 'A tawny port aged an average of ten years in wood, which turns it from red to amber.', label: L('rows', '#231f1a', '#ecd9b2', '#c98a3b', '#8b4a1c') },
  { slug: 'dry-harbour', name: 'Dry Harbour', producer: 'Bodegas Almena', style: 'fortified', grape: 'Palomino', region: 'Jerez, Spain', vintage: 'NV', abv: 17, price: 28, stock: 44,
    taste: 'Walnut, orange peel, completely dry', scale: [2, 2, 0, 0], food: ['cheese', 'mushroom'],
    story: 'Amontillado sherry. It starts life under a layer of yeast, then darkens in contact with air.', label: L('sun', '#efe3c8', '#3a2417', '#a4531c', '#3a2417') },

  // Rare bottles. fill: 0 = into neck, 1 = base of neck, 2 = top shoulder, 3 = upper mid shoulder
  { slug: 'aldane-1982', name: 'Grand Clos', producer: 'Maison Aldane', style: 'red', rare: true, grape: 'Cabernet Sauvignon, Merlot', region: 'Pauillac, France', vintage: 1982, abv: 12.5, price: 1450, stock: 2, fill: 2,
    taste: 'Cedar, tobacco leaf and dried fig', scale: [3, 2, 2, 0], food: ['steak', 'cheese'],
    condition: 'Label lightly bin-soiled, foil intact', storage: 'One private cellar since release',
    story: 'From a warm, generous year. Stand it upright for a day, then decant gently just before serving.', label: L('arch', '#e6d9b8', '#2b241a', '#7b1733', '#5c1226') },
  { slug: 'aldane-1996', name: 'Grand Clos', producer: 'Maison Aldane', style: 'red', rare: true, grape: 'Cabernet Sauvignon, Merlot', region: 'Pauillac, France', vintage: 1996, abv: 12.5, price: 620, stock: 5, fill: 1,
    taste: 'Blackcurrant, pencil lead, still firm', scale: [3, 3, 3, 0], food: ['steak', 'cheese'],
    condition: 'Label clean, foil intact', storage: 'Temperature-controlled warehouse since 1999',
    story: 'A cooler year with long ageing in it. Ready now with air, and should hold for another decade.', label: L('arch', '#ece1c6', '#2b241a', '#7b1733', '#5c1226') },
  { slug: 'orlo-1971', name: 'Riserva Vecchia', producer: 'Tenuta Orlo', style: 'red', rare: true, grape: 'Nebbiolo', region: 'Barolo, Italy', vintage: 1971, abv: 13, price: 780, stock: 1, fill: 3,
    taste: 'Dried rose, tar and orange peel', scale: [2, 4, 3, 0], food: ['mushroom', 'cheese'],
    condition: 'Label torn at one corner, slight sign of seepage', storage: 'Two owners, second cellar inspected by us',
    story: 'The fill is lower than we like, and the price says so. A bottle for the curious, not for a gift.', label: L('sun', '#dccfae', '#3b2618', '#8e3b22', '#4b1d15') },
  { slug: 'orlo-2010', name: 'Riserva', producer: 'Tenuta Orlo', style: 'red', rare: true, grape: 'Nebbiolo', region: 'Barolo, Italy', vintage: 2010, abv: 14, price: 210, stock: 9, fill: 0,
    taste: 'Red cherry, rose, firm and dry', scale: [3, 4, 4, 0], food: ['steak', 'mushroom'],
    condition: 'As released', storage: 'Bought direct from the estate',
    story: 'Young for a Barolo of this standing. Give it two hours in a decanter or ten years in a cellar.', label: L('sun', '#efe6d0', '#3b2618', '#8e3b22', '#4b1d15') },
]

export const byStyle = (s) => wines.find((w) => w.style === s)
export const bySlug = (s) => wines.find((w) => w.slug === s)
export const rares = wines.filter((w) => w.rare)
export const place = (w) => w.region.split(',')[0]

export const fills = ['Into the neck', 'Base of the neck', 'Top of the shoulder', 'Middle of the shoulder']
export const fillNotes = [
  'As good as the day it was bottled.',
  'Excellent for a wine over ten years old.',
  'Normal once a bottle passes fifteen years or so.',
  'A warning sign. The cork has let in some air, so the wine may have faded.',
]

export const dishes = {
  steak: { label: 'Steak', wine: 'quiet-row', why: 'Fat and protein soften the dry grip of a firm red, and the wine cuts the richness back.' },
  oysters: { label: 'Oysters', wine: 'salt-line', why: 'A sharp, salty white works the way a squeeze of lemon does.' },
  chicken: { label: 'Roast chicken', wine: 'pale-field', why: 'A round, oaked white matches the weight of the meat and the crisp skin.' },
  spice: { label: 'Something spicy', wine: 'late-terrace', why: 'Chilli makes alcohol and tannin taste hotter. A cold, light rosé has little of either.' },
  mushroom: { label: 'Mushrooms', wine: 'low-fog', why: 'Pinot Noir already tastes a little of forest floor, so the two meet in the middle.' },
  chocolate: { label: 'Chocolate', wine: 'ten-winters', why: 'The wine has to be sweeter than the dessert. Tawny port is, with nuts and caramel besides.' },
}
