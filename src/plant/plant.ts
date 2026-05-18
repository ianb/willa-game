/**
 * Pure plant-state logic, kept separate from Phaser so it can be
 * unit-tested without a browser/canvas environment.
 *
 * Slice 1 of the design: one pot, one seed. Watering accumulates and
 * the plant grows through discrete visual stages. No decay, no death,
 * no failure state — slice 1 just wants to feel the tend-and-grow loop.
 */

export type PlantStage = 0 | 1 | 2 | 3 | 4;

export type PlantState = {
  /** Total seconds of watering applied over the plant's lifetime. */
  totalWatered: number;
  /** 0..1 — how far along the plant is. */
  growth: number;
  /** Discrete visual stage derived from growth. */
  stage: PlantStage;
};

/** How many seconds of watering it takes to fully grow (growth 0 → 1). */
export const SECONDS_TO_FULL_GROWTH = 12;

/** Growth thresholds at which each visual stage appears. */
export const STAGE_THRESHOLDS: readonly number[] = [0, 0.15, 0.4, 0.7, 1.0];

export function initialPlant(): PlantState {
  return { totalWatered: 0, growth: 0, stage: 0 };
}

export function stageForGrowth(growth: number): PlantStage {
  for (let i = STAGE_THRESHOLDS.length - 1; i >= 0; i--) {
    if (growth >= STAGE_THRESHOLDS[i]) {
      return i as PlantStage;
    }
  }
  return 0;
}

export type TickInput = {
  state: PlantState;
  /** Seconds elapsed since the last tick. */
  dt: number;
  /** Is the player actively pouring water on the plant right now? */
  isWatering: boolean;
};

export function tickPlant(input: TickInput): PlantState {
  const { state, dt, isWatering } = input;
  if (!isWatering || dt <= 0) {
    return state;
  }
  const growthRate = 1 / SECONDS_TO_FULL_GROWTH;
  const growth = Math.min(1, state.growth + dt * growthRate);
  const totalWatered = state.totalWatered + dt;
  const stage = stageForGrowth(growth);
  return { totalWatered, growth, stage };
}

export function isFullyGrown(state: PlantState): boolean {
  return state.growth >= 1;
}

/**
 * Fraction (0..1) of the way from the current stage's threshold to the
 * next stage's threshold. At the final stage this is always 1 — there is
 * no "next stage" to progress toward.
 */
export function stageProgress(state: PlantState): number {
  const stage = state.stage;
  if (stage >= STAGE_THRESHOLDS.length - 1) {
    return 1;
  }
  const lo = STAGE_THRESHOLDS[stage];
  const hi = STAGE_THRESHOLDS[stage + 1];
  return Math.min(1, Math.max(0, (state.growth - lo) / (hi - lo)));
}
