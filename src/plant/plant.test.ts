import { describe, expect, it } from "vitest";
import {
  initialPlant,
  isFullyGrown,
  SECONDS_TO_FULL_GROWTH,
  stageForGrowth,
  stageProgress,
  tickPlant,
} from "./plant.ts";

describe("initialPlant", () => {
  it("starts at stage 0 with no growth", () => {
    const p = initialPlant();
    expect(p.growth).toBe(0);
    expect(p.stage).toBe(0);
    expect(p.totalWatered).toBe(0);
  });
});

describe("stageForGrowth", () => {
  it("returns 0 at zero growth", () => {
    expect(stageForGrowth(0)).toBe(0);
  });

  it("advances stages at thresholds", () => {
    expect(stageForGrowth(0.14)).toBe(0);
    expect(stageForGrowth(0.15)).toBe(1);
    expect(stageForGrowth(0.39)).toBe(1);
    expect(stageForGrowth(0.4)).toBe(2);
    expect(stageForGrowth(0.69)).toBe(2);
    expect(stageForGrowth(0.7)).toBe(3);
    expect(stageForGrowth(1)).toBe(4);
  });

  it("clamps to stage 4 at growth >= 1", () => {
    expect(stageForGrowth(1.5)).toBe(4);
  });
});

describe("tickPlant", () => {
  it("does nothing when not watering", () => {
    const p = initialPlant();
    const next = tickPlant({ state: p, dt: 1, isWatering: false });
    expect(next).toBe(p);
  });

  it("does nothing when dt is zero", () => {
    const p = initialPlant();
    const next = tickPlant({ state: p, dt: 0, isWatering: true });
    expect(next).toBe(p);
  });

  it("accumulates watered time when watering", () => {
    const p = initialPlant();
    const next = tickPlant({ state: p, dt: 0.5, isWatering: true });
    expect(next.totalWatered).toBeCloseTo(0.5);
  });

  it("grows over time when watered", () => {
    const p = initialPlant();
    const next = tickPlant({ state: p, dt: 1, isWatering: true });
    expect(next.growth).toBeCloseTo(1 / SECONDS_TO_FULL_GROWTH);
  });

  it("clamps growth to 1", () => {
    const p = initialPlant();
    const next = tickPlant({
      state: p,
      dt: SECONDS_TO_FULL_GROWTH * 2,
      isWatering: true,
    });
    expect(next.growth).toBe(1);
    expect(next.stage).toBe(4);
  });

  it("reaches full growth in SECONDS_TO_FULL_GROWTH seconds (or just after)", () => {
    let p = initialPlant();
    // Use one extra iteration to absorb floating-point accumulation error.
    const iterations = SECONDS_TO_FULL_GROWTH * 10 + 1;
    for (let i = 0; i < iterations; i++) {
      p = tickPlant({ state: p, dt: 0.1, isWatering: true });
    }
    expect(p.growth).toBe(1);
    expect(isFullyGrown(p)).toBe(true);
  });
});

describe("stageProgress", () => {
  it("is 0 at the start of a stage", () => {
    expect(stageProgress({ totalWatered: 0, growth: 0, stage: 0 })).toBe(0);
    expect(stageProgress({ totalWatered: 0, growth: 0.15, stage: 1 })).toBe(0);
  });

  it("is 1 right before crossing into the next stage", () => {
    // growth just below stage-1 threshold (0.15) → close to 1 within stage 0.
    expect(
      stageProgress({ totalWatered: 0, growth: 0.149, stage: 0 }),
    ).toBeCloseTo(0.149 / 0.15);
  });

  it("is halfway between stage thresholds", () => {
    // stage 1: 0.15..0.40. halfway is 0.275.
    expect(
      stageProgress({ totalWatered: 0, growth: 0.275, stage: 1 }),
    ).toBeCloseTo(0.5);
  });

  it("clamps to 1 at the final stage", () => {
    expect(stageProgress({ totalWatered: 0, growth: 1, stage: 4 })).toBe(1);
  });
});

describe("isFullyGrown", () => {
  it("is false until growth reaches 1", () => {
    expect(isFullyGrown({ totalWatered: 0, growth: 0.99, stage: 3 })).toBe(
      false,
    );
    expect(isFullyGrown({ totalWatered: 0, growth: 1, stage: 4 })).toBe(true);
  });
});
