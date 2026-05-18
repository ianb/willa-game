# willa-game

A cozy plant-tending game by Willa and Ian. The tiniest version of The Sims,
in a windowsill: water seeds, watch plants grow, sell what they make, buy
more seeds, slowly build up a little garden in one warm window.

Built with [Phaser 3](https://phaser.io/) and TypeScript, bundled with Vite,
with assets processed by [AssetPack](https://pixijs.io/assetpack/).

See [`docs/design.md`](docs/design.md) for the design document.

**Current slice:** one pot, one seed, a watering can. Drag the can over the
pot to water; the plant grows through five visual stages and blooms a
flower when it's full. No assets yet — everything is drawn procedurally.

## Requirements

- Node.js 20+
- npm 10+

## Getting started

```bash
npm install
npm run dev
```

Vite serves the game on http://localhost:5173 and reloads on file changes.

## Project layout

```
willa-game/
├── index.html              Entry HTML, mounts the game canvas into #game
├── src/
│   ├── main.ts                 Phaser.Game bootstrap
│   ├── config.ts               Shared game constants (size, colors)
│   ├── scenes/
│   │   ├── BootScene.ts        Loads global assets, then starts the game
│   │   ├── WindowsillScene.ts  The (current) main gameplay scene
│   │   └── draw.ts             Procedural drawing helpers (no assets needed)
│   └── plant/
│       ├── plant.ts            Pure plant-state logic (testable without canvas)
│       └── plant.test.ts       Vitest unit tests for the above
├── docs/
│   └── design.md           Game design document
├── incoming-assets/             Original photos of paper drawings (input to npm run art)
├── raw-assets/             Cleaned PNG sprites (input to AssetPack)
├── public/assets/          AssetPack output (gitignored, served at /assets/)
├── tools/
│   ├── process-drawing.ts      Paper-photo → clean-PNG pipeline
│   └── process-drawing.test.ts Vitest tests for the pure logic
├── .assetpack.js           AssetPack pipeline config
├── eslint.config.mjs       Flat-config ESLint rules
├── vite.config.ts          Vite/build config
└── vitest.config.ts        Test runner config
```

### Why split `plant/` out of `scenes/`?

Phaser scenes need a browser canvas, which makes them awkward to unit-test.
Pure functions like `tickPlant` can be tested in plain Node without any
DOM/canvas mocking. Push gameplay logic into pure helpers when you can —
that's where the actual rules of the game live.

## Scripts

| Script | What it does |
| --- | --- |
| `npm run dev` | Process assets once, then start the Vite dev server |
| `npm run build` | Process assets, typecheck, then produce a `dist/` build |
| `npm run preview` | Serve the production build locally |
| `npm run art` | Turn photos in `incoming-assets/` into clean PNGs in `raw-assets/sprites/` |
| `npm run assets` | Run AssetPack one-shot |
| `npm run assets:watch` | Watch `raw-assets/` and re-process on change |
| `npm run typecheck` | `tsc --noEmit` |
| `npm run lint` | Run ESLint |
| `npm run lint:fix` | Run ESLint with autofix |
| `npm test` | Run Vitest once |
| `npm run test:watch` | Run Vitest in watch mode |

## Assets

There are two stages between "I drew a thing on paper" and "Phaser is
rendering it." A bespoke pipeline (`npm run art`) turns photos of paper
drawings into clean PNGs. AssetPack then bundles those PNGs into
`public/assets/` for the dev server.

### Art pipeline — paper to sprite (`npm run art`)

The workflow:

1. Draw a sprite on blank white paper, one drawing per page. Pen or
   sharpie works best (high contrast). Pencil is OK but thin lines may
   come out faint.
2. Photograph it from roughly directly above, in even light, with the
   paper filling the frame. iPhone defaults (HEIC) work fine on macOS —
   the pipeline shells out to the system `sips` to decode HEVC-encoded
   HEIC, since the bundled libheif build doesn't include the decoder.
3. Drop the photo into `incoming-assets/`.
4. Run `npm run art`.

The script writes a transparent-background PNG to `raw-assets/sprites/`,
named after the input (`incoming-assets/cat.heic` → `raw-assets/sprites/cat.png`).
AssetPack then picks it up on the next `npm run dev` or `npm run build`.

```bash
npm run art                        # process everything in incoming-assets/
npm run art -- path/to/photo.jpg   # process a single file
npm run art -- --force             # reprocess even if the output is fresh
npm run art -- --low 0.06 --high 0.35  # tune the keying thresholds
```

Up-to-date outputs are skipped; pass `--force` to re-run.

**Knobs:**

| Flag | Default | What it does |
| --- | --- | --- |
| `--low <0..1>` | `0.08` | Below this much "darker than white" → fully transparent. Raise to ignore more paper noise; lower to keep faint pencil strokes. |
| `--high <0..1>` | `0.3` | Above this much darker → fully opaque. Lower to make lighter strokes solid. |
| `--padding <px>` | `8` | Transparent margin around the cropped sprite. |
| `--out <dir>` | `raw-assets/sprites` | Output directory. |

The pure logic (alpha keying, despeckle, bounds finding) lives in
`tools/process-drawing.ts` and is unit-tested separately from sharp I/O.

### AssetPack (`npm run assets`)

AssetPack reads source assets from `raw-assets/` and writes processed
output to `public/assets/`, which Vite serves at `/assets/`. The output
folder is gitignored — it is regenerated on every dev/build run.

Load a sprite in a scene by its path under `raw-assets/`:

```ts
this.load.image("cat", "assets/sprites/cat.png");
```

Add pipes to `.assetpack.js` (compression, mipmaps, spritesheets, audio
re-encoding) as the project grows. See the
[AssetPack docs](https://pixijs.io/assetpack/) for the available pipes.

## Linting

ESLint uses the flat-config format (`eslint.config.mjs`) with
`@eslint/js` recommended rules and `typescript-eslint` recommended rules.

Project-specific rules of note:

- `max-lines`: 500 lines per module
- `max-lines-per-function`: 250 lines per function
- `max-params`: 4
- `no-console`: warn (allows `console.warn`/`error`/`info`)
- `eqeqeq`: error

The size limits are deliberately generous (game code tends to have larger
update loops than backend code). Tighten them if you want.

Run `npm run lint` to check; `npm run lint:fix` to autofix.

## Tests

[Vitest](https://vitest.dev/) runs in a Node environment by default. Tests
live next to the code as `*.test.ts`. Phaser scene code is generally not
unit-tested directly — extract pure logic into separate modules and test
those (see `src/plant/plant.test.ts`).

```bash
npm test           # one-shot
npm run test:watch # watch mode
```

## Commit hooks

[Husky](https://typicode.github.io/husky/) and
[lint-staged](https://github.com/lint-staged/lint-staged) run ESLint with
autofix on staged `.ts`/`.tsx`/`.js`/`.mjs` files before each commit.

- The hook is at `.husky/pre-commit` and just runs `npx lint-staged`.
- The lint-staged config is in `package.json` under `"lint-staged"`.
- `npm install` runs `husky` via the `prepare` script, which installs the
  hooks into `.git/hooks/`. If hooks ever stop firing, run `npx husky` again.

To bypass a hook in a real emergency: `git commit --no-verify`. Don't make a
habit of it.

## Deploying

`npm run build` produces a fully static site in `dist/`. Deploy the contents
of `dist/` to any static host (GitHub Pages, Netlify, Cloudflare Pages, S3,
etc.). `vite.config.ts` sets `base: "./"` so the build works from any
sub-path.
