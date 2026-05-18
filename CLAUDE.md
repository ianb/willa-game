# Working on this repo

## Commit cadence

Commit at the **end of each completed step**, not in big batches. A "step"
is a coherent, reviewable change — finishing a feature, fixing a bug,
refactoring a module. When the step is done and verified (tests + lint
clean), commit before moving on.

It's fine to `git commit --amend` to fold in fixes for the same step.

## Git permissions for this repo

The user owns both this repo and the remote origin. The standard "ask
before destructive git" rule is **relaxed for this repo only**:

- `git commit --amend` — go ahead.
- Force-push to `main` — allowed without asking.
- Rewriting history on `main` — allowed without asking.

Do not generalize this to other repos.

## Verification before commit

Before each commit, the bar is:

- `npm test` passes
- `npm run typecheck` is clean
- `npm run lint` is clean

`lint-staged` runs `eslint --fix` on staged files as part of the
pre-commit hook, so style fixes happen automatically. Real lint errors
should be resolved before staging — don't rely on the hook to catch them.

## Code organization conventions

- **Pure logic gets its own module and tests.** Phaser scenes are awkward
  to unit-test; pull game rules into separate modules (see
  `src/plant/plant.ts`, `tools/process-drawing.ts`) and test those.
- **No assets required to run.** Procedural drawing (see
  `src/scenes/draw.ts`) is the fallback while real art is being made.
- **The art pipeline lives at `tools/process-drawing.ts`.** Photos go in
  `incoming-assets/`, cleaned PNGs come out in `raw-assets/sprites/`.

## See also

- `docs/design.md` — game design document
- `README.md` — setup, scripts, and project layout
