import { describe, expect, it } from "vitest";
import { bounceVelocity } from "./bounce.ts";

const bounds = { width: 100, height: 100, margin: 5 };

describe("bounceVelocity", () => {
  it("moves freely when inside bounds", () => {
    const out = bounceVelocity({
      x: 50,
      y: 50,
      vx: 10,
      vy: 20,
      dt: 1,
      bounds,
    });
    expect(out).toEqual({ x: 60, y: 70, vx: 10, vy: 20 });
  });

  it("reflects vx when crossing the right edge", () => {
    const out = bounceVelocity({
      x: 90,
      y: 50,
      vx: 20,
      vy: 0,
      dt: 1,
      bounds,
    });
    expect(out.x).toBe(95);
    expect(out.vx).toBeLessThan(0);
  });

  it("reflects vy when crossing the top edge", () => {
    const out = bounceVelocity({
      x: 50,
      y: 10,
      vx: 0,
      vy: -20,
      dt: 1,
      bounds,
    });
    expect(out.y).toBe(5);
    expect(out.vy).toBeGreaterThan(0);
  });

  it("reflects on both axes simultaneously when hitting a corner", () => {
    const out = bounceVelocity({
      x: 95,
      y: 95,
      vx: 10,
      vy: 10,
      dt: 1,
      bounds,
    });
    expect(out.vx).toBeLessThan(0);
    expect(out.vy).toBeLessThan(0);
  });
});
