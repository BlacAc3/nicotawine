# Nicotawines

React, Vite, Tailwind CSS and three.js. Every bottle, glass and object is built in code, so there are no 3D model files to download.

    npm install
    npm run dev
    npm run build

## Changing things

| What | Where |
| --- | --- |
| Company text on the page | `src/data/story.js` (words between `*asterisks*` get the brush underline) |
| The 34 drinks: specs, colours, bottle, and the page of the portfolio each came from | `src/data/wines.js` |
| The ten producers | `src/data/producers.js` |
| Which bottles stand in the hero, at The Cellar's entrance and under each dish | end of `src/data/wines.js` |
| Glass, pour, chilling advice and paper tint per group | `src/data/styles.js` |
| Email, phone, address, hours, minimum age, contact form, prices on or off | `src/config.js` |
| The Cellar | `src/Cellar.jsx`, `src/components/WineDetails.jsx`, words under `cellar` in `src/data/story.js` |
| Contact page | `src/Contact.jsx`, words under `contact` in `src/data/story.js` |
| Common questions | `src/App.jsx` |

A fact the portfolio doesn't give is left out of `wines.js`, and the site hides it. Run `node scripts/check-wines.mjs` after editing.

After changing a wine or its label, run `npm run bottles` to redraw the small bottle pictures and sketches from the 3D models. It needs Chrome or Chromium; set `CHROME=/path/to/browser` if it isn't found.

## The Cellar

`/cellar/` shows one bottle at a time: the 3D model on the left, the producer's photo with the specs on the right, and all 34 on a shelf below. `/cellar/?wine=scanavino-barolo` opens on that wine. `src/three/cellar-scene.js` is the hero's scene driven by buttons, so the pouring and spilling are the same code. It keeps only the bottle on show and its two neighbours in memory.

The search beside the title (`src/components/FindBottle.jsx`, matching in `src/data/search.js`) finds bottles by wine, producer, line, grape, place, kind or food, and forgives accents and small spelling mistakes. Choosing a wine brings its bottle out; choosing a producer puts its bottles on the shelf. Pressing `/` jumps to it. Other words for the same thing ("pink", "shiraz", "steak") are listed at the top of `search.js`.

### Where the colours come from

Checked in December 2026 against the producers' own photos, wine sheets and videos, then measured beside the 3D bottles.

- Seen in the glass: Vigna Fiorini, Lambrusco Amabile, Passo del Sud, Blackberry Daiquiri. The other drinks follow the producer's written colour.
- Seen as real glass, not a studio picture: Kikè and Donna Greta are very dark olive, and both Scansano whites are clear.
- Unsettled: the Strawberry Margarita is "light pink" in its producer's text, but their photos show a red drink beside it. The site follows the text.

Bottle outlines (`src/three/outlines.js`), label positions (`dress.js`), label art (`public/labels`) and cut-out photos (`public/photos`) come from the portfolio PDF through `scripts/trace-bottles.py`. To swap in a better label, replace its file in `public/labels`.

## The hero toy

Drag the bottle to pour, drag the glass to shake it. Loose wine (splashes and drops) is a small particle fluid drawn as one surface, in `src/three/fluid.js`. A shaken wave climbs the wall as a tongue; only what reaches the rim leaves it (`play.js`, `climb` and `lanes`). It uses fewer particles on slow devices. Wine that runs down the outside of the glass is one sheet, in `src/three/runs.js`. The falling stream and the froth where it lands are in `src/three/jet.js`. The film and legs left inside the glass after a shake or swirl are simulated in `src/three/film.js`. The bottle, glass and spill rules are in `src/three/play.js`, the handles and hints in `src/components/HeroPlay.jsx`, and the words under `hero.play` in `src/data/story.js`.

To shake a real phone, run `npm run phone` (it builds the finished site, which opens far faster than `npm run dev`) and open the https address it prints (accept the certificate warning). Browsers only share motion with https pages; a live https site needs nothing extra. iPhones ask for permission first, so on them the hero says "Tap, then shake".

## Movement while scrolling
Below the 3D story, bottles are set down on their shelf, lines draw themselves and the footer name rises, once each. To give something the same arrival, add `data-arrive` to it and use `.ledge`, `.rule` or `.rise` (`src/index.css`). `src/arrive.js` does the watching. With reduced motion switched on, nothing waits or moves.

The bar at the top turns solid while words slide under it: mark such words `data-under`. `src/three/ripples.js` keeps the ripples on the wine slow and equally high on 60, 120 and 144 Hz screens, and makes the glass's own hint a gentle sway.

## Loading and size

The loading screen is a small bunch of grapes inside `index.html`, so it shows before any script or page style. It follows how a real bunch develops: fruit set, pea size, bunch closure, then each berry colouring and swelling at its own time (veraison), then the pale bloom of ripe fruit. It moves only with transforms and opacity, which keeps it smooth while the page is busy. `vine.to(0.4)` moves it on and `vine.lift()` opens the page. Behind it `prepare()` in `src/three/scene.js` builds, compiles and draws the opening scene once, then rehearses a pour and a spill. Only the first bottle is waited for, and `index.html` preloads its label: if another wine opens the page, change those three lines. The other bottles follow in `stock()` once the page is open. The loading screen opens after 9 seconds whatever happens, with a picture of the bottle until the 3D is ready.

`npm run build` also trims unused parts out of three.js (`tools/slim-three.js`) and writes the finished text into the page (`tools/prerender.js`). If you use a new three.js feature and it only fails in the built site, look in `slim-three.js` first. The fonts in `src/fonts` hold Western European letters only; other alphabets need new font files.

## Before launch

The company text and policies are samples; the drinks and producers are real. Vintages and prices are not in the portfolio. Set your real `email` in `src/config.js`. Until you also set `formUrl` (any form service that accepts JSON), the contact form writes an email in the visitor's own email app. Nothing is sold on the site itself. The age check only asks; it does not verify.
