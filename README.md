<img src="public/og.png" alt="KRNELL" width="720">

# krnell

The website of **KRNELL**: free, open-source apps for Windows, made by Taqi.
It presents the tools, links every download straight to its GitHub release, and explains
the licence and credit terms.

## What is in it

* **Particle hero.** The KRNELL mark and each tool's mark, built from thousands of
  particles simulated on the GPU in WebGL2 (`src/components/visuals/particles`). Each
  particle carries a position, a velocity and a heat: the pointer heats and drags them,
  hot particles drift on a curl-noise flow, and cooled ones spring home. Changing shape
  cuts the logo along a 45 degree line and rebuilds it. Every setting lives in `tuning.ts`.
* **Day and night.** Follows the system setting until you choose. Switching cuts the new
  mode in at 45 degrees (View Transitions API) and rebuilds the logo in the new light.
* **Releases from GitHub, no hosting.** `src/lib/releases.ts` reads each repository's
  releases in the browser, caches them for ten minutes, and falls back to a snapshot taken
  at build time when GitHub is rate limiting. Download buttons are plain links to GitHub's
  `browser_download_url`.
* **Sound.** A small Web Audio synthesiser (`src/lib/sound.ts`): ticks, clicks, a whoosh and
  a chime, silent until the first click or key press, with a switch in the header.
* **Pages.** Home, Tools, Downloads, About, a page for each tool, and Licence, terms and
  privacy.

Adding a tool means adding its entry to `src/data/products.ts`, its repository to
`src/config/site.ts` and its logo path to `src/components/brand/paths.ts`. The hero, rail,
catalogue, downloads, navigation and footer pick it up from there.

## Stack

React 19, TypeScript, Vite, Tailwind CSS 4, shadcn/ui on Radix, React Bits components,
Anime.js 4, Motion, Lenis, and ogl for WebGL.

## Run it

```powershell
npm install
npm run dev
```

| Command | Does |
|---|---|
| `npm run build` | Type-checks and builds to `dist/` |
| `npm run lint` | Lints `src` with oxlint |
| `npm run releases` | Refreshes the release snapshot used when GitHub cannot be reached |
| `npm run art` | Regenerates the favicon, touch icon and share image from the logo geometry |

GitHub Actions type-checks, lints and builds every push and pull request. Vercel deploys
`main` as a static site. `vercel.json` sends every path to the app so links to
inner pages work.

## Licence and credit

The website's code is free to read and learn from. The KRNELL, RELAY, ATLAS and INLET names
and logos are not licensed for reuse; see the tools' `NOTICE.md` files. Interface sounds are
synthesised in the browser; no audio files are included.

Built with React Bits (MIT), shadcn/ui (MIT), Anime.js (MIT), Lenis (MIT), ogl (Unlicense),
the simplex noise by Ashima Arts (MIT), and Clash Display (Fontshare, free licence).
