/**
 * Slice 1 of the game: one pot, one seed, a watering can.
 *
 * Drag the watering can over the pot to water the seed; the plant grows
 * through a handful of stages and the flower blooms once it's full. No
 * economy, no day cycle, no cat — just the tend-and-grow feel.
 *
 * Visuals are drawn procedurally from Phaser primitives (see draw.ts).
 * The plant's state lives in a pure module (../plant/plant.ts) that is
 * unit-tested without Phaser.
 */

import Phaser from "phaser";
import {
  initialPlant,
  stageProgress,
  tickPlant,
  type PlantState,
} from "../plant/plant.ts";
import {
  COLORS,
  drawPlant,
  drawSill,
  drawSky,
  drawSun,
  drawWindowFrame,
  makeWateringCan,
  POT,
  spoutTip,
} from "./draw.ts";

const CAN_HOME = { x: 670, y: 455 };
const POUR_DISTANCE = 110;
const POUR_TILT = -0.35; // radians; negative tips the spout downward
const TILT_LERP = 0.18; // 0..1 — higher = snappier tilt response

// Vertical water-level bar inscribed on the front of the pot. It fills
// from the bottom up as the plant progresses through its current stage.
const BAR = {
  x: POT.centerX,
  bottomY: POT.bottomY - 12, // just above the pot's bottom edge
  w: 18,
  h: 70, // fits inside the pot body (below the rim, above the bottom)
} as const;

export class WindowsillScene extends Phaser.Scene {
  private plant: PlantState = initialPlant();
  private plantGraphics?: Phaser.GameObjects.Graphics;
  private can?: Phaser.GameObjects.Container;
  private droplets?: Phaser.GameObjects.Particles.ParticleEmitter;
  private hint?: Phaser.GameObjects.Text;
  private barBg?: Phaser.GameObjects.Graphics;
  private barFill?: Phaser.GameObjects.Rectangle;
  private isDragging = false;

  constructor() {
    super({ key: "WindowsillScene" });
  }

  create(): void {
    // Layer order matters — earlier objects draw behind later ones.
    this.drawSkyAndSun();
    this.drawWindowAndSill();
    this.createDroplets(); // behind the pot — water disappears into it
    this.drawPotGraphic();
    this.createProgressBar(); // inscribed on the pot's front face
    this.createPlant(); // in front of the pot
    this.createWateringCan(); // top layer — always in front
    this.createHint();
  }

  update(_time: number, delta: number): void {
    const dt = delta / 1000;
    const wasStage = this.plant.stage;
    const watering = this.isPouringOnPlant();
    this.plant = tickPlant({ state: this.plant, dt, isWatering: watering });
    if (this.plant.stage !== wasStage && this.plantGraphics) {
      drawPlant(this.plantGraphics, this.plant.stage);
    }
    this.updateCanTilt(watering);
    this.updateDroplets(watering);
    this.updateProgressBar();
    this.updateHint();
  }

  // ---- setup helpers --------------------------------------------------

  private drawSkyAndSun(): void {
    drawSky(this.add.graphics());
    drawSun(this.add.graphics());
  }

  private drawWindowAndSill(): void {
    drawWindowFrame(this.add.graphics());
    drawSill(this.add.graphics());
  }

  private drawPotGraphic(): void {
    this.add
      .image(POT.centerX, POT.centerY, "pot")
      .setDisplaySize(POT.displayW, POT.displayH);
  }

  private createPlant(): void {
    this.plantGraphics = this.add.graphics();
    drawPlant(this.plantGraphics, this.plant.stage);
  }

  private createWateringCan(): void {
    const can = makeWateringCan(this, CAN_HOME.x, CAN_HOME.y);
    // Container hit areas are tricky: with the default container origin of
    // (0.5, 0.5), Phaser shifts the incoming pointer-local coords by
    // (width*originX, height*originY) before calling Contains. The net
    // effect is that the rect's (x, y) acts as a small *bias* from the
    // container's center, and width/height set the full hit-area size.
    // So Rectangle(-10, -10, 100, 80) means "centered slightly upper-left
    // of the container, 100×80 in size" — generous enough to cover the
    // spout, handle, and body together.
    can.setInteractive(
      new Phaser.Geom.Rectangle(-10, -10, 100, 80),
      Phaser.Geom.Rectangle.Contains,
    );
    this.input.setDraggable(can);

    can.on("dragstart", () => {
      this.isDragging = true;
    });
    can.on("drag", (_p: Phaser.Input.Pointer, dx: number, dy: number) => {
      can.x = dx;
      can.y = dy;
    });
    can.on("dragend", () => {
      this.isDragging = false;
      this.tweens.add({
        targets: can,
        x: CAN_HOME.x,
        y: CAN_HOME.y,
        rotation: 0,
        duration: 350,
        ease: "Sine.easeOut",
      });
    });

    this.can = can;
  }

  private createDroplets(): void {
    // A tiny particle emitter for water droplets. Off by default; we
    // toggle it on while the can is over the pot.
    const texture = this.makeDropletTexture();
    this.droplets = this.add.particles(0, 0, texture, {
      lifespan: 450,
      speed: { min: 40, max: 90 },
      angle: { min: 80, max: 100 },
      scale: { start: 1, end: 0.4 },
      gravityY: 320,
      frequency: 35,
      quantity: 1,
      emitting: false,
    });
  }

  private makeDropletTexture(): string {
    const key = "droplet";
    if (this.textures.exists(key)) {
      return key;
    }
    const g = this.add.graphics();
    g.fillStyle(COLORS.water, 1);
    g.fillCircle(3, 4, 3);
    g.generateTexture(key, 6, 8);
    g.destroy();
    return key;
  }

  private createProgressBar(): void {
    const radius = BAR.w / 2; // fully rounded ends
    const left = BAR.x - BAR.w / 2;
    const top = BAR.bottomY - BAR.h;

    // Background — a rounded rect drawn with Graphics.
    this.barBg = this.add.graphics();
    this.barBg.fillStyle(0x2a1208, 0.45);
    this.barBg.fillRoundedRect(left, top, BAR.w, BAR.h, radius);
    this.barBg.lineStyle(1, 0x000000, 0.35);
    this.barBg.strokeRoundedRect(left, top, BAR.w, BAR.h, radius);

    // Geometry mask matching the bg shape — clips the fill so it appears
    // to live inside the rounded bar.
    const maskShape = this.make.graphics({ x: 0, y: 0 }, false);
    maskShape.fillStyle(0xffffff);
    maskShape.fillRoundedRect(left, top, BAR.w, BAR.h, radius);

    // Fill — a plain rectangle that scales from the bottom up. Cheap and
    // animation-friendly; the mask gives it the rounded silhouette.
    this.barFill = this.add
      .rectangle(BAR.x, BAR.bottomY, BAR.w, BAR.h, COLORS.water, 0.85)
      .setOrigin(0.5, 1)
      .setScale(1, 0);
    this.barFill.setMask(maskShape.createGeometryMask());
  }

  private createHint(): void {
    this.hint = this.add
      .text(400, 555, "drag the watering can over the seed", {
        fontFamily: "Georgia, serif",
        fontSize: "18px",
        color: "#fff5e2",
      })
      .setOrigin(0.5)
      .setAlpha(0.85);
  }

  // ---- per-frame helpers ----------------------------------------------

  private currentSpoutTip(): { x: number; y: number } {
    if (!this.can) {
      return { x: 0, y: 0 };
    }
    return spoutTip(this.can.x, this.can.y, this.can.rotation);
  }

  private isPouringOnPlant(): boolean {
    if (!this.isDragging || !this.can) {
      return false;
    }
    const tip = this.currentSpoutTip();
    const dx = tip.x - POT.centerX;
    const dy = tip.y - POT.soilY;
    return Math.hypot(dx, dy) < POUR_DISTANCE;
  }

  private updateCanTilt(watering: boolean): void {
    if (!this.can) {
      return;
    }
    const target = watering ? POUR_TILT : 0;
    this.can.rotation = Phaser.Math.Linear(
      this.can.rotation,
      target,
      TILT_LERP,
    );
  }

  private updateDroplets(watering: boolean): void {
    if (!this.droplets || !this.can) {
      return;
    }
    if (watering) {
      const tip = this.currentSpoutTip();
      this.droplets.setPosition(tip.x, tip.y);
      if (!this.droplets.emitting) {
        this.droplets.start();
      }
    } else if (this.droplets.emitting) {
      this.droplets.stop();
    }
  }

  private updateProgressBar(): void {
    if (!this.barFill || !this.barBg) {
      return;
    }
    if (this.plant.stage >= 4) {
      // Hide the bar at full bloom.
      this.barBg.setVisible(false);
      this.barFill.setVisible(false);
      return;
    }
    const p = stageProgress(this.plant);
    this.barFill.setScale(1, p);
  }

  private updateHint(): void {
    if (!this.hint) {
      return;
    }
    if (this.plant.growth >= 1) {
      this.hint.setText("it bloomed");
    } else if (this.plant.growth > 0) {
      this.hint.setText("");
    }
  }
}
