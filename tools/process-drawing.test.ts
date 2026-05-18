import { describe, expect, it } from "vitest";
import {
  applyAlphaKey,
  computePixelAlpha,
  DEFAULT_KEY_OPTIONS,
  despeckle,
  expandBounds,
  findContentBounds,
  flatFieldCorrect,
  pixelDarkness,
} from "./process-drawing.ts";

describe("pixelDarkness", () => {
  it("is 0 for pure white", () => {
    expect(pixelDarkness(255, 255, 255)).toBe(0);
  });

  it("is 1 for pure black", () => {
    expect(pixelDarkness(0, 0, 0)).toBe(1);
  });

  it("uses the max channel — preserves colored ink", () => {
    // Bright red ink: very dark in G and B, so should be quite "dark".
    expect(pixelDarkness(255, 80, 80)).toBeCloseTo(175 / 255);
  });
});

describe("computePixelAlpha", () => {
  const opts = DEFAULT_KEY_OPTIONS;

  it("returns 0 for pure white", () => {
    expect(computePixelAlpha(255, 255, 255, opts)).toBe(0);
  });

  it("returns 255 for pure black", () => {
    expect(computePixelAlpha(0, 0, 0, opts)).toBe(255);
  });

  it("ignores paper noise just below the low threshold", () => {
    // ~5% darker than white → below the 8% low threshold → fully transparent
    expect(computePixelAlpha(242, 242, 242, opts)).toBe(0);
  });

  it("ramps smoothly between thresholds", () => {
    // Halfway between low (0.08) and high (0.30) → ~50% alpha.
    // darkness = 0.19 → t = (0.19-0.08)/(0.30-0.08) = 0.5
    const a = computePixelAlpha(206, 206, 206, opts);
    expect(a).toBeGreaterThan(100);
    expect(a).toBeLessThan(155);
  });

  it("preserves colored marker as opaque", () => {
    // Dark blue marker should be fully opaque.
    expect(computePixelAlpha(30, 50, 180, opts)).toBe(255);
  });
});

describe("findContentBounds", () => {
  function emptyImage(w: number, h: number): Uint8Array {
    return new Uint8Array(w * h * 4); // all zeros — alpha 0
  }
  type Px = { pixels: Uint8Array; w: number; x: number; y: number };
  function setPixel(p: Px, alpha: number): void {
    p.pixels[(p.y * p.w + p.x) * 4 + 3] = alpha;
  }

  it("returns null when the image is fully transparent", () => {
    const px = emptyImage(10, 10);
    expect(findContentBounds(px, 10, 10)).toBeNull();
  });

  it("finds the bounding box of a single pixel", () => {
    const pixels = emptyImage(10, 10);
    setPixel({ pixels, w: 10, x: 4, y: 7 }, 200);
    expect(findContentBounds(pixels, 10, 10)).toEqual({
      x: 4,
      y: 7,
      w: 1,
      h: 1,
    });
  });

  it("finds the bounding box across multiple opaque regions", () => {
    const pixels = emptyImage(10, 10);
    setPixel({ pixels, w: 10, x: 1, y: 1 }, 200);
    setPixel({ pixels, w: 10, x: 8, y: 6 }, 200);
    expect(findContentBounds(pixels, 10, 10)).toEqual({
      x: 1,
      y: 1,
      w: 8,
      h: 6,
    });
  });

  it("ignores pixels below minAlpha", () => {
    const pixels = emptyImage(10, 10);
    setPixel({ pixels, w: 10, x: 5, y: 5 }, 4); // below default min of 8
    expect(findContentBounds(pixels, 10, 10)).toBeNull();
  });
});

describe("expandBounds", () => {
  it("pads and clamps to the image", () => {
    const bounds = { x: 2, y: 3, w: 4, h: 5 };
    expect(expandBounds(bounds, 1, 100, 100)).toEqual({
      x: 1,
      y: 2,
      w: 6,
      h: 7,
    });
  });

  it("clamps to zero at the top-left edge", () => {
    const bounds = { x: 0, y: 0, w: 3, h: 3 };
    expect(expandBounds(bounds, 5, 100, 100)).toEqual({
      x: 0,
      y: 0,
      w: 8,
      h: 8,
    });
  });

  it("clamps to image size at the bottom-right edge", () => {
    const bounds = { x: 95, y: 95, w: 4, h: 4 };
    expect(expandBounds(bounds, 5, 100, 100)).toEqual({
      x: 90,
      y: 90,
      w: 10,
      h: 10,
    });
  });
});

describe("despeckle", () => {
  function alphaImage(rows: number[][]): {
    pixels: Uint8Array;
    w: number;
    h: number;
  } {
    const h = rows.length;
    const w = rows[0].length;
    const px = new Uint8Array(w * h * 4);
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        px[(y * w + x) * 4 + 3] = rows[y][x];
      }
    }
    return { pixels: px, w, h };
  }
  function alphasOf(px: Uint8Array, w: number, h: number): number[][] {
    const out: number[][] = [];
    for (let y = 0; y < h; y++) {
      const row: number[] = [];
      for (let x = 0; x < w; x++) row.push(px[(y * w + x) * 4 + 3]);
      out.push(row);
    }
    return out;
  }

  it("removes isolated opaque pixels", () => {
    const { pixels, w, h } = alphaImage([
      [0, 0, 0, 0, 0],
      [0, 0, 255, 0, 0],
      [0, 0, 0, 0, 0],
    ]);
    despeckle(pixels, w, h);
    expect(alphasOf(pixels, w, h)[1][2]).toBe(0);
  });

  it("preserves clustered opaque pixels", () => {
    const { pixels, w, h } = alphaImage([
      [0, 0, 0, 0, 0],
      [0, 255, 255, 255, 0],
      [0, 255, 255, 255, 0],
      [0, 0, 0, 0, 0],
    ]);
    despeckle(pixels, w, h);
    const out = alphasOf(pixels, w, h);
    expect(out[1][1]).toBe(255);
    expect(out[2][2]).toBe(255);
  });
});

describe("flatFieldCorrect", () => {
  it("brightens a dim-but-uniform image back toward white", () => {
    // Two pixels: a dim background pixel (gray 170) and a dim "stroke" (50).
    // Local background is 170 for both.
    const pixels = new Uint8Array([170, 170, 170, 255, 50, 50, 50, 255]);
    const bg = new Uint8Array([170, 170, 170, 0, 170, 170, 170, 0]);
    flatFieldCorrect(pixels, bg);
    // Background pixel should normalise to ~255.
    expect(pixels[0]).toBe(255);
    // Dark stroke should brighten proportionally but still be much darker.
    expect(pixels[4]).toBeLessThan(100);
    expect(pixels[4]).toBeGreaterThan(60);
  });

  it("preserves dark strokes against a darker local background", () => {
    // Stroke pixel (50,50,50) on a background estimate of (200,200,200).
    const pixels = new Uint8Array([50, 50, 50, 255]);
    const bg = new Uint8Array([200, 200, 200, 0]);
    flatFieldCorrect(pixels, bg);
    // 50 * 255 / 200 = 63.75 → 64
    expect(pixels[0]).toBe(64);
  });

  it("guards against divide-by-tiny on near-black background", () => {
    const pixels = new Uint8Array([100, 100, 100, 255]);
    const bg = new Uint8Array([0, 0, 0, 0]);
    flatFieldCorrect(pixels, bg);
    // bg clamped to 32 → 100 * 255 / 32 = 796 → clamped to 255.
    expect(pixels[0]).toBe(255);
  });
});

describe("applyAlphaKey", () => {
  it("turns white pixels transparent and dark pixels opaque", () => {
    // 2 pixels: white, then black
    const px = new Uint8Array([255, 255, 255, 255, 0, 0, 0, 255]);
    applyAlphaKey(px, DEFAULT_KEY_OPTIONS);
    expect(px[3]).toBe(0); // white → transparent
    expect(px[7]).toBe(255); // black → opaque
    // RGB untouched
    expect(px[0]).toBe(255);
    expect(px[4]).toBe(0);
  });
});
