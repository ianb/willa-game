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
├── raw-assets/             Source assets (input to AssetPack)
├── public/assets/          AssetPack output (gitignored, served at /assets/)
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
| `npm run assets` | Run AssetPack one-shot |
| `npm run assets:watch` | Watch `raw-assets/` and re-process on change |
| `npm run typecheck` | `tsc --noEmit` |
| `npm run lint` | Run ESLint |
| `npm run lint:fix` | Run ESLint with autofix |
| `npm test` | Run Vitest once |
| `npm run test:watch` | Run Vitest in watch mode |

## Assets (AssetPack)

AssetPack reads source assets from `raw-assets/` and writes processed output to
`public/assets/`, which Vite serves at `/assets/`. The output folder is
gitignored — it is regenerated on every dev/build run.

Drop a file in `raw-assets/` (e.g. `raw-assets/sprites/hero.png`) and load it
in a scene as `assets/sprites/hero.png`:

```ts
this.load.image("hero", "assets/sprites/hero.png");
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
