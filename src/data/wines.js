// The Italian portfolio: 34 drinks, taken from NICOTAWINES ITALIAN PORTFOLIO.pdf. `page` is the PDF page.
// A fact the portfolio doesn't give is left out here, and the site then hides it. Never fill one in by guessing.
//
// liquid: how strongly the drink absorbs red, green and blue light per centimetre
// glass: the bottle glass, the same way. paint: an opaque bottle in this colour instead.
// label.photo: flattened from the producer's photo (public/labels). label.draw: drawn in src/three/label.js.
const RUBY = [0.3, 2.3, 1.75], GARNET = [0.26, 1.5, 1.6], DEEP = [0.42, 2.4, 1.75], VIOLET = [0.5, 2.5, 1.45]
const PALE = [0.008, 0.03, 0.15], GREENISH = [0.02, 0.026, 0.17], GOLD = [0.012, 0.052, 0.25]
const BLACK = [5.3, 5.2, 5.8], GREEN = [0.8, 0.5, 1.7], BROWN = [5.2, 5.8, 6.5], OCHRE = [1.38, 2.3, 5.4], OLIVE = [4.35, 4.25, 5.3], CLEAR = [0.015, 0.015, 0.02], WHITE = [0.16, 0.16, 0.17]
const JET = [5.4, 5.4, 5.2]

const MIRAL = { producer: 'fina', line: 'Miral', shape: 'conic', bottleGlass: OLIVE, organic: true, region: 'Western Sicily', training: 'Spurred cordon and Guyot',
  vinification: 'Soft pressing and maceration at about 15 °C, then stainless steel tanks.', casesPerPallet: 108, capsule: '#c27726' }
const JANARE = { producer: 'janare', line: 'Alfabeto', shape: 'slim', region: 'Sannio, Campania', altitude: '100 to 400 m', training: 'Guyot', capsule: '#17140f',
  story: 'Grapes chosen each vintage from different soils across the estate: volcanic ignimbrite, river terraces and the old black soil of the marl hills.' }
const TORRE = { producer: 'frentana', line: 'Torre Vinaria', shape: 'shouldered', region: 'Rocca San Giovanni, Abruzzo', soil: 'Clay and limestone' }
const DIVA = { producer: 'perlino', line: 'Diva di Sera', group: 'fruit', shape: 'diva', region: 'Asti, Piedmont', abv: 6, fizz: true, capsule: '#161314', capsuleArt: 'diva', screw: true, page: 28 }
const DOLCE = { producer: 'dolcevita', group: 'free', shape: 'dolcevita', region: 'Italy', alcoholFree: true, fizz: true, screw: true, paint: '#f3f1ef', capsule: '#efedeb', grapes: 'Italian grapes, freshly squeezed',
  kind: 'Sparkling cocktail made from grape juice', serve: '4 to 6 °C', awards: ['Vinitaly Design Award 2024, gold medal', 'The WH Award, NoLow Alcohol'] }
const SCANSANO = { producer: 'scansano', shape: 'broad', region: 'Maremma, Tuscany' }

export const wines = [
  // ---- Red ----
  { slug: 'scanavino-barolo', name: 'Barolo', producer: 'scanavino', group: 'red', page: 5, denomination: 'Barolo DOCG', region: 'Barolo, Piedmont', grapes: 'Nebbiolo',
    colour: 'Garnet red with orange reflections', aroma: 'Ethereal and intense, with spicy notes', taste: 'Well structured and harmonious, with a great aftertaste',
    abv: 14, sugar: 0, keeps: '36 months', sulphites: true, vinification: 'Carefully selected grapes, traditional red vinification with maceration, soft pressing and malolactic fermentation.',
    perCase: 6, casesPerPallet: 100, barcode: '8002083123586', shape: 'borgognotta', bottleGlass: BROWN, liquid: GARNET, capsule: '#1b1a1b', label: { draw: 'scanavino', image: 'scanavino-seal-red' } },
  { slug: 'fina-perricone', name: 'Perricone', producer: 'fina', group: 'red', page: 6, denomination: 'Terre Siciliane IGP', region: 'Western Sicily', grapes: 'Perricone',
    aroma: 'Distinguished and spicy, with juniper, black pepper, marasca cherry and plum', taste: 'Elegant and long lasting, with balanced, soft tannins', serve: '18 to 20 °C',
    food: 'Medium-aged cheese, salami and ham, braised and grilled meats. Also rich fish dishes.', pairs: ['cheese', 'meat', 'fish'],
    story: 'Perricone is a native grape of Western Sicily. It makes elegant wines with a rare character, typical of where it comes from.',
    altitude: '250 m', training: 'Guyot', harvest: 'End of September', vinification: 'Fermented in stainless steel.', ageing: 'Stainless steel, then 6 months in bottle',
    shape: 'conic', bottleGlass: OLIVE, liquid: RUBY, capsule: '#941429', label: { photo: true } },
  { ...MIRAL, slug: 'miral-merlot', name: 'Miral Merlot', group: 'red', page: 18, denomination: 'Terre Siciliane IGP', grapes: 'Merlot',
    colour: 'Deep garnet red', aroma: 'Bold herbal notes with a hint of cherry', taste: 'Fresh yet consistent, with velvety tannins, good structure and a long finish', serve: '18 to 20 °C',
    food: 'Aged cheese, pasta and red meats.', pairs: ['cheese', 'pasta', 'meat'], abv: 14, sugar: 3.2, altitude: '300 m', harvest: 'By hand, mid September', perCase: 6, closure: 'Screw cap', liquid: DEEP, label: { photo: true } },
  { ...MIRAL, slug: 'miral-syrah', name: 'Miral Syrah', group: 'red', page: 19, denomination: 'Terre Siciliane IGP', grapes: 'Syrah',
    colour: 'Intense, lively violet', taste: 'Complex, with spices and herbs, yet fresh. Velvety tannins, good structure and a long finish', serve: '18 to 20 °C',
    food: 'Aged cheese, pasta and red meats.', pairs: ['cheese', 'pasta', 'meat'], abv: 14, sugar: 2.9, altitude: '300 m', harvest: 'By hand, mid September', perCase: 6, closure: 'Screw cap', liquid: VIOLET, label: { photo: true } },
  { ...MIRAL, slug: 'miral-nero-davola', name: 'Miral Nero d’Avola', group: 'red', page: 20, denomination: 'Sicilia DOC', grapes: 'Nero d’Avola',
    colour: 'Intense ruby red with violet hues', taste: 'Dried red fruits and berries. Velvety, nicely structured and long lasting', serve: '18 to 20 °C',
    abv: 13, sugar: 1.9, altitude: '300 m', harvest: 'By hand, mid September', ageing: '6 months in bottle', liquid: RUBY, label: { photo: true } },
  { slug: 'frentana-rubesto', name: 'Rubesto Riserva', producer: 'frentana', line: 'Selections', group: 'red', page: 7, denomination: 'Montepulciano d’Abruzzo DOC Riserva', region: 'Rocca San Giovanni, Abruzzo', grapes: 'Montepulciano',
    colour: 'Very intense red, with garnet reflections as it ages', aroma: 'Remarkably complex, with black cherry, violet, spice and vanilla', taste: 'Intense and persistent, with elegant tannins and a long finish', serve: '16 to 18 °C',
    abv: 13.5, keeps: '5 years or more', sulphites: true, soil: 'Medium calcareous mix', vineyard: 'Hills above the Trabocchi Coast, facing south and south-east', harvest: 'By hand, mid October',
    vinification: 'Softly crushed, then fermented on the skins for 10 to 15 days in steel.', ageing: 'About 14 months in French oak tonneaux, then steel and bottle', closure: 'Cork',
    shape: 'shouldered', bottleGlass: JET, liquid: DEEP, capsule: '#17151a', label: { photo: true } },
  { ...TORRE, slug: 'torre-vinaria-montepulciano', name: 'Montepulciano d’Abruzzo', group: 'red', page: 8, denomination: 'Montepulciano d’Abruzzo DOC', grapes: 'Montepulciano',
    colour: 'Deep red with purple shades', aroma: 'Berries, violets and spice', taste: 'Round and intense, with velvety tannins and good persistence', serve: '16 to 18 °C',
    food: 'Rich red meat and game, lamb and goat, seasoned cheese, pasta with Bolognese sauce, and oily fish such as salmon and swordfish.', pairs: ['meat', 'cheese', 'pasta', 'fish'],
    abv: 13.5, keeps: '6 to 10 years', vineyard: 'Hills above the Trabocchi Coast, facing south and south-east', harvest: 'By hand, mid October',
    vinification: 'On the skins for 6 to 7 days at 26 to 27 °C, with malolactic fermentation after.', ageing: 'A short spell in large 40 hl oak barrels', bottleGlass: BLACK, liquid: VIOLET, capsule: '#2c211e', label: { photo: true } },
  { ...JANARE, slug: 'janare-aglianico', name: 'Aglianico', group: 'red', page: 15, denomination: 'Sannio DOP Aglianico', grapes: 'Aglianico',
    colour: 'Intense, with violet hues', aroma: 'Cherry blended with spice', taste: 'Enveloping and intense, with full but silky tannins', food: 'Pasta with meat sauce, soups, pasta with legumes, roasted or braised red meats, and hard, mature cheeses.', pairs: ['pasta', 'meat', 'cheese'],
    vineAge: '15 years', harvest: 'First ten days of October', vinification: '7 days on the skins, then fermented in steel at 22 to 24 °C.', ageing: 'Mainly stainless steel, with 20% of the blend aged in French wood', bottleGlass: BLACK, liquid: VIOLET, label: { photo: true } },
  { ...JANARE, slug: 'janare-lucchero', name: 'Lucchero', line: 'Cru del Sannio', group: 'red', page: 16, denomination: 'Sannio DOP Aglianico', grapes: 'Aglianico',
    colour: 'Intense, with violet hues', aroma: 'Intense fruit, with cherry, spice and vanilla from the wood', taste: 'Embracing and intense, with full but silky tannins', food: 'Pasta with meat sauce, soups, pasta with legumes, roasted red meats and hard, mature cheeses.', pairs: ['pasta', 'meat', 'cheese'],
    story: 'From the first hillside, where sandy, gravelly river terraces meet the old black soils of the marl hills.', altitude: '120 to 400 m', vineAge: '15 years', harvest: 'By hand, second half of October',
    vinification: 'Sorted by machine and by hand, about 10 days on the skins, fermented in steel at 24 to 26 °C, with malolactic fermentation in barriques.', ageing: '6 to 8 months in barriques, 20% of the blend in new French wood, then cement tanks', bottleGlass: BLACK, liquid: VIOLET, label: { photo: true } },
  { ...JANARE, slug: 'janare-rosso-riserva', name: 'Rosso Riserva', group: 'red', page: 17, denomination: 'Sannio DOP Guardia Sanframondi Rosso Riserva', grapes: 'Sangiovese 80%, Aglianico 20%',
    colour: 'Intense, with violet hues', aroma: 'Cherry blended with spice', taste: 'Embracing and intense, with full but silky tannins', food: 'Pappardelle with ragù, stuffed pasta, steaks and grilled red meats, cured meats and well-aged cheeses.', pairs: ['pasta', 'meat', 'cheese'],
    vineAge: '25 years', harvest: 'Sangiovese in late September, Aglianico in mid October', vinification: '15 days on the skins, fermented in steel at 26 to 28 °C.', ageing: '12 months in small French barrels, then at least 12 more in cement', bottleGlass: BLACK, liquid: VIOLET, label: { photo: true } },
  { slug: 'passo-del-sud-appassimento', name: 'Appassimento', producer: 'passo', group: 'red', page: 31, region: 'Puglia', grapes: 'Primitivo 30%, Negroamaro 30%, Nero di Troia 20%, Merlot 20%',
    colour: 'Limpid, intense red with purple reflections', aroma: 'Blackcurrant, blueberry and blackberry, blended with toasted spices', taste: 'Soft, velvety, intense and persistent, with red fruit jam', serve: '18 to 20 °C', decant: 'Decant before serving',
    food: 'Roasted red meat, baked veal, cured meats and medium-seasoned cheeses.', pairs: ['meat', 'cheese'],
    story: 'Appassimento means drying the grapes. It starts on the vine under the southern sun and ends in boxes, where they rest for 4 to 5 weeks.',
    soil: 'Sandy and calcareous clay', vineAge: '10 to 20 years', training: 'Counter-espalier and awning, Guyot pruning', vinification: '4 days on the skins at 4 to 5 °C, fermentation at up to 30 °C, then malolactic fermentation in steel.',
    shape: 'passo', bottleGlass: BLACK, liquid: [0.36, 2.4, 2], capsule: '#6c121b', label: { photo: true } },
  { ...SCANSANO, slug: 'scansano-capoccia', name: 'Capoccia', group: 'red', page: 33, denomination: 'Maremma Toscana DOC Ciliegiolo', grapes: 'Mostly Ciliegiolo',
    colour: 'Luminous ruby red', aroma: 'Cherries, fruits of the forest and a hint of flowers', taste: 'Dry, fruity and balanced, with elegant tannins and a long, fruity finish', serve: '16 to 18 °C', glass: 'A large Bordeaux-style glass',
    food: 'Rich pasta with meat sauces, and red meat.', pairs: ['pasta', 'meat'], keeps: 'Best within 2 years of the vintage', soil: 'Rich in silt', altitude: '100 to 300 m', vineAge: '10 to 15 years', training: 'Guyot', harvest: 'Mid September',
    vinification: 'Grapes kept cool with carbonic snow, 12 hours of warm maceration, then 4 days on the skins at up to 27 °C.', ageing: '3 months in steel on fine lees, then at least 3 in bottle', shape: 'straight', bottleGlass: BLACK, liquid: RUBY, capsule: '#17171a', label: { photo: true } },
  { ...SCANSANO, slug: 'scansano-vin-del-fattore', name: 'Vin del Fattore', group: 'red', page: 34, denomination: 'Maremma Toscana DOC Sangiovese', grapes: 'Mostly Sangiovese',
    colour: 'Elegant ruby red', aroma: 'Plums, blackberries and cherries, with hints of spice', taste: 'Medium bodied, dry and round, with an elegant, fruity finish', serve: '16 °C', glass: 'A large Bordeaux-style glass',
    food: 'Cured meats, pasta with meat sauce and meat main dishes.', pairs: ['pasta', 'meat'], keeps: 'Best within 2 to 4 years of the vintage',
    story: 'Made the old Tuscan way, “governo all’uso toscano”: some grapes are dried first, then added to the wine to start it fermenting again.',
    soil: 'Sandy and rich in silt', altitude: '60 to 90 m', vineAge: '5 to 10 years', training: 'Spurred cordon', harvest: 'The first grapes picked by hand and dried until they lose 15% of their weight', vinification: '4 to 6 days on the skins at up to 27 °C, then a second fermentation with the dried grapes.', bottleGlass: BLACK, liquid: RUBY, capsule: '#17171a', label: { photo: true } },

  // ---- White ----
  { slug: 'fina-kike', name: 'Kikè', producer: 'fina', group: 'white', page: 11, denomination: 'Terre Siciliane IGP', region: 'Western Sicily', grapes: 'Traminer Aromatico 90%, Sauvignon Blanc 10%',
    colour: 'Straw yellow with golden hues', aroma: 'Spices and candied fruit', taste: 'Dry, intense and round, with fruit, flowers and delicate spice', serve: '12 to 15 °C',
    food: 'As an aperitif, or with vegetable and cheese starters, risotto, pasta, and grilled or fried fish and vegetables.', pairs: ['aperitif', 'fish', 'pasta', 'cheese'],
    story: 'Made mostly from Traminer Aromatico, an aromatic grape only recently brought to Sicily. It gives the wine its unusual character.',
    abv: 13.5, altitude: '500 m', training: 'Guyot', harvest: 'August', vinification: 'Fermented in stainless steel.', ageing: 'Stainless steel, then 6 months in bottle', shape: 'conic', bottleGlass: OLIVE, liquid: GOLD, capsule: '#dc5f1c', label: { photo: true } },
  { ...MIRAL, slug: 'miral-grillo', name: 'Miral Grillo', group: 'white', page: 21, denomination: 'Sicilia DOC', grapes: 'Grillo',
    colour: 'Light straw yellow with green transparencies', aroma: 'Fresh and fruity, elegant and tropical', taste: 'Long and fruity, with clear freshness and a savoury edge', serve: '10 to 12 °C',
    food: 'Fish, or as an aperitif.', pairs: ['fish', 'aperitif'], abv: 13, sugar: 2.1, altitude: '0 to 300 m', harvest: 'By hand, mid August', liquid: GREENISH, label: { photo: true } },
  { ...MIRAL, slug: 'miral-chardonnay', name: 'Miral Chardonnay', group: 'white', page: 22, denomination: 'Terre Siciliane IGP', grapes: 'Chardonnay',
    colour: 'Light straw yellow with green transparencies', aroma: 'Fresh and fruity, elegant and tropical', taste: 'Long and fruity, with clear freshness and a savoury edge', serve: '14 to 16 °C',
    food: 'Fish, or as an aperitif.', pairs: ['fish', 'aperitif'], abv: 13, sugar: 2.1, altitude: '300 m', harvest: 'By hand, mid September', perCase: 6, closure: 'Screw cap', liquid: GREENISH, label: { photo: true } },
  { ...TORRE, slug: 'torre-vinaria-pecorino', name: 'Pecorino d’Abruzzo', group: 'white', page: 9, denomination: 'Abruzzo Pecorino DOC', grapes: 'Pecorino',
    colour: 'Straw yellow', aroma: 'White flowers and citrus', taste: 'Round, with good minerality and a pleasant, lasting acidity', serve: '9 to 10 °C',
    food: 'Starters, soups, first courses, fish, white meats and medium-seasoned cheese.', pairs: ['fish', 'poultry', 'cheese'],
    abv: 13, keeps: '2 to 3 years', altitude: '200 m', vineyard: 'Hills above the Trabocchi Coast, facing north and north-east', harvest: 'By hand, early September', vinification: 'Softly pressed away from oxygen, fermented in steel at 15 to 16 °C.', ageing: '6 months of lees stirring, then a few months in bottle',
    bottleGlass: [4.3, 4.05, 5.6], liquid: PALE, capsule: '#ded3cf', label: { photo: true } },
  { slug: 'donna-greta', name: 'Donna Greta', producer: 'frentana', line: 'Premium', group: 'white', page: 10, denomination: 'Abruzzo Pecorino Superiore DOC', region: 'Rocca San Giovanni, Abruzzo', grapes: 'Pecorino',
    colour: 'Intense yellow with golden reflections', aroma: 'Mineral hints and ripe yellow fruit', taste: 'Soft and well structured, with refreshing acidity and a long, persistent finish', serve: '12 to 14 °C',
    awards: ['Decanter World Wine Awards 2020, bronze'], abv: 14, keeps: '3 years or more', soil: 'Medium textured', vineyard: 'The Piani della Rocca plateau, part of the winery’s “Quality Vineyard” project since 1999', harvest: 'By hand, first ten days of September',
    vinification: 'Softly pressed, 5 days of maceration, fermented at a controlled temperature.', ageing: 'About 12 months in steel with lees stirring, then in bottle', closure: 'Cork', shape: 'greta', bottleGlass: [4.1, 4.25, 4.7], liquid: GOLD, capsule: '#1b1b1c', label: { photo: true } },
  { ...JANARE, slug: 'janare-falanghina', name: 'Falanghina', group: 'white', page: 12, denomination: 'Falanghina del Sannio DOP', grapes: 'Falanghina',
    colour: 'Straw yellow with green reflections', aroma: 'Intense flowers and fruit', taste: 'Remarkably complex, with a pleasant freshness', food: 'Starters, seafood and vegetable dishes, white meats and soft cheeses. Intriguing with Neapolitan pizza.', pairs: ['fish', 'poultry', 'cheese'],
    vineAge: '10 years', harvest: 'Second half of September to early October', vinification: 'Made without oxygen, with a brief cold maceration at 10 °C, then about 20 days in steel at 13 to 15 °C.', ageing: 'In bottle', bottleGlass: OCHRE, liquid: GREENISH, label: { photo: true } },
  { ...JANARE, slug: 'janare-greco', name: 'Greco', group: 'white', page: 13, denomination: 'Sannio DOP Greco', grapes: 'Greco',
    colour: 'Straw yellow with golden hues', aroma: 'Intense fruit and mineral hints', taste: 'Great structure, typical of the grape, and vibrant acidity', food: 'Seafood, shellfish and flavourful fish. Especially good with buffalo mozzarella.', pairs: ['fish', 'cheese'],
    vineAge: '10 years', harvest: 'Second half of September to early October', vinification: 'Made without oxygen, with up to 1 hour of cold maceration at 8 to 10 °C, then about 20 days in steel at 13 to 15 °C.', ageing: 'In bottle', bottleGlass: OCHRE, liquid: PALE, label: { photo: true } },
  { ...JANARE, slug: 'janare-fiano', name: 'Fiano', group: 'white', page: 14, denomination: 'Sannio DOP Fiano', grapes: 'Fiano',
    colour: 'Straw yellow with green reflections', aroma: 'White flowers and a hint of aromatic herbs', taste: 'Elegant, with great balance', food: 'Mild dishes such as spaghetti with anchovies, baked fish on potatoes and rich fish soups.', pairs: ['fish', 'pasta'],
    vineAge: '15 years', harvest: 'Late August to mid September', vinification: 'Made without oxygen, with a brief cold maceration at 10 °C, then about 20 days in steel at 13 to 15 °C.', ageing: 'In bottle', bottleGlass: OCHRE, liquid: GREENISH, label: { photo: true } },
  { ...SCANSANO, slug: 'scansano-ansonica', name: 'Ansonica', group: 'white', page: 32, denomination: 'Maremma Toscana DOC', grapes: 'Ansonica',
    colour: 'Intense hay colour with warm golden nuances', aroma: 'Broom, citrus and Mediterranean herbs', taste: 'Dry and round, with a pleasant freshness, a savoury edge and a long, fruity finish', serve: '8 to 10 °C', glass: 'A medium tulip-shaped glass',
    food: 'Seafood, white meat, and fresh or semi-mature cheese.', pairs: ['fish', 'poultry', 'cheese'], keeps: 'Best within 3 years of the harvest', soil: 'Sandy, rich in silt', altitude: '90 m', vineAge: '15 years', training: 'Spurred cordon', harvest: 'End of September',
    vinification: 'From a single vineyard. Half ferments with its skins and half is pressed after 12 hours, then the two finish together at about 15 °C.', ageing: '3 months in steel on fine lees', bottleGlass: WHITE, liquid: [0.018, 0.062, 0.27], capsule: '#a98a42', label: { photo: true } },
  { ...SCANSANO, slug: 'scansano-vigna-fiorini', name: 'Vigna Fiorini Vermentino', group: 'white', page: 35, denomination: 'Maremma Toscana DOC', grapes: 'Vermentino 85%, Viognier 15%',
    colour: 'Deep gold', aroma: 'Broom, golden apple, plum and acacia honey', taste: 'Dry and pleasantly fresh, with the savoury edge typical of Vermentino and a long, fruity finish', serve: '12 °C', glass: 'A medium tulip glass',
    food: 'Fish, white meat or fresh cheese.', pairs: ['fish', 'poultry', 'cheese'], keeps: 'Best within 3 years of the vintage', story: 'A late harvest. The grapes stay on the vine for about 3 weeks after they ripen, which concentrates their sugar and fruit.',
    soil: 'Sandy and rich in silt', altitude: '120 m', vineAge: '7 to 10 years', training: 'Spurred cordon', harvest: 'End of September', vinification: 'The two grapes are made separately: about 12 hours of cold maceration, only the free-run juice, then 3 weeks at about 15 °C.', ageing: '3 months in steel on fine lees, then in bottle', bottleGlass: WHITE, liquid: [0.018, 0.056, 0.21], capsule: '#a98a42', label: { photo: true } },

  // ---- Sparkling ----
  { slug: 'scanavino-prosecco', name: 'Prosecco Extra Dry', producer: 'scanavino', group: 'sparkling', page: 1, denomination: 'Prosecco DOC', region: 'Italy', grapes: 'Glera', fizz: true,
    colour: 'Straw yellow with greenish nuances', aroma: 'Fruity, slightly aromatic and persistent', taste: 'Fresh, fruity, slightly sweet and well balanced, delicate, with a pleasant finish', vinification: 'Second fermentation in a sealed tank at 18 to 20 °C.',
    shape: 'prosecco', bottleGlass: [2.3, 2.6, 5.1], wired: true, liquid: GREENISH, capsule: '#c39a3f', label: { photo: true } },
  { slug: 'scanavino-moscato-dasti', name: 'Moscato d’Asti', producer: 'scanavino', group: 'sparkling', page: 2, denomination: 'Moscato d’Asti DOCG', region: 'Asti, Piedmont', fizz: true,
    colour: 'Pale yellow with gold reflections that deepen with age', aroma: 'Intense and fruity, with apricot', taste: 'Sweet and aromatic, with good density and persistence', abv: 5.5, sugar: 120, acidity: 5.5, keeps: '12 months', sulphites: true, ml: 750,
    perCase: 6, casesPerPallet: 95, barcode: '8002083190007', shape: 'belbo', bottleGlass: [2.25, 2.4, 4], liquid: PALE, capsule: '#1f1e1e', label: { draw: 'scanavino', image: 'scanavino-seal-green', wide: 1.13 } },
  { slug: 'settecani-lambrusco', name: 'Lambrusco Grasparossa Amabile', producer: 'settecani', line: 'Tradizione', group: 'sparkling', page: 3, denomination: 'Lambrusco Grasparossa di Castelvetro DOP', region: 'Castelvetro, Modena', grapes: 'Lambrusco Grasparossa', fizz: true,
    kind: 'Sweet red sparkling wine', colour: 'Garnet red', aroma: 'Lively, with violets and raspberries', serve: '10 to 12 °C', food: 'Savoury dishes and desserts.', pairs: ['dessert'],
    awards: ['Gilbert & Gaillard 2024, 90 points and double gold', 'Sakura 2024, gold medal', 'Wine Enthusiast, 91 points'],
    story: 'Settecani means “seven dogs”. Legend says a priest turned seven men into dogs because they were swearing. They’re the seven on the label.',
    abv: 8, sugar: 45, acidity: 7.5, altitude: '50 to 250 m', training: 'Spurred cordon and Guyot', harvest: 'By hand', vinification: 'Second fermentation in tank, the Charmat-Martinotti method.', perCase: 6, casesPerPallet: 105, shape: 'lambrusco', bottleGlass: [2.7, 2.7, 4.6], wired: true, liquid: VIOLET, capsule: '#1d1c1d', label: { photo: true } },

  // ---- Rosé ----
  { slug: 'settecani-loviu', name: 'Loviù', producer: 'settecani', group: 'rose', page: 4, denomination: 'Lambrusco di Modena DOP Rosato Amabile', region: 'Castelvetro, Modena', grapes: 'Lambrusco Grasparossa', fizz: true,
    kind: 'Sweet, semi-sparkling rosé', colour: 'Deep rosé, lively and transparent', aroma: 'Smooth, round scent of rose', taste: 'Fresh, with a touch of raspberry', serve: '10 to 12 °C', food: 'Savoury dishes and desserts.', pairs: ['dessert'],
    abv: 8, acidity: 7.5, altitude: '50 to 250 m', training: 'Spurred cordon and Guyot', harvest: 'By hand', vinification: 'Second fermentation in tank, the Charmat-Martinotti method.', perCase: 6, casesPerPallet: 95, shape: 'lambrusco', bottleGlass: CLEAR, wired: true, liquid: [0.02, 0.52, 0.42], capsule: '#dda199', label: { photo: true } },

  // ---- Fruit Moscato ----
  { ...DIVA, slug: 'diva-mango', name: 'Moscato & Mango', colour: 'Intense straw yellow with golden reflections', aroma: 'Aromatic Moscato with fruity mango', taste: 'Sweet, sour and fresh, with a generous mango aftertaste', keeps: '24 months', sulphites: true,
    story: 'Made with real mango, left to steep in Moscato.', ingredients: 'Sparkling Moscato wine, mango purée, water, sugar, natural flavouring, sulphur dioxide', paint: '#f18807', liquid: [0.01, 0.09, 0.45], label: { photo: true, cut: true, arc: 118.5 } },
  { ...DIVA, slug: 'diva-peach', name: 'Moscato & Peach', colour: 'Light yellow with greenish reflections', aroma: 'Aromatic Moscato with peach', taste: 'Sweet, soft and very fresh', ml: 750, story: 'Made with real peach juice, to enjoy as a delicate cocktail.', paint: '#b35026', liquid: GREENISH, label: { photo: true, cut: true, arc: 118.5 } },
  { ...DIVA, slug: 'diva-cherry', name: 'Moscato & Cherry', colour: 'Light rosé', aroma: 'Aromatic Moscato with cassis, cherry and pink grapefruit', taste: 'Sweet, sour and fresh', keeps: '24 months', sulphites: true, story: 'Made with natural cherry juice.',
    ingredients: 'Sparkling Moscato wine, water, sugar, red wine, natural flavouring, sulphur dioxide', paint: '#db629a', liquid: [0.008, 0.13, 0.08], label: { photo: true, cut: true, arc: 118.5 } },
  { ...DIVA, slug: 'diva-pineapple', name: 'Moscato & Pineapple', colour: 'Light, pale yellow with pink reflections', aroma: 'Aromatic Moscato with pineapple', taste: 'Sweet, delicate and very fresh', ml: 750, story: 'Made with real pineapple juice.', paint: '#cbbb10', liquid: [0.006, 0.035, 0.11], label: { photo: true, cut: true, arc: 118.5 } },

  // ---- Alcohol-free ----
  { ...DOLCE, slug: 'dolce-vita-strawberry-margarita', name: 'Strawberry Margarita', page: 23, colour: 'Light pink', aroma: 'Intense strawberry, fresh lemon and notes of tequila', taste: 'Fresh and intense', food: 'Well chilled, on the rocks or with crushed ice. Add sliced strawberries. For a version with alcohol, add tequila.', pairs: ['aperitif'], liquid: [0.008, 0.15, 0.1], label: { photo: true, wrap: true } },
  { ...DOLCE, slug: 'dolce-vita-blackberry-daiquiri', name: 'Blackberry Daiquiri', page: 24, colour: 'Intense red with violet claret', aroma: 'Blackberry with hints of rum', taste: 'Fresh and intense', food: 'Well chilled, on the rocks or with crushed ice. For a version with alcohol, add rum.', pairs: ['aperitif'], liquid: [0.2, 1.3, 0.85], label: { photo: true, wrap: true } },

  // ---- Brandy ----
  { slug: 'moriez-brandy', name: 'J.L. Moriez Brandy', producer: 'moriez', group: 'brandy', page: 25, colour: 'Bright amber', aroma: 'Ripe fruit, vanilla, cinnamon and clove', taste: 'Smooth and velvety, balanced between sweetness and slight astringency, with a long, warm finish',
    serve: 'Room temperature, or slightly warmed', food: 'On its own, or with dark chocolate or aged cheeses.', pairs: ['chocolate', 'cheese'], vinification: 'Classical distillation.', ageing: 'In wooden barrels', shape: 'spirit', bottleGlass: CLEAR, liquid: [0.075, 0.52, 1.3], capsule: '#1f3a63', label: { photo: true } },
]

export const bySlug = (s) => wines.find((w) => w.slug === s)
export const byGroup = (g) => wines.filter((w) => w.group === g)
export const signature = { red: 'scanavino-barolo', white: 'fina-kike', rose: 'settecani-loviu', sparkling: 'scanavino-prosecco', fruit: 'diva-mango' } // the bottle that stands for its group in the hero
export const byStyle = (g) => bySlug(signature[g])
export const favourites = ['frentana-rubesto', 'donna-greta', 'passo-del-sud-appassimento', 'janare-greco'].map(bySlug) // at the entrance to The Cellar
export const cellarLink = (w) => `/cellar/?wine=${w.slug}`

// Pairings as the producers suggest them: the words under each dish are the wine's own `food`.
export const dishes = {
  meat: { label: 'Red meat', wine: 'fina-perricone' }, pasta: { label: 'Pasta', wine: 'scansano-capoccia' }, fish: { label: 'Fish', wine: 'janare-fiano' },
  poultry: { label: 'White meat', wine: 'torre-vinaria-pecorino' }, cheese: { label: 'Cheese', wine: 'janare-greco' }, aperitif: { label: 'Before dinner', wine: 'dolce-vita-strawberry-margarita' },
  dessert: { label: 'Dessert', wine: 'settecani-lambrusco' }, chocolate: { label: 'Dark chocolate', wine: 'moriez-brandy' },
}
