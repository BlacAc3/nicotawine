# Nicotine Wines

React, Vite, Tailwind CSS and three.js. Every bottle, glass and object is built in code, so there are no 3D model files to download.

    npm install
    npm run dev
    npm run build

## Changing things

| What | Where |
| --- | --- |
| Company text on the page | `src/data/story.js` (words between `*asterisks*` get the brush underline) |
| Wines, labels, food pairings (and prices, shown only if you turn them on) | `src/data/wines.js` |
| Serving advice, glass, wine colour and paper tint per style | `src/data/styles.js` |
| Email, phone, address, hours, minimum age, contact form, prices on or off | `src/config.js` |
| Contact page | `src/Contact.jsx`, words under `contact` in `src/data/story.js` |
| Common questions | `src/App.jsx` |

After changing a wine or its label, run `npm run bottles` to redraw the wine pictures and sketches from the 3D models. It needs Chrome or Chromium; set `CHROME=/path/to/browser` if it isn't found.

## The hero toy

Drag the bottle to pour, drag the glass to shake it. Loose wine (splashes and drops) is a small particle fluid drawn as one surface, in `src/three/fluid.js`. A shaken wave climbs the wall as a tongue; only what reaches the rim leaves it (`play.js`, `climb` and `lanes`). It uses fewer particles on slow devices. Wine that runs down the outside of the glass is one sheet, in `src/three/runs.js`. The falling stream and the froth where it lands are in `src/three/jet.js`. The film and legs left inside the glass after a shake or swirl are simulated in `src/three/film.js`. The bottle, glass and spill rules are in `src/three/play.js`, the handles and hints in `src/components/HeroPlay.jsx`, and the words under `hero.play` in `src/data/story.js`.

To shake a real phone, run `npm run phone` (it builds the finished site, which opens far faster than `npm run dev`) and open the https address it prints (accept the certificate warning). Browsers only share motion with https pages; a live https site needs nothing extra. iPhones ask for permission first, so on them the hero says "Tap, then shake your phone".

## Loading and size

The loading screen is a small bunch of grapes inside `index.html`, so it shows before any script or page style. It follows how a real bunch develops: fruit set, pea size, bunch closure, then each berry colouring and swelling at its own time (veraison), then the pale bloom of ripe fruit. It moves only with transforms and opacity, which keeps it smooth while the page is busy. `vine.to(0.4)` moves it on and `vine.lift()` opens the page. Behind it `prepare()` in `src/three/scene.js` builds, compiles and draws every model once, then rehearses a pour and a spill. It opens after 25 seconds whatever happens, and is skipped for links to a single wine.

`npm run build` also trims unused parts out of three.js (`tools/slim-three.js`) and writes the finished text into the page (`tools/prerender.js`). If you use a new three.js feature and it only fails in the built site, look in `slim-three.js` first. The fonts in `src/fonts` hold Western European letters only; other alphabets need new font files.

## Before launch

All company text, producers, wines, prices and policies are samples. Set your real `email` in `src/config.js`. Until you also set `formUrl` (any form service that accepts JSON), the contact form writes an email in the visitor's own email app. Nothing is sold on the site itself. The age check only asks; it does not verify.
