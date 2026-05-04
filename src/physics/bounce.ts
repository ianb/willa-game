/**
 * Pure-function bounce physics, kept separate from Phaser so it can be
 * unit-tested without a browser/canvas environment.
 */

export type BounceInput = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  dt: number;
  bounds: {
    width: number;
    height: number;
    margin: number;
  };
};

export type BounceOutput = {
  x: number;
  y: number;
  vx: number;
  vy: number;
};

export function bounceVelocity(input: BounceInput): BounceOutput {
  const { bounds } = input;
  let x = input.x + input.vx * input.dt;
  let y = input.y + input.vy * input.dt;
  let vx = input.vx;
  let vy = input.vy;

  const minX = bounds.margin;
  const maxX = bounds.width - bounds.margin;
  const minY = bounds.margin;
  const maxY = bounds.height - bounds.margin;

  if (x < minX) {
    x = minX;
    vx = Math.abs(vx);
  } else if (x > maxX) {
    x = maxX;
    vx = -Math.abs(vx);
  }

  if (y < minY) {
    y = minY;
    vy = Math.abs(vy);
  } else if (y > maxY) {
    y = maxY;
    vy = -Math.abs(vy);
  }

  return { x, y, vx, vy };
}
