/**
 * Asset pipeline: photo of a drawing on white paper → clean PNG sprite.
 *
 * Pipeline assumes (per design discussion):
 *   - Blank white paper
 *   - Photo taken roughly head-on (no perspective correction)
 *   - One sprite per photo
 *
 * What it does:
 *   1. Read the source image (JPG/PNG/HEIC supported via sharp+libheif).
 *   2. Compute per-pixel alpha from "how far from white" that pixel is.
 *      A smooth ramp between two thresholds keeps anti-aliased edges.
 *   3. Auto-crop to the bounding box of opaque content, with padding.
 *   4. Write a PNG.
 *
 * The math is broken out as pure functions so we can unit-test the keying
 * and the cropping without involving sharp / actual image I/O.
 */

import { execFile } from "node:child_process";
import { promises as fs } from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";
import sharp from "sharp";

const execFileAsync = promisify(execFile);

// ---- Pure logic ------------------------------------------------------------

export type KeyOptions = {
  /** Pixels at or below this darkness (0..1) are fully transparent. */
  lowThreshold: number;
  /** Pixels at or above this darkness (0..1) are fully opaque. */
  highThreshold: number;
  /**
   * Any computed alpha at or below this value (0..255) is forced to 0.
   * Kills speckle from JPEG noise on the paper so the auto-crop isn't
   * thrown off by single noisy pixels.
   */
  noiseFloor: number;
};

export const DEFAULT_KEY_OPTIONS: KeyOptions = {
  lowThreshold: 0.08,
  highThreshold: 0.3,
  noiseFloor: 24,
};

/**
 * "Darkness" of a pixel — how far from white it is, using the max channel.
 * This preserves colored inks: red ink (255,80,80) has darkness 0.69 even
 * though one channel is bright.
 */
export function pixelDarkness(r: number, g: number, b: number): number {
  return Math.max(255 - r, 255 - g, 255 - b) / 255;
}

/**
 * Map a pixel's RGB to an alpha value using a smooth ramp between the two
 * thresholds. Returns 0..255.
 */
export function computePixelAlpha(
  r: number,
  g: number,
  b: number,
  opts: KeyOptions,
): number {
  const d = pixelDarkness(r, g, b);
  if (d <= opts.lowThreshold) {
    return 0;
  }
  if (d >= opts.highThreshold) {
    return 255;
  }
  const t = (d - opts.lowThreshold) / (opts.highThreshold - opts.lowThreshold);
  const a = Math.round(t * 255);
  return a <= opts.noiseFloor ? 0 : a;
}

export type Bounds = { x: number; y: number; w: number; h: number };

/**
 * Find the bounding box of pixels with alpha >= minAlpha.
 * Returns null if no pixel passes the threshold.
 */
export function findContentBounds(
  pixels: Uint8Array | Buffer,
  width: number,
  height: number,
  minAlpha = 8,
): Bounds | null {
  let minX = width;
  let minY = height;
  let maxX = -1;
  let maxY = -1;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const a = pixels[(y * width + x) * 4 + 3];
      if (a >= minAlpha) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }
  if (maxX < 0) {
    return null;
  }
  return { x: minX, y: minY, w: maxX - minX + 1, h: maxY - minY + 1 };
}

/** Pad bounds by `padding` and clamp to the image. */
export function expandBounds(
  b: Bounds,
  padding: number,
  width: number,
  height: number,
): Bounds {
  const x = Math.max(0, b.x - padding);
  const y = Math.max(0, b.y - padding);
  const right = Math.min(width, b.x + b.w + padding);
  const bottom = Math.min(height, b.y + b.h + padding);
  return { x, y, w: right - x, h: bottom - y };
}

/**
 * Apply alpha keying to a raw RGBA buffer in place.
 * Reads RGB, writes alpha. RGB values are left untouched.
 */
export function applyAlphaKey(
  pixels: Uint8Array | Buffer,
  opts: KeyOptions,
): void {
  for (let i = 0; i < pixels.length; i += 4) {
    pixels[i + 3] = computePixelAlpha(
      pixels[i],
      pixels[i + 1],
      pixels[i + 2],
      opts,
    );
  }
}

/**
 * Despeckle: zero out any opaque pixel whose 8 neighbours are all transparent.
 * This kills lone JPEG-noise pixels that survived the alpha key. Real strokes
 * are clusters, so they survive.
 */
export function despeckle(
  pixels: Uint8Array | Buffer,
  width: number,
  height: number,
): void {
  const alphas = new Uint8Array(width * height);
  for (let i = 0, p = 3; i < alphas.length; i++, p += 4) {
    alphas[i] = pixels[p];
  }
  for (let y = 1; y < height - 1; y++) {
    for (let x = 1; x < width - 1; x++) {
      const idx = y * width + x;
      if (alphas[idx] === 0) continue;
      let neighbours = 0;
      if (alphas[idx - 1] > 0) neighbours++;
      if (alphas[idx + 1] > 0) neighbours++;
      if (alphas[idx - width] > 0) neighbours++;
      if (alphas[idx + width] > 0) neighbours++;
      if (alphas[idx - width - 1] > 0) neighbours++;
      if (alphas[idx - width + 1] > 0) neighbours++;
      if (alphas[idx + width - 1] > 0) neighbours++;
      if (alphas[idx + width + 1] > 0) neighbours++;
      if (neighbours < 2) {
        pixels[idx * 4 + 3] = 0;
      }
    }
  }
}

/**
 * Flat-field correction. Divides each RGB channel of `pixels` by a per-pixel
 * estimate of the background, normalising uneven lighting to a uniform white.
 *
 * The background is the slow-varying lighting on the paper (e.g. a heavily
 * blurred version of the input). The pot/drawing stays dark because it's
 * already much darker than its local background; only the ambient gradient
 * gets lifted toward white.
 *
 * Operates in place on `pixels`. Alpha is untouched.
 */
export function flatFieldCorrect(
  pixels: Uint8Array | Buffer,
  background: Uint8Array | Buffer,
): void {
  for (let i = 0; i < pixels.length; i += 4) {
    for (let c = 0; c < 3; c++) {
      // Guard against divide-by-tiny on near-black background pixels.
      const bg = Math.max(background[i + c], 32);
      const corrected = (pixels[i + c] * 255) / bg;
      pixels[i + c] = corrected >= 255 ? 255 : Math.round(corrected);
    }
  }
}

// ---- Image I/O (sharp-backed) ---------------------------------------------

export type ProcessOptions = KeyOptions & {
  /** Pixels of padding to add around the cropped content. */
  padding: number;
  /**
   * Whether to apply flat-field correction (estimate and divide out a
   * smooth background). Helps when the photo has uneven lighting.
   */
  flatten: boolean;
};

export const DEFAULT_PROCESS_OPTIONS: ProcessOptions = {
  ...DEFAULT_KEY_OPTIONS,
  padding: 8,
  flatten: true,
};

export type ProcessResult = {
  width: number;
  height: number;
  /** Bounds within the original image that were kept. */
  croppedFrom: Bounds;
};

/**
 * Convert a HEIC/HEIF file to a temp JPEG via macOS's built-in `sips`.
 * The sharp + libheif build in npm ships without an HEVC decoder, so
 * iPhone HEIC files would otherwise fail. Returns the temp file path;
 * caller is responsible for deleting it.
 */
async function heicToTempJpeg(inputPath: string): Promise<string> {
  const tmp = path.join(
    os.tmpdir(),
    `willa-art-${Date.now()}-${path.basename(inputPath)}.jpg`,
  );
  await execFileAsync("sips", ["-s", "format", "jpeg", inputPath, "--out", tmp]);
  return tmp;
}

async function readImageAsRgba(
  inputPath: string,
): Promise<{ data: Buffer; width: number; height: number }> {
  const ext = path.extname(inputPath).toLowerCase();
  const needsHeicConversion = ext === ".heic" || ext === ".heif";
  let pathToRead = inputPath;
  let tempPath: string | null = null;
  if (needsHeicConversion) {
    tempPath = await heicToTempJpeg(inputPath);
    pathToRead = tempPath;
  }
  try {
    const { data, info } = await sharp(pathToRead)
      .rotate() // honour EXIF orientation
      .ensureAlpha()
      .raw()
      .toBuffer({ resolveWithObject: true });
    return { data, width: info.width, height: info.height };
  } finally {
    if (tempPath) {
      await fs.unlink(tempPath).catch(() => undefined);
    }
  }
}

export async function processDrawing(
  inputPath: string,
  outputPath: string,
  opts: ProcessOptions = DEFAULT_PROCESS_OPTIONS,
): Promise<ProcessResult> {
  const { data, width, height } = await readImageAsRgba(inputPath);

  if (opts.flatten) {
    // Estimate the smooth background by heavily blurring the image, then
    // divide it out. The sigma scales with image size — big enough to span
    // the drawing so the drawing itself dilutes into the estimate.
    const sigma = Math.max(40, Math.min(width, height) / 4);
    const bg = await sharp(data, { raw: { width, height, channels: 4 } })
      .blur(sigma)
      .raw()
      .toBuffer();
    flatFieldCorrect(data, bg);
  }

  applyAlphaKey(data, opts);
  // Two passes of despeckle: one kills lone noise pixels, the next kills
  // the pairs the first pass exposed.
  despeckle(data, width, height);
  despeckle(data, width, height);

  // For the crop bounds we want high-confidence content only, so JPEG noise
  // and faint anti-aliased fringes can't bloat the box. The full alpha
  // remains in the saved image — only the crop calculation is strict.
  const raw = findContentBounds(data, width, height, 128);
  if (!raw) {
    throw new Error(
      `${inputPath}: no content found — the whole image looks blank.`,
    );
  }
  const bounds = expandBounds(raw, opts.padding, width, height);

  await fs.mkdir(path.dirname(outputPath), { recursive: true });
  await sharp(data, {
    raw: { width, height, channels: 4 },
  })
    .extract({
      left: bounds.x,
      top: bounds.y,
      width: bounds.w,
      height: bounds.h,
    })
    .png()
    .toFile(outputPath);

  return { width: bounds.w, height: bounds.h, croppedFrom: bounds };
}

// ---- CLI driver -----------------------------------------------------------

type CliArgs = {
  inputs: string[];
  outDir: string;
  force: boolean;
  opts: ProcessOptions;
};

function parseCli(argv: string[]): CliArgs {
  const opts = { ...DEFAULT_PROCESS_OPTIONS };
  const inputs: string[] = [];
  let outDir = "raw-assets/sprites";
  let force = false;

  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    switch (a) {
      case "--low":
        opts.lowThreshold = Number(argv[++i]);
        break;
      case "--high":
        opts.highThreshold = Number(argv[++i]);
        break;
      case "--padding":
        opts.padding = Number(argv[++i]);
        break;
      case "--out":
        outDir = argv[++i];
        break;
      case "--force":
        force = true;
        break;
      case "--no-flatten":
        opts.flatten = false;
        break;
      default:
        inputs.push(a);
    }
  }
  return { inputs, outDir, force, opts };
}

const SUPPORTED_EXT = new Set([".jpg", ".jpeg", ".png", ".heic", ".heif"]);

async function collectInputs(explicit: string[]): Promise<string[]> {
  if (explicit.length > 0) {
    return explicit;
  }
  const dir = "incoming-assets";
  try {
    const entries = await fs.readdir(dir);
    return entries
      .filter((e) => SUPPORTED_EXT.has(path.extname(e).toLowerCase()))
      .map((e) => path.join(dir, e));
  } catch {
    return [];
  }
}

function outputPathFor(inputPath: string, outDir: string): string {
  const base = path.basename(inputPath, path.extname(inputPath));
  return path.join(outDir, `${base}.png`);
}

async function isUpToDate(input: string, output: string): Promise<boolean> {
  try {
    const [a, b] = await Promise.all([fs.stat(input), fs.stat(output)]);
    return b.mtimeMs >= a.mtimeMs;
  } catch {
    return false;
  }
}

async function main(): Promise<void> {
  const { inputs, outDir, force, opts } = parseCli(process.argv.slice(2));
  const files = await collectInputs(inputs);
  if (files.length === 0) {
    console.info(
      "No input images. Drop photos into incoming-assets/ or pass paths as args.",
    );
    return;
  }
  console.info(`Processing ${files.length} image(s) → ${outDir}/`);
  for (const file of files) {
    const out = outputPathFor(file, outDir);
    if (!force && (await isUpToDate(file, out))) {
      console.info(`  skip ${path.basename(file)} (up to date)`);
      continue;
    }
    try {
      const r = await processDrawing(file, out, opts);
      console.info(
        `  done ${path.basename(file)} → ${path.basename(out)} ` +
          `(${r.width}×${r.height})`,
      );
    } catch (e) {
      console.error(`  fail ${path.basename(file)}: ${(e as Error).message}`);
      process.exitCode = 1;
    }
  }
}

// Run main() when invoked as a CLI, not when imported by tests.
const isMain =
  typeof process !== "undefined" &&
  process.argv[1] &&
  fileURLToPath(import.meta.url) === path.resolve(process.argv[1]);
if (isMain) {
  main();
}
