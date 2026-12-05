# Abdullah Al Abbas

The source of my portfolio: **[abdullahalabbas.vercel.app](https://abdullahalabbas.vercel.app)**

![A badge on a lanyard over my job title, then the apps I've shipped hanging as fabric posters](public/og.png)

I'm a software engineer in Saudi Arabia. The site is a few one-screen chapters and a case study for each app I've shipped.

- **The badge.** A card in a clear vinyl sleeve on a strap, simulated with Rapier and drawn with three.js. Grab it, throw it, knock the letters of the title behind it about.
- **The work shelf.** Every app is a cloth poster on a diagonal strip. Scroll and the strip slides; the faster it goes, the more the posters crumple, and they pull themselves flat when it stops.
- **The case studies.** One page per app, each printed in the app's own colours, with before/after wipes, web tours, release pipelines and, for the Saudi Volleyball Federation, the whole database schema as a canvas you can pan around.

## Running it

```sh
npm install
npm run dev
```

`npm run build` writes the static site to `dist/`. It's deployed on Vercel.

## Where things are

| Path | What |
|---|---|
| `src/pages/index.astro` | The home page |
| `src/pages/work/*.astro` | One case study per app |
| `src/components/case/` | The pieces case studies are made of (tabs, compare, browser, tour, pipeline…) |
| `src/data/work.ts` | The apps, the places I've worked, and their colours |
| `src/scripts/badge.ts` | The badge, its strap and clip: Rapier physics, three.js scene |
| `src/scripts/card-art.ts` | What's printed on the card, including a real Code 128 barcode |
| `src/scripts/letters.ts` | The title's letters as physics blocks the badge can hit |
| `src/scripts/cloth.ts` | The cloth posters and the strip they hang on |
| `src/scripts/chapters.ts` | Turning chapters with the wheel, one swipe at a time |
| `src/scripts/schema-map.ts` | The SVF database schema as a zoomable canvas |

## Credits

- The badge follows [Sam Cheng](https://samfcheng.com)'s lanyard: the V strap, swivel clip, vinyl sleeve and the way a grabbed card is pulled on a spring.
- The cloth posters follow the force model of Jesper Landberg's cloth carousel [on Codrops](https://tympanus.net/codrops/), written from scratch.
- Type is [Readex Pro](https://fonts.google.com/specimen/Readex+Pro).

## License

The code is MIT: take whatever's useful.

The content isn't. Screenshots, app icons, company logos, my photo and the case-study writing belong to me or to the companies I built them for, so please don't reuse them.
