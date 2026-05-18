/**
 * Procedural drawing helpers for the windowsill scene.
 *
 * Everything here is drawn from Phaser primitives — no image assets are
 * required. Once we have real art, these will be replaced with sprites.
 */

import Phaser from "phaser";
import type { PlantStage } from "../plant/plant.ts";

export const COLORS = {
  skyTop: 0xfbd5a8,
  skyMid: 0xf3a06a,
  skyLow: 0xe88a7a,
  sun: 0xfff1c2,
  sunGlow: 0xffe39a,
  sillWood: 0x8a5b3a,
  sillWoodDark: 0x6e442a,
  windowFrame: 0xf3e6d3,
  potMain: 0xc1633c,
  potRim: 0x8f4626,
  soil: 0x4a2e1c,
  leaf: 0x4f9a4a,
  leafDark: 0x3b7a37,
  stem: 0x5a8c3f,
  flower: 0xf4a3c6,
  flowerCenter: 0xf7d365,
  canBody: 0x6a8da3,
  canBodyDark: 0x4f6e80,
  water: 0x6cc4e8,
} as const;

const W = 800;
const H = 600;

export function drawSky(g: Phaser.GameObjects.Graphics): void {
  // Banded sunset — three horizontal bands with a soft mid blend.
  g.fillStyle(COLORS.skyTop, 1);
  g.fillRect(0, 0, W, 200);
  g.fillStyle(COLORS.skyMid, 1);
  g.fillRect(0, 200, W, 150);
  g.fillStyle(COLORS.skyLow, 1);
  g.fillRect(0, 350, W, 80);
}

export function drawSun(g: Phaser.GameObjects.Graphics): void {
  // Soft glow + bright core
  g.fillStyle(COLORS.sunGlow, 0.6);
  g.fillCircle(560, 300, 90);
  g.fillStyle(COLORS.sun, 1);
  g.fillCircle(560, 300, 55);
}

export function drawWindowFrame(g: Phaser.GameObjects.Graphics): void {
  // Side rails
  g.fillStyle(COLORS.windowFrame, 1);
  g.fillRect(0, 0, 30, 430);
  g.fillRect(770, 0, 30, 430);
  // Top trim
  g.fillRect(0, 0, W, 30);
  // Cross muntin (window divider)
  g.fillRect(W / 2 - 6, 30, 12, 400);
  g.fillRect(30, 200, 740, 10);
}

export function drawSill(g: Phaser.GameObjects.Graphics): void {
  // Front face of the sill
  g.fillStyle(COLORS.sillWood, 1);
  g.fillRect(0, 430, W, 60);
  // Darker shadow line under the sill
  g.fillStyle(COLORS.sillWoodDark, 1);
  g.fillRect(0, 490, W, 10);
  // Floor area below sill (warm-room shadow)
  g.fillStyle(0x6b4530, 1);
  g.fillRect(0, 500, W, H - 500);
}

const POT_CENTER_X = 400;
const POT_TOP_Y = 410;
const POT_BOTTOM_Y = 480;
const POT_TOP_HALF_W = 55;
const POT_BOTTOM_HALF_W = 42;
const POT_RIM_HEIGHT = 10;

export const POT = {
  centerX: POT_CENTER_X,
  soilY: POT_TOP_Y + POT_RIM_HEIGHT - 2,
};

export function drawPot(g: Phaser.GameObjects.Graphics): void {
  // Body (trapezoid)
  g.fillStyle(COLORS.potMain, 1);
  g.beginPath();
  g.moveTo(POT_CENTER_X - POT_TOP_HALF_W, POT_TOP_Y);
  g.lineTo(POT_CENTER_X + POT_TOP_HALF_W, POT_TOP_Y);
  g.lineTo(POT_CENTER_X + POT_BOTTOM_HALF_W, POT_BOTTOM_Y);
  g.lineTo(POT_CENTER_X - POT_BOTTOM_HALF_W, POT_BOTTOM_Y);
  g.closePath();
  g.fillPath();
  // Rim
  g.fillStyle(COLORS.potRim, 1);
  g.fillRect(
    POT_CENTER_X - POT_TOP_HALF_W,
    POT_TOP_Y,
    POT_TOP_HALF_W * 2,
    POT_RIM_HEIGHT,
  );
  // Soil
  g.fillStyle(COLORS.soil, 1);
  g.fillRect(
    POT_CENTER_X - (POT_TOP_HALF_W - 4),
    POT_TOP_Y + POT_RIM_HEIGHT - 2,
    (POT_TOP_HALF_W - 4) * 2,
    6,
  );
}

/**
 * Draw the plant in its current stage onto the given Graphics object.
 * The Graphics is cleared first. Coordinates are absolute (scene-space).
 */
export function drawPlant(
  g: Phaser.GameObjects.Graphics,
  stage: PlantStage,
): void {
  g.clear();
  switch (stage) {
    case 0:
      drawSeed(g);
      break;
    case 1:
      drawSprout(g);
      break;
    case 2:
      drawSmallPlant(g);
      break;
    case 3:
      drawMediumPlant(g);
      break;
    case 4:
      drawFullPlant(g);
      break;
  }
}

function drawSeed(g: Phaser.GameObjects.Graphics): void {
  const x = POT_CENTER_X;
  const y = POT.soilY;
  g.fillStyle(0x3a2110, 1);
  g.fillEllipse(x, y, 10, 6);
}

function drawSprout(g: Phaser.GameObjects.Graphics): void {
  const x = POT_CENTER_X;
  const baseY = POT.soilY;
  g.lineStyle(3, COLORS.stem, 1);
  g.beginPath();
  g.moveTo(x, baseY);
  g.lineTo(x, baseY - 18);
  g.strokePath();
  g.fillStyle(COLORS.leaf, 1);
  g.fillEllipse(x - 8, baseY - 14, 14, 8);
  g.fillEllipse(x + 8, baseY - 14, 14, 8);
}

function drawSmallPlant(g: Phaser.GameObjects.Graphics): void {
  const x = POT_CENTER_X;
  const baseY = POT.soilY;
  drawStem(g, x, baseY, 40);
  drawLeafPair(g, { x, y: baseY - 18, reach: 20, thickness: 11 });
  drawLeafPair(g, { x, y: baseY - 34, reach: 16, thickness: 9 });
}

function drawMediumPlant(g: Phaser.GameObjects.Graphics): void {
  const x = POT_CENTER_X;
  const baseY = POT.soilY;
  drawStem(g, x, baseY, 70);
  drawLeafPair(g, { x, y: baseY - 20, reach: 28, thickness: 14 });
  drawLeafPair(g, { x, y: baseY - 42, reach: 24, thickness: 12 });
  drawLeafPair(g, { x, y: baseY - 60, reach: 18, thickness: 10 });
}

function drawFullPlant(g: Phaser.GameObjects.Graphics): void {
  const x = POT_CENTER_X;
  const baseY = POT.soilY;
  drawStem(g, x, baseY, 100);
  drawLeafPair(g, { x, y: baseY - 22, reach: 34, thickness: 17 });
  drawLeafPair(g, { x, y: baseY - 48, reach: 30, thickness: 15 });
  drawLeafPair(g, { x, y: baseY - 72, reach: 24, thickness: 12 });
  drawLeafPair(g, { x, y: baseY - 88, reach: 18, thickness: 10 });
  // Flower on top
  const flowerY = baseY - 105;
  g.fillStyle(COLORS.flower, 1);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    g.fillCircle(x + Math.cos(a) * 8, flowerY + Math.sin(a) * 8, 7);
  }
  g.fillStyle(COLORS.flowerCenter, 1);
  g.fillCircle(x, flowerY, 5);
}

function drawStem(
  g: Phaser.GameObjects.Graphics,
  x: number,
  baseY: number,
  height: number,
): void {
  g.lineStyle(4, COLORS.stem, 1);
  g.beginPath();
  g.moveTo(x, baseY);
  g.lineTo(x, baseY - height);
  g.strokePath();
}

type LeafPair = { x: number; y: number; reach: number; thickness: number };

function drawLeafPair(g: Phaser.GameObjects.Graphics, p: LeafPair): void {
  const { x, y, reach, thickness } = p;
  g.fillStyle(COLORS.leaf, 1);
  g.fillEllipse(x - reach * 0.5, y, reach, thickness);
  g.fillEllipse(x + reach * 0.5, y, reach, thickness);
  g.fillStyle(COLORS.leafDark, 0.35);
  g.fillEllipse(x - reach * 0.5, y + 1, reach - 2, thickness - 2);
  g.fillEllipse(x + reach * 0.5, y + 1, reach - 2, thickness - 2);
}

/** Build a watering-can container at the given position. */
export function makeWateringCan(
  scene: Phaser.Scene,
  x: number,
  y: number,
): Phaser.GameObjects.Container {
  const g = scene.add.graphics();
  // Body
  g.fillStyle(COLORS.canBody, 1);
  g.fillRoundedRect(-25, -18, 50, 36, 6);
  g.fillStyle(COLORS.canBodyDark, 1);
  g.fillRoundedRect(-25, 8, 50, 10, 4);
  // Handle (arc over top)
  g.lineStyle(4, COLORS.canBodyDark, 1);
  g.beginPath();
  g.arc(0, -18, 14, Math.PI, 0, false);
  g.strokePath();
  // Spout
  g.fillStyle(COLORS.canBody, 1);
  g.beginPath();
  g.moveTo(-25, -10);
  g.lineTo(-45, -22);
  g.lineTo(-42, -10);
  g.lineTo(-25, 0);
  g.closePath();
  g.fillPath();

  const container = scene.add.container(x, y, [g]);
  container.setSize(90, 50);
  return container;
}

/**
 * World-space position of the watering can's spout tip, given the can's
 * center and its current rotation (radians). The spout sits at local
 * (-45, -22) inside the can container.
 */
export function spoutTip(
  canX: number,
  canY: number,
  rotation = 0,
): { x: number; y: number } {
  const localX = -45;
  const localY = -22;
  const cos = Math.cos(rotation);
  const sin = Math.sin(rotation);
  return {
    x: canX + localX * cos - localY * sin,
    y: canY + localX * sin + localY * cos,
  };
}
